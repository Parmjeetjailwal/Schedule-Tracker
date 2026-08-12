import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/** End-to-end runs use their own database so dev data is never touched. */
const E2E_DATABASE_URL = `file:${path.resolve(__dirname, "prisma/e2e.db")}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
      testIgnore: /mobile\.spec\.ts/,
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 5"] },
      testMatch: /mobile\.spec\.ts/,
    },
  ],
  webServer: {
    command: [
      "pnpm exec prisma db push --skip-generate --force-reset",
      "pnpm exec tsx prisma/seed.ts",
      `pnpm exec next dev --port ${PORT}`,
    ].join(" && "),
    url: BASE_URL,
    reuseExistingServer: false,
    stdout: "pipe",
    stderr: "pipe",
    timeout: 180_000,
    env: {
      ...process.env,
      DATABASE_URL: E2E_DATABASE_URL,
    },
  },
});
