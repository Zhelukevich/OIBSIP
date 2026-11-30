# Pizza Delivery Full-Stack Application

A pizza ordering and inventory management app with a React/Vite frontend and an Express/MongoDB backend. Customers can order from the menu or build a custom pizza. Administrators can manage stock and fulfil orders from the admin dashboard.

- **Accounts.** Email verification, password reset, and a dedicated administrator sign-in at `/admin/login`.
- **Checkout.** The server validates each pizza recipe, calculates the total, and reserves stock in a MongoDB transaction. The local environment template selects PayU Europe Sandbox. Razorpay Test Mode is also supported.
- **Order tracking.** The details page receives Socket.IO updates and polls as a fallback. The order list polls for status changes.
- **Inventory.** Administrators can set per-item thresholds. An hourly job emails a summary of items below their thresholds.

## Project layout

- `client/` contains the React frontend. See the [design guide](client/DESIGN.md).
- `server/` contains the Express backend, MongoDB models, and scheduled jobs.
- The [feature checklist](CHECKLIST.md) and [implementation plan](docs/IMPLEMENTATION_PLAN.md) record feature status and acceptance results.
- [Repository guidelines](AGENTS.md) cover development conventions and testing.

## Local development

Use Node.js 22, npm, and Docker. From the Pizza Delivery project directory, install dependencies and create the local configuration if `server/.env.development` is missing.

```powershell
npm ci --prefix client
npm ci --prefix server
if (!(Test-Path server/.env.development)) {
  Copy-Item .env.development.example server/.env.development
}
```

Start the local MongoDB replica set using [the Docker guide](docs/DOCKER.md). For admin access, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the backend. The server seeds the initial admin account if the configured email is available. The password must be at least eight characters.

Run `npm run dev:server` and `npm run dev:client` in separate terminals. Open `http://localhost:5173`. Vite forwards `/api` and `/socket.io` to Express on port `5000`. Keep `CLIENT_URL=http://localhost:5173` and `PORT=5000` when using the default Vite settings. Check `/api/health` for `database: connected`.

