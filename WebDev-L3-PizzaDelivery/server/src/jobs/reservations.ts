import type { Application } from "express";
import cron from "node-cron";
import { logFailure } from "../middleware/errors.js";
import { Order } from "../models/Order.js";
import { publishOrderStatus } from "../realtime/orders.js";
import { reservationCutoff } from "../services/orders.js";
import { reconcileExpiredReservation } from "../services/payments.js";
import { reservationRetry } from "../services/reservationRecovery.js";

export function startReservationJob(app: Application) {
  let running: Promise<void> | undefined;
  let stopping = false;

  async function expireReservations() {
    const cutoff = reservationCutoff();
    const orders = Order.find({
      status: "AWAITING_PAYMENT",
      createdAt: { $lte: cutoff },
      $or: [
        { "reservationRecovery.nextAttemptAt": { $exists: false } },
        { "reservationRecovery.nextAttemptAt": { $lte: new Date() } },
      ],
    }).cursor();
    try {
      for await (const order of orders) {
        if (stopping) break;
        try {
          const updated = await reconcileExpiredReservation(order, cutoff);
          if (updated) publishOrderStatus(app, updated);
        } catch (error) {
          logFailure(`Failed to reconcile reservation for order ${order.id}`, error);
          const attempts = (order.reservationRecovery?.attempts ?? 0) + 1;
          const retry = reservationRetry(attempts, Date.now());
          await Order.updateOne(
            { _id: order._id, status: "AWAITING_PAYMENT" },
            {
              $inc: { "reservationRecovery.attempts": 1 },
              $set: {
                "reservationRecovery.lastFailureAt": new Date(),
                "reservationRecovery.nextAttemptAt": retry.nextAttemptAt,
              },
            },
          );
          console.error("Reservation reconciliation retry scheduled", {
            orderId: order.id,
            attempts,
            ...retry,
          });
        }
      }
    } finally {
      await orders.close();
    }
  }

  function run() {
    running ??= expireReservations()
      .catch((error: unknown) => logFailure("Reservation expiry failed", error))
      .finally(() => {
        running = undefined;
      });
  }

  const task = cron.schedule("* * * * *", run);
  run();
  return async function stop() {
    stopping = true;
    await task.destroy();
    await running;
  };
}
