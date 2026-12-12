import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getClientUrl } from "../config.js";
import { HttpError, logFailure } from "../middleware/errors.js";
import { Order } from "../models/Order.js";
import { releaseExpiredReservation, reservationCutoff, reservationExpiresAt } from "./orders.js";

// Public demo POS from the PayU Europe Sandbox documentation (PLN).
const sandboxOrigin = "https://secure.snd.payu.com";
const checkoutOrigins = new Set([sandboxOrigin, "https://merch-prod.snd.payu.com"]);
const merchantPosId = "300746";
const clientSecret = "2ee86a66e5d97e3fadc400c9f19b065d";
const providerError = () => new HttpError(502, "PayU sandbox is unavailable. Try again later.");

type StoredOrder = InstanceType<typeof Order>;

const tokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
});
const checkoutSchema = z.object({
  orderId: z.string().min(1),
  redirectUri: z
    .url()
    .refine((value) => URL.canParse(value) && checkoutOrigins.has(new URL(value).origin)),
  status: z.object({ statusCode: z.literal("SUCCESS") }),
});
const providerOrderSchema = z.object({
  orderId: z.string(),
  extOrderId: z.string(),
  merchantPosId: z.string(),
  totalAmount: z.string(),
  currencyCode: z.string(),
  status: z.enum(["NEW", "PENDING", "WAITING_FOR_CONFIRMATION", "COMPLETED", "CANCELED"]),
});

let token: { value: string; expiresAt: number } | undefined;
let tokenRequest: Promise<string> | undefined;

async function fetchToken() {
  const response = await fetch(`${sandboxOrigin}/pl/standard/user/oauth/authorize`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: merchantPosId,
      client_secret: clientSecret,
    }),
    signal: AbortSignal.timeout(5000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`PayU OAuth returned HTTP ${response.status}`);
  const token = tokenSchema.parse(await response.json());
  return { value: token.access_token, expiresAt: Date.now() + token.expires_in * 1000 };
}

async function getToken() {
  if (token && token.expiresAt > Date.now() + 30_000) return token.value;
  tokenRequest ??= fetchToken()
    .then((issued) => {
      token = issued;
      return issued.value;
    })
    .finally(() => {
      tokenRequest = undefined;
    });
  return tokenRequest;
}

