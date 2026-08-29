import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  use: { baseURL: "http://127.0.0.1:3001", trace: "on-first-retry" },
  webServer: { command: "npm run dev", url: "http://127.0.0.1:3001/login", reuseExistingServer: !process.env.CI, timeout: 120_000, env: { DATABASE_URL: process.env.DATABASE_URL || "postgresql://lucha:lucha_dev@localhost:5432/lucha_libro?schema=public", SESSION_COOKIE_NAME: "ll_e2e_session" } },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
