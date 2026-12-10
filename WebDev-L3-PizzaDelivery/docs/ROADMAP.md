# Pizza Delivery Roadmap

The goal is a production-grade pizza ordering and inventory management platform with separate customer and administrator roles, real-time tracking, payments, and automatic stock alerts. The core features are implemented. Public staging acceptance is the next documented milestone. [Architecture](ARCHITECTURE.md), [local acceptance results](IMPLEMENTATION_PLAN.md#acceptance-checks-on-2026-11-30)

## Next milestone: public staging acceptance

See the [client roadmap](client/ROADMAP.md) for browser and interface acceptance checks.

- [ ] Deploy the client and server from the same commit, with a separate MongoDB replica set, staging SMTP, and `PAYMENT_PROVIDER=payu-sandbox`. [Staging setup](../README.md#staging-deployment)
- [ ] From the public frontend origin, confirm that `/api/health` reports a connected database and that direct navigation to `/admin/login` and an order details URL reaches the SPA.
- [ ] Register a staging customer, confirm the account through a delivered verification email, and complete a PayU sandbox payment with a mixed cart. Check that the stored total matches the provider amount and repeated confirmation records `RECEIVED` once.
- [ ] Update the paid order as an administrator and confirm that the customer's tracking page refreshes through Socket.IO. Repeat with Socket.IO disabled to verify the HTTP fallback.
- [ ] Cancel a separate sandbox checkout and confirm that the expiry job restores its reserved quantities once. Verify that staging SMTP delivers a password-reset email and a grouped low-stock alert.
- [ ] Record the deployment URL, commit, test date, and results in the [implementation plan](IMPLEMENTATION_PLAN.md).

## Implemented features

Status recorded on 2026-11-30. [Local acceptance results](IMPLEMENTATION_PLAN.md#acceptance-checks-on-2026-11-30)

### Customer

- [x] User registration with email verification. The flow includes expiring links and a resend action. [Auth routes](../server/src/routes/auth.routes.ts)
- [x] User login with JWT-based authorisation. [Auth middleware](../server/src/middleware/auth.ts)
- [x] Forgot password flow *(email reset link)*. Users can request a clickable, single-use link that expires after one hour and choose a new password. [Auth routes](../server/src/routes/auth.routes.ts), [recovery pages](../client/src/pages/PasswordRecoveryPage.tsx)
- [x] Dashboard displaying available pizza varieties. The home page shows three ready-made pizzas with prices and availability based on ingredient stock. Customers can add available pizzas to the cart or open the custom pizza builder. [Storefront](../client/src/pages/StorefrontPage.tsx)
- [x] Custom pizza builder flow. The dedicated page guides customers through four steps and shows the recipe and running total before adding the pizza to the cart. [Builder page](../client/src/pages/BuilderPage.tsx)
  - [x] **Step 1:** Choose a pizza base *(5 options seeded)*.
  - [x] **Step 2:** Choose a sauce *(5 options seeded)*.
  - [x] **Step 3:** Choose a cheese type.
  - [x] **Step 4:** Choose vegetables *(multiple select)*.
- [x] Order summary page before payment. The order details page shows the ingredients and total before opening checkout. [Tracking page](../client/src/pages/TrackingPage.tsx)
- [x] Server-side recipe validation. Each pizza requires one base, one sauce, one cheese, and at least one distinct vegetable. The server combines quantities across pizzas when reserving stock. [Order service](../server/src/services/orders.ts)
- [x] Verify checkout end to end in PayU Europe Sandbox. On 2026-11-30, the mTransfer simulator completed a PLN 27.00 checkout with a menu pizza and a custom pizza. The server confirmed the payment once. A separate sandbox order verified cancellation and stock release after the full 15-minute reservation. [Payment routes](../server/src/routes/payment.routes.ts)
- [x] Real-time order status display on user dashboard (`Order Received` → `In Kitchen` → `Sent to Delivery`). The order details page updates via Socket.IO and polling. The orders list refreshes every 15 seconds after each request completes. [Orders list](../client/src/pages/OrdersPage.tsx), [tracking page](../client/src/pages/TrackingPage.tsx)

### Administrator

- [x] Admin accounts are seeded separately, public registration creates customer accounts, and admin routes check the role. The admin sign-in page uses a dedicated role-checked endpoint. [Server](../server/src/server.ts), [app](../client/src/App.tsx)
- [x] Inventory dashboard showing current stock of **pizza bases**, **sauces**, **cheeses**, and **vegetables**. [Admin page](../client/src/pages/AdminPage.tsx)
- [x] Stock automatically decremented after each order. Order creation reserves stock in a transaction. Failed or abandoned payments release reserved stock after 15 minutes. [Order service](../server/src/services/orders.ts), [reservation job](../server/src/jobs/reservations.ts)
- [x] Manual stock update capability for each inventory item. [Admin page](../client/src/pages/AdminPage.tsx), [admin routes](../server/src/routes/admin.routes.ts)
- [x] Automated email notification to admin when inventory falls below a configurable threshold. An hourly `node-cron` job sends a grouped email using per-item thresholds and configured SMTP. [Low-stock job](../server/src/jobs/lowStock.ts)
- [x] Order management panel to view incoming orders and update their status. The API validates transitions and records status history. [Admin page](../client/src/pages/AdminPage.tsx), [admin routes](../server/src/routes/admin.routes.ts)
- [x] Status changes appear on the user's dashboard. Admin updates trigger refreshes on the order details page, and Socket.IO checks order ownership or admin access before each subscription. The orders list polls for updated statuses. [Orders list](../client/src/pages/OrdersPage.tsx), [admin routes](../server/src/routes/admin.routes.ts), [order sockets](../server/src/realtime/orders.ts)
