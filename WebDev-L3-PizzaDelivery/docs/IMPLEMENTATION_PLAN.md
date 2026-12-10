# Pizza Delivery Implementation Plan

Status updated on 2026-11-30. The [roadmap](ROADMAP.md#implemented-features) records the implemented requirements.

## Implementation

- **Checkout and recipes.** The cart sends each pizza's ingredient IDs and quantity. The API validates each recipe and combines quantities across pizzas. It checks active inventory, reserves stock, and creates the order in a single MongoDB transaction. The stored order still contains the aggregated ingredients and server-calculated total. [Checkout page](../client/src/pages/CheckoutPage.tsx), [order route](../server/src/routes/order.routes.ts), [order service](../server/src/services/orders.ts)
- **Payment states.** The tracking page shows the server total and ingredients and disables payment while a request is in progress. It handles pending confirmation, payment errors, cancellation, and reservation expiry. Confirmed payments move to the fulfilment timeline. [Tracking page](../client/src/pages/TrackingPage.tsx)
- **Accounts.** The admin form at `/admin/login` uses `POST /api/auth/admin/login`, which checks the role after validating credentials. The original login route still accepts existing admin clients. Email confirmation refreshes the signed-in account through `GET /api/auth/me` so a customer can return to checkout with the same session. [Auth routes](../server/src/routes/auth.routes.ts), [verification page](../client/src/pages/VerifyEmailPage.tsx)
- **Fulfilment.** Order details subscribe to Socket.IO after authentication and check for updates through HTTP every 15 seconds. The list polls while open. When deploying the client and Socket.IO server on different origins, set `VITE_SOCKET_ORIGIN` to the server origin. [Order sockets](../server/src/realtime/orders.ts), [tracking page](../client/src/pages/TrackingPage.tsx), [orders list](../client/src/pages/OrdersPage.tsx)
- **Inventory alerts.** The hourly job sends one email listing items below their individual thresholds. [Low-stock job](../server/src/jobs/lowStock.ts)

## Acceptance checks on 2026-11-30

| Area | Result |
| --- | --- |
| Accounts | In Playwright, the admin signed in through the dedicated page and a customer was rejected there. A new customer verified an email received through Mailpit and resumed checkout with the same session. Password recovery through a Mailpit link accepted the new password. |
| Catalog and checkout | In Playwright with MongoDB, a mixed cart contained a menu pizza and a custom pizza with two vegetables. Back navigation preserved builder choices. A stock change caused an HTTP 409. Adjusting the cart allowed checkout and produced the expected PLN 27 total and inventory deductions. |
| Fulfilment | With live MongoDB and Socket.IO, the owner and admin received status updates. A second customer could neither retrieve the order nor join its room. With Socket.IO blocked on the tracking page, the details refreshed through HTTP. The order list refreshed through its own polling. |
| Inventory | The hourly job callback was invoked locally. Mailpit received one message containing two below-threshold items. An item exactly at the threshold was excluded. A run with an unreachable SMTP port logged the error, and a later run delivered successfully. |
| PayU Europe Sandbox | After the recipe change, a browser order containing a menu pizza and a custom pizza with two vegetables showed PLN 27.00 in the app and in PayU. The mTransfer simulator completed the payment. PayU returned `COMPLETED` and `2700` minor units. Three subsequent verification requests preserved one `RECEIVED` history entry and the original stock deductions. |
| PayU cancellation and expiry | The mTransfer simulator declined a separate PLN 12.00 payment, and PayU reported `CANCELED`. The stock remained reserved for the full 15 minutes. The scheduled job then added one `PAYMENT_FAILED` entry and restored only the canceled order's stock. The next scheduled run kept the same history and stock balances. |
| Automated checks | The production client build succeeded. Vitest passed 14 client cases. Node passed 17 cases in the repository's server test directories with the local MongoDB replica set. Vite emitted existing Rollup warnings about Zod annotations. |
