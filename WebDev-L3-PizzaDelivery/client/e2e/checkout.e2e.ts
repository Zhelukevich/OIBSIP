import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";

const requireServer = createRequire(new URL("../../server/package.json", import.meta.url));
const mongoose = requireServer("mongoose");
const bcrypt = requireServer("bcryptjs");

for (const transport of ["socket", "polling"]) {
  test(`verified customer checks out and tracks fulfilment via ${transport}`, async ({
    page,
    request,
  }) => {
    test.setTimeout(45_000);
    const connection = await mongoose
      .createConnection(process.env.PIZZA_E2E_MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
      .asPromise();
    const email = `checkout-${randomUUID()}@example.test`;
    const password = randomUUID();
    const userId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    if (transport === "polling") {
      await page.route("**/socket.io/**", (route) => route.abort());
    }
    try {
      await connection.collection("users").insertOne({
        _id: userId,
        name: "Checkout customer",
        email,
        passwordHash: await bcrypt.hash(password, 10),
        role: "user",
        emailVerified: true,
      });
      const login = await request.post("/api/auth/login", { data: { email, password } });
      expect(login.ok()).toBeTruthy();
      const session = await login.json();
      await page.addInitScript(({ token, user }) => {
        localStorage.setItem("pizza_token", token);
        localStorage.setItem("pizza_user", JSON.stringify(user));
      }, session);
      await page.goto("/");
      await page.getByRole("button", { name: "Add The Classic to cart", exact: true }).click();
      await page.getByRole("link", { name: "Cart, 1 pizza", exact: true }).click();
      const created = page.waitForResponse(
        (response) =>
          response.url().endsWith("/api/orders") && response.request().method() === "POST",
      );
      await page.getByRole("button", { name: "Continue to payment" }).click();
      const response = await created;
      expect(response.status()).toBe(201);
      const { order } = await response.json();
      expect(order.status).toBe("AWAITING_PAYMENT");
      expect(order.total).toBeGreaterThan(0);
      await expect(page).toHaveURL(new RegExp(`/orders/${order._id}$`));
      await expect(
        page.getByRole("heading", { name: "Awaiting payment", exact: true }),
      ).toBeVisible();
      await page.reload();
      await expect(
        page.getByRole("heading", { name: "Awaiting payment", exact: true }),
      ).toBeVisible();
      const mine = await request.get(`/api/orders/${order._id}`, {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      expect(mine.ok()).toBeTruthy();
      expect((await mine.json()).order.total).toBe(order.total);
      // A paid fixture starts fulfilment coverage; provider confirmation is tested separately.
      await connection.collection("orders").updateOne(
        { _id: new mongoose.Types.ObjectId(order._id) },
        {
          $set: { status: "RECEIVED" },
          $push: { statusHistory: { status: "RECEIVED", changedAt: new Date() } },
        },
      );
      await connection.collection("users").insertOne({
        _id: adminId,
        name: "Tracking admin",
        email: `admin-${email}`,
        passwordHash: await bcrypt.hash(password, 10),
        role: "admin",
        emailVerified: true,
      });
      const adminLogin = await request.post("/api/auth/admin/login", {
        data: { email: `admin-${email}`, password },
      });
      expect(adminLogin.ok()).toBeTruthy();
      const admin = await adminLogin.json();
      let receivedEvent = false;
      function observePayload(payload: string) {
        if (payload.includes("order.statusChanged") && payload.includes(order._id)) {
          receivedEvent = true;
        }
      }
      page.on("websocket", (socket) => {
        socket.on("framereceived", ({ payload }) => observePayload(String(payload)));
      });
      page.on("response", async (response) => {
        if (response.url().includes("/socket.io/") && response.request().method() === "GET") {
          try {
            observePayload(await response.text());
          } catch {
            // Navigation can abort a transport poll before its body is available.
          }
        }
      });
      await page.reload();
      await expect(page.locator('[aria-current="step"]')).toContainText("Order received");
      async function changeStatus() {
        const changed = await request.patch(`/api/admin/orders/${order._id}/status`, {
          headers: { Authorization: `Bearer ${admin.token}` },
          data: { status: "IN_KITCHEN" },
        });
        expect(changed.ok()).toBeTruthy();
      }
      if (transport === "socket") {
        // Reset only this fixture between attempts to tolerate asynchronous room joining.
        // Production transitions reject repeated same-status updates.
        await expect
          .poll(
            async () => {
              if (receivedEvent) return true;
              await connection
                .collection("orders")
                .updateOne(
                  { _id: new mongoose.Types.ObjectId(order._id), user: userId },
                  { $set: { status: "RECEIVED" } },
                );
              await changeStatus();
              return receivedEvent;
            },
            { timeout: 5000 },
          )
          .toBeTruthy();
      } else {
        await changeStatus();
      }
      await expect(page.locator('[aria-current="step"]')).toContainText("In the kitchen", {
        timeout: transport === "socket" ? 5000 : 20000,
      });
      if (transport === "socket") expect(receivedEvent).toBeTruthy();
    } finally {
      try {
        // Restore only this test's reservations; never reset shared catalog data.
        const orders = await connection.collection("orders").find({ user: userId }).toArray();
        for (const order of orders) {
          for (const ingredient of order.ingredients) {
            await connection
              .collection("inventories")
              .updateOne(
                { _id: ingredient.inventoryItem },
                { $inc: { quantity: ingredient.quantity } },
              );
          }
        }
        await connection.collection("orders").deleteMany({ user: userId });
        await connection.collection("users").deleteMany({ _id: { $in: [userId, adminId] } });
      } finally {
        await connection.close();
      }
    }
  });
}
