# Pizza Delivery Full-Stack Application

A pizza ordering and inventory management app with a React/Vite frontend and an Express/MongoDB backend. Customers can order from the menu or build a custom pizza. Administrators can manage stock and fulfil orders from the admin dashboard.

- **Accounts.** Email verification, password reset, and a dedicated administrator sign-in at `/admin/login`.
- **Checkout.** The server validates each pizza recipe, calculates the total, and reserves stock in a MongoDB transaction. The local environment template selects PayU Europe Sandbox. Razorpay Test Mode is also supported.
- **Order tracking.** The details page receives Socket.IO updates and polls as a fallback. The order list polls for status changes.
- **Inventory.** Administrators can set per-item thresholds. An hourly job emails a summary of items below their thresholds.

## Project layout

- `client/` contains the React frontend. See the [client roadmap](docs/client/ROADMAP.md) and [design guide](docs/client/DESIGN.md).
- `server/` contains the Express backend, MongoDB models, and scheduled jobs.
- `docs/` contains the [architecture guide](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md), and [implementation plan](docs/IMPLEMENTATION_PLAN.md). Client and server guides live in `docs/client/` and `docs/server/`.
- The [development workflow](docs/DEVELOPMENT.md) covers implementation, verification, and pull requests. The [repository guidelines](AGENTS.md) and [Codex guide](docs/CODEX.md) cover project conventions and agent setup.

## Local development

Use Node.js 22.13.0 or a later 22.x release, npm 11.12.1, and Docker. `.nvmrc` supplies the baseline Node version; `package.json` declares the supported Node/npm versions. From the Pizza Delivery project directory, install dependencies and create the local configuration if `server/.env.development` is missing.

```powershell
npm ci
if (!(Test-Path server/.env.development)) {
  Copy-Item .env.development.example server/.env.development
}
```

Start the local MongoDB replica set using [the Docker guide](docs/server/DOCKER.md). For admin access, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the backend. The server seeds the initial admin account if the configured email is available. The password must be at least eight characters.

Run `npm run dev` to start Vite and Express together. Open `http://localhost:5173`. Vite forwards `/api` and `/socket.io` to Express on port `5000`. Keep `CLIENT_URL=http://localhost:5173` and `PORT=5000` when using the default Vite settings. Check `/api/health` for `database: connected`.

In Turborepo's interactive terminal, use the up and down arrow keys to switch between the client and server logs. Use `npm run dev -- --ui=stream` to print both log streams directly. Press `Ctrl+C` to stop both processes. Use `npm run dev:server` or `npm run dev:client` to launch a single process.

Use [Mailpit](#local-development-with-mailpit) to test email delivery and password resets. For development without SMTP, clear `SMTP_HOST` to enable a local email-verification link in the UI.

### Test checkout with PayU Europe

Set `PAYMENT_PROVIDER=payu-sandbox` in `server/.env.development` and restart Express. The development template already selects this mode. New orders and the storefront use PLN. The app uses PayU's public sandbox POS, so no account or merchant keys are needed.

Place an order and choose **Pay with PayU (test)**. In the [PayU Sandbox](https://developers.payu.com/europe/docs/testing/sandbox/), choose **Bank transfer → mTransfer** and enter a test email such as `pizza.test@example.com`. Select **Positive authorization**, then **Continue** to return to order tracking. The server verifies the payment with PayU before marking the order as received.

For the cancellation scenario, choose **Negative authorization** on a separate order. The reservation expires after 15 minutes. At the next scheduled check, the server confirms cancellation with PayU before releasing the stock. The [latest acceptance results](docs/IMPLEMENTATION_PLAN.md#acceptance-checks-on-2026-11-30) cover both scenarios and the mixed-cart total of PLN 27.00.

Existing USD and INR orders continue to use the Razorpay flow. To create new Razorpay orders, omit `PAYMENT_PROVIDER` and configure Razorpay test keys.

## Build and tests

```powershell
npm run check
```

This runs ESLint and checks Prettier formatting, builds and type-checks both packages, and runs the server and client test suites. For targeted checks, use `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` for the server, or `npm run test:client` for the client.

To include the live MongoDB reservation test and run the browser smoke tests, start the [local replica set](docs/server/DOCKER.md). Use a dedicated test database for browser runs. The reservation suite creates its own temporary database.

```powershell
npm run db:up
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27018/pizza_pipeline?replicaSet=rs0&directConnection=true'
npm exec --workspace client -- playwright install chromium
npm run check:full
```

`check:full` fails immediately without `TEST_MONGODB_URI`, runs all fast checks with the live reservation suite enabled, then runs E2E. A database connection failure fails the suite. `check` alone may skip the live suite and does not run E2E. Always use a dedicated test database, never development or production data.

Playwright starts the built application on port `4173` and runs it with desktop and mobile Chromium settings. The suite covers cart persistence, access restrictions, verified-customer checkout, persisted order totals, authenticated admin status changes, Socket.IO delivery, and HTTP polling with Socket.IO blocked. Accounts are isolated fixtures; fulfilment starts from an explicitly seeded paid status. Payment-provider sandbox checks remain separate.

Failed browser runs retain traces and screenshots under `client/test-results/`. GitHub Actions installs the declared Node/npm versions and runs `check:full` with a disposable replica set.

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

After deployment, follow the [public staging acceptance checklist](docs/ROADMAP.md#next-milestone-public-staging-acceptance).

### Render staging

Create a Node Web Service with `WebDev-L3-PizzaDelivery` as the root directory. Express serves the Vite build, API, and Socket.IO from the same origin when `SERVE_CLIENT=true`.

| Setting | Value |
| --- | --- |
| Build command | `npm ci --include=dev && npm run build` |
| Start command | `CLIENT_URL="$RENDER_EXTERNAL_URL" npm start` |
| Health check path | `/api/health` |
| Environment | `NODE_VERSION=22`, `SERVE_CLIENT=true`, `PAYMENT_PROVIDER=payu-sandbox` |

Set `MONGODB_URI` and `JWT_SECRET` in the service environment. In Atlas, allow the service's outbound IP ranges and use a database user with `readWrite` access to the staging database. For email on Render Free, set the SMTP variables for a provider that supports port `2525`. To enable the admin dashboard, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the service.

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