Use [Mailpit](#local-development-with-mailpit) to test email delivery and password resets. For development without SMTP, clear `SMTP_HOST` to enable a local email-verification link in the UI.

### Test checkout with PayU Europe

Set `PAYMENT_PROVIDER=payu-sandbox` in `server/.env.development` and restart Express. The development template already selects this mode. New orders and the storefront use PLN. The app uses PayU's public sandbox POS, so no account or merchant keys are needed.

Place an order and choose **Pay with PayU (test)**. In the [PayU Sandbox](https://developers.payu.com/europe/docs/testing/sandbox/), choose **Bank transfer → mTransfer** and enter a test email such as `pizza.test@example.com`. Select **Positive authorization**, then **Continue** to return to order tracking. The server verifies the payment with PayU before marking the order as received.

For the cancellation scenario, choose **Negative authorization** on a separate order. The reservation expires after 15 minutes. At the next scheduled check, the server confirms cancellation with PayU before releasing the stock. The [latest acceptance results](docs/IMPLEMENTATION_PLAN.md#acceptance-checks-on-2026-11-30) cover both scenarios and the mixed-cart total of PLN 27.00.

Existing USD and INR orders continue to use the Razorpay flow. To create new Razorpay orders, omit `PAYMENT_PROVIDER` and configure Razorpay test keys.

## Build and tests

```powershell
npm run build
npm run typecheck
npm test
npm --prefix client test -- --run
```

To include the live MongoDB reservation tests, start the local replica set, set `TEST_MONGODB_URI`, and run `npm test`. The integration suite creates its own temporary database.

```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/?replicaSet=rs0&directConnection=true'
npm test
```

## Staging deployment

Build the client and server from the same commit. The current checkout sends `pizzas` to `POST /api/orders`, so deploying the two builds together keeps the request format compatible.

Set backend variables from the [production template](.env.production.example) in your hosting provider's settings. For a self-hosted deployment, use `server/.env.production`. Process variables take precedence over file values. Keep real credentials in the backend environment.

| Variable | Staging value |
| --- | --- |
| `CLIENT_URL` | The public frontend origin, such as `https://pizza.example.com`. Express and Socket.IO use it for CORS, and account emails use it for links. |
| `MONGODB_URI` | A separate staging database on a MongoDB replica set. Creating orders and reserving stock require transactions. |
| `JWT_SECRET` | A unique random secret of at least 32 characters. Generate one with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. |
| `PORT` | The port supplied by your hosting provider, or `5000` by default. |
| `PAYMENT_PROVIDER` | Set `payu-sandbox` explicitly to verify PayU on staging. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Credentials for seeding the initial administrator. |
| SMTP settings | Use a staging SMTP service for verification links, password resets, and stock alerts. See [email configuration](#email-configuration). |

Run `npm run build`, publish `client/dist` as static files, and start Express with `npm start`. The start command selects production mode. Configure frontend routing in this order.

1. Proxy `/api` to Express. The browser uses `/api` on the frontend origin.
2. Proxy `/socket.io` to Express with WebSocket upgrades, or set `VITE_SOCKET_ORIGIN` to the public Express origin before building the client.
3. Serve `index.html` for client routes such as `/admin/login`, `/orders/:id`, and `/reset-password`.

After deployment, check `/api/health` from the public frontend origin. Register a test customer, confirm their email, complete a sandbox payment, and verify that a status change from the admin dashboard reaches the customer's tracking page. The public staging check remains pending.

### Render Free Web Service

Create a Node Web Service from the GitHub repository. Use one service for the frontend, API, and Socket.IO.

| Render setting | Value |
| --- | --- |
| Root Directory | `WebDev-L3-PizzaDelivery` |
| Build Command | `npm ci --prefix client --include=dev && npm ci --prefix server --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Instance Type | `Free` |

Set `NODE_VERSION=22`, `SERVE_CLIENT=true`, and `CLIENT_URL` to the service's HTTPS `onrender.com` origin. Leave `PORT` to Render and keep `VITE_SOCKET_ORIGIN` unset so the browser uses the same origin. Add the staging database, JWT secret, admin credentials, and `PAYMENT_PROVIDER=payu-sandbox` in the service's environment settings.

For email, use an SMTP relay that supports port `2525`, such as Brevo. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `EMAIL_FROM` to the relay settings. Render Free blocks the standard SMTP ports used by Gmail. Render also sleeps after 15 minutes of inactivity. Expired reservations are reconciled when the server starts again, and hourly inventory alerts run while the server is awake. [Render Free limits](https://render.com/docs/free)

### Razorpay Test Mode

To test Razorpay on a deployed instance, omit `PAYMENT_PROVIDER` and supply `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` for Test Mode.

Enable automatic capture in Razorpay and register `https://<api-host>/api/payments/webhook` for `payment.captured` events. Set `RAZORPAY_WEBHOOK_SECRET` to the secret used when creating that webhook. Unpaid orders reserve stock for 15 minutes. The server checks expired orders against Razorpay every minute and restores stock when payment has not been captured. The webhook initiates a refund if Razorpay captures payment after stock has been released. [Razorpay webhook setup](https://razorpay.com/docs/webhooks/setup-edit-payments/)

## Email configuration

### Local development with Mailpit

Start Mailpit and use these values in `server/.env.development`.

```powershell
docker run -d --name mailpit -p 127.0.0.1:8025:8025 -p 127.0.0.1:1025:1025 axllent/mailpit
```

```env
CLIENT_URL=http://localhost:5173
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM=pizza@example.test
```

Open the Mailpit inbox at `http://localhost:8025`. To restart an existing container, run `docker start mailpit`.

### Production with Gmail SMTP

Set these environment variables on the deployed **backend** or in `server/.env.production` when using a file-based setup. Set `CLIENT_URL` to the public frontend URL so email links open the deployed site.

```env
NODE_ENV=production
CLIENT_URL=https://your-frontend.example.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-address@gmail.com
EMAIL_FROM=your-address@gmail.com
```

Set `SMTP_PASSWORD` in the hosting provider's secret settings to a Google app password, with the display spaces removed. Creating an app password requires 2-Step Verification. [Google app passwords](https://support.google.com/accounts/answer/185833)

## Email verification

In local development without SMTP, registration exposes a local verification link in the UI.

Verification links expire after 24 hours. Users can sign in to request a new link from `/verify-email`. Creating an order requires a confirmed email address. If a signed-in customer verifies their email during checkout, the app refreshes the session and returns them to the cart.

## Password recovery

Password recovery uses the same SMTP settings and `CLIENT_URL`. On the sign-in page, choose **Forgot your password?** and enter the account email. The email links to `/reset-password` on the frontend. The link expires after one hour and can be used once. Local end-to-end testing requires an SMTP inbox or a local SMTP capture service.
