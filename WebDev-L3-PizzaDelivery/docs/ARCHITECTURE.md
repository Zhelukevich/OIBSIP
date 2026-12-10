# Pizza Delivery Architecture

Pizza Delivery is a React and Vite single-page application backed by an Express API and a MongoDB replica set. Customers browse the menu, build pizzas, pay, and track orders. Administrators manage inventory and order fulfilment.

```mermaid
flowchart LR
    Browser[React SPA] -->|HTTP /api| API[Express API]
    Browser <-->|Socket.IO| Events[Order status events]
    API --> Services[Account, order, and payment services]
    Services -->|Mongoose| DB[(MongoDB replica set)]
    Services --> Payments[PayU Sandbox / Razorpay]
    Services --> SMTP[SMTP]
    Jobs[Scheduled jobs] --> Services
    Jobs --> DB
    Jobs --> SMTP
    API --> Events
    Jobs --> Events
```

## Runtime and source layout

| Area | Responsibility | Entry point |
| --- | --- | --- |
| Frontend | Routing, session and cart state, storefront, builder, checkout, tracking, and administration. | [App.tsx](../client/src/App.tsx), [pages](../client/src/pages), [API client](../client/src/services/api.ts) |
| HTTP API | CORS, route registration, request validation, authorization, error responses, and optional SPA hosting. | [app.ts](../server/src/app.ts), [routes](../server/src/routes), [middleware](../server/src/middleware) |
| Server startup | Connects to MongoDB, initializes models and seed data, starts HTTP and Socket.IO, and manages scheduled jobs and shutdown. | [server.ts](../server/src/server.ts) |
| Business logic and persistence | Account lifecycle, order creation and stock reservation, payment reconciliation, and Mongoose models. | [services](../server/src/services), [models](../server/src/models) |

## API and access

| Path | Responsibility |
| --- | --- |
| `/api/health` | Reports the HTTP service and MongoDB connection status. |
| `/api/catalog` | Serves the public ingredient catalog and checkout currency. |
| `/api/auth` | Registers customers, verifies email, signs users in, returns the current account, and handles password recovery. A dedicated admin sign-in checks the account role. |
| `/api/orders` | Creates orders for verified accounts. Customer order reads are scoped to the requester. |
| `/api/payments` | Creates and verifies provider checkout for the order owner. The Razorpay webhook verifies the signature against the raw request body. |
| `/api/admin` | Requires the admin role for inventory management, order listing, and fulfilment updates. |

The browser stores the bearer JWT under `pizza_token` and the cached user under `pizza_user` in `localStorage`. The API client attaches the JWT to requests. Socket.IO verifies the JWT at handshake and checks ownership or the admin role before admitting a socket to `order:<id>`. Email verification and password reset use expiring tokens whose digests are stored in MongoDB. [API client](../client/src/services/api.ts), [app](../client/src/App.tsx), [auth middleware](../server/src/middleware/auth.ts), [account service](../server/src/services/accounts.ts), [order sockets](../server/src/realtime/orders.ts)

## Order, stock, and payment flow

1. The cart submits `pizzas` to `POST /api/orders` with each recipe's ingredient IDs and quantity. The server requires one base, one sauce, one cheese, and at least one vegetable. Each ingredient ID may appear only once per recipe. [Checkout page](../client/src/pages/CheckoutPage.tsx), [order route](../server/src/routes/order.routes.ts)
2. The order service calculates the total and aggregates ingredient quantities across the cart. One MongoDB transaction decrements stock and creates an `AWAITING_PAYMENT` order. Unavailable ingredients or insufficient stock produce HTTP `409`. The stored order includes ingredient names and quantities, total, currency, and status history. [Order service](../server/src/services/orders.ts), [order model](../server/src/models/Order.ts)
3. The tracking page opens checkout using the order's stored currency. PLN uses a redirect to PayU Europe Sandbox and server-side verification of the provider order, amount, and currency. Razorpay supports USD and INR orders and uses server-side capture verification and a signed webhook. A conditional update moves a successfully paid order to `RECEIVED` and appends the status once. [Tracking page](../client/src/pages/TrackingPage.tsx), [PayU service](../server/src/services/payu.ts), [Razorpay service](../server/src/services/payments.ts)
4. The reservation job checks expired orders every minute after their 15-minute payment window. It reconciles provider state before marking an order `PAYMENT_FAILED` and restoring stock in the same transaction. The Razorpay flow requests a refund if a capture arrives after the stock has been released. [Reservation job](../server/src/jobs/reservations.ts), [order service](../server/src/services/orders.ts), [Razorpay service](../server/src/services/payments.ts)
5. The admin can move a paid order from `RECEIVED` to `IN_KITCHEN`, `SENT_TO_DELIVERY`, and `DELIVERED`, or cancel it before delivery. Status changes append to the history and emit `order.statusChanged` after the write succeeds. The tracking page refetches over HTTP when it receives the event and also polls every 15 seconds. The customer's orders list polls separately. [Admin routes](../server/src/routes/admin.routes.ts), [order sockets](../server/src/realtime/orders.ts), [tracking page](../client/src/pages/TrackingPage.tsx), [orders list](../client/src/pages/OrdersPage.tsx)

## Data and background jobs

| Model | Contents |
| --- | --- |
| [`User`](../server/src/models/User.ts) | Account identity, role, password hash, and email verification and reset state. |
| [`Inventory`](../server/src/models/Inventory.ts) | Ingredient category, name, stock quantity, alert threshold, and availability flag. |
| [`Order`](../server/src/models/Order.ts) | Customer reference, aggregated ingredients, total and currency, payment references, current status, and timestamped status history. |

The server process runs both reservation reconciliation and an hourly stock check. The stock job sends one email to the configured administrator when recorded quantities fall below their individual thresholds. SMTP also delivers verification and password-reset links. [Stock job](../server/src/jobs/lowStock.ts), [email service](../server/src/services/email.ts)

## Deployment topology

- **Local development.** Vite serves the browser app and proxies `/api` and `/socket.io` to Express. MongoDB runs as a replica set so order and stock writes can use transactions. [Local setup](../README.md#local-development), [Docker guide](server/DOCKER.md)
- **Same-origin staging.** With `SERVE_CLIENT=true`, Express serves `client/dist`, API routes, and Socket.IO from the same origin. [Render staging](../README.md#render-staging)
- **Separate frontend hosting.** The frontend host proxies `/api` to Express and serves `index.html` for SPA routes. It can proxy `/socket.io` with WebSocket upgrades or use `VITE_SOCKET_ORIGIN` to point the client at the backend. `CLIENT_URL` configures the allowed frontend origin and the base URL for emails and payment returns. [Staging setup](../README.md#staging-deployment)

See the [roadmap](ROADMAP.md) for the staging acceptance criteria and [implementation plan](IMPLEMENTATION_PLAN.md) for the recorded local results.