async function payuRequest(path: string, options: { method?: string; body?: object } = {}) {
  try {
    const response = await fetch(`${sandboxOrigin}/api/v2_1/orders${path}`, {
      method: options.method,
      body: options.body && JSON.stringify(options.body),
      headers: { Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(5000),
      redirect: "manual",
    });
    if (response.status === 401) token = undefined;
    if (!response.ok && !(options.method === "POST" && response.status === 302)) {
      throw new Error(`PayU orders API returned HTTP ${response.status}`);
    }
    return (await response.json()) as unknown;
  } catch (error) {
    logFailure("PayU sandbox request failed", error);
    throw providerError();
  }
}

function paymentAmount(order: StoredOrder) {
  return String(Math.round(order.total * 100));
}

export async function createPayuCheckout(orderId: string, userId: string, customerIp: string) {
  const owner = { _id: orderId, user: userId, currency: "PLN" as const };
  const order = await Order.findOne(owner).select("+payuCheckout.redirectUrl");
  if (!order) throw new HttpError(404, "PayU order not found");
  const expiresAt = reservationExpiresAt(order.createdAt);
  if (order.status !== "AWAITING_PAYMENT" || expiresAt <= Date.now()) {
    throw new HttpError(409, "The order is no longer awaiting payment");
  }
  if (order.payuCheckout?.redirectUrl) return { redirectUrl: order.payuCheckout.redirectUrl };

  const externalOrderId = `slice-${orderId}-${randomUUID()}`;
  const description = `Slice Pizza order #${orderId.slice(-6)}`;
  const totalAmount = paymentAmount(order);
  const body = {
    merchantPosId,
    customerIp,
    continueUrl: new URL(`/orders/${orderId}?payment=payu`, getClientUrl()).href,
    extOrderId: externalOrderId,
    validityTime: String(Math.max(1, Math.floor((expiresAt - Date.now()) / 1000))),
    description,
    currencyCode: "PLN",
    totalAmount,
    products: [{ name: description, unitPrice: totalAmount, quantity: "1" }],
  };
  const checkout = checkoutSchema.safeParse(await payuRequest("", { method: "POST", body }));
  if (!checkout.success) throw providerError();

  // Only the winning, persisted checkout URL can be opened by the customer.
  const active = {
    ...owner,
    status: "AWAITING_PAYMENT" as const,
    createdAt: { $gt: reservationCutoff() },
  };
  const updated = await Order.findOneAndUpdate(
    { ...active, "payuCheckout.orderId": null },
    {
      $set: {
        payuCheckout: {
          orderId: checkout.data.orderId,
          externalOrderId,
          redirectUrl: checkout.data.redirectUri,
        },
      },
    },
    { new: true },
  ).select("+payuCheckout.redirectUrl");
  if (updated) return { redirectUrl: checkout.data.redirectUri };
  const current = await Order.findOne(active).select("+payuCheckout.redirectUrl");
  if (!current?.payuCheckout?.redirectUrl)
    throw new HttpError(409, "The order is no longer awaiting payment");
  return { redirectUrl: current.payuCheckout.redirectUrl };
}

async function readPayuStatus(order: StoredOrder, payuOrderId: string) {
  const result = z
    .object({ orders: z.array(providerOrderSchema).length(1) })
    .safeParse(await payuRequest(`/${encodeURIComponent(payuOrderId)}`));
  const remote = result.success ? result.data.orders[0] : undefined;
  if (
    remote?.orderId !== payuOrderId ||
    remote.extOrderId !== order.payuCheckout?.externalOrderId ||
    remote.merchantPosId !== merchantPosId ||
    remote.totalAmount !== paymentAmount(order) ||
    remote.currencyCode !== order.currency
  ) {
    throw providerError();
  }
  return remote.status;
}

function recordCompletedPayment(order: StoredOrder, payuOrderId: string) {
  return Order.findOneAndUpdate(
    {
      _id: order._id,
      status: "AWAITING_PAYMENT",
      "payuCheckout.orderId": payuOrderId,
    },
    {
      $set: { status: "RECEIVED" },
      $push: { statusHistory: { status: "RECEIVED", changedAt: new Date() } },
    },
    { new: true, runValidators: true },
  );
}

export async function confirmPayuPayment(orderId: string, userId: string) {
  const owner = { _id: orderId, user: userId, currency: "PLN" as const };
  const order = await Order.findOne(owner);
  if (!order) throw new HttpError(404, "PayU order not found");
  const payuOrderId = order.payuCheckout?.orderId;
  if (
    order.status !== "AWAITING_PAYMENT" ||
    !payuOrderId ||
    (await readPayuStatus(order, payuOrderId)) !== "COMPLETED"
  ) {
    return { order, changed: false };
  }
  const updated = await recordCompletedPayment(order, payuOrderId);
  return { order: updated ?? (await Order.findOne(owner).orFail()), changed: Boolean(updated) };
}

export async function reconcilePayuReservation(
  order: StoredOrder,
  cutoff: Date,
  payuOrderId: string,
) {
  let status = await readPayuStatus(order, payuOrderId);
  if (status !== "COMPLETED" && status !== "CANCELED") {
    let cancellationError: unknown;
    try {
      await payuRequest(`/${encodeURIComponent(payuOrderId)}`, { method: "DELETE" });
    } catch (error) {
      // PayU can reject cancellation when payment completes concurrently.
      cancellationError = error;
    }
    status = await readPayuStatus(order, payuOrderId);
    if (cancellationError && status !== "COMPLETED" && status !== "CANCELED")
      throw cancellationError;
  }
  if (status === "COMPLETED") return recordCompletedPayment(order, payuOrderId);
  if (status === "CANCELED") return releaseExpiredReservation(order._id, null, cutoff, payuOrderId);
  return null;
}
