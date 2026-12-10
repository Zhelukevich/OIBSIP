import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

const mongoUri = process.env.TEST_MONGODB_URI;
if (!mongoUri) {
  throw new Error("Set TEST_MONGODB_URI to a local test database on a MongoDB replica set.");
}

const origin = "http://127.0.0.1:4173";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 1 : undefined,
  globalTimeout: 120_000,
  use: {
    baseURL: origin,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "node ../server/dist/server.js --production",
    url: `${origin}/api/health`,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 12_000 },
    env: {
      PORT: "4173",
      CLIENT_URL: origin,
      MONGODB_URI: mongoUri,
      JWT_SECRET: randomBytes(32).toString("hex"),
      SERVE_CLIENT: "true",
      ADMIN_EMAIL: "",
      ADMIN_PASSWORD: "",
      SMTP_HOST: "",
      PAYMENT_PROVIDER: "",
    },
  },
});
