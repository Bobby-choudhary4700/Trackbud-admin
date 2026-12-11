import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests of the admin app against the real API, running locally.
 *
 *   pnpm test:e2e
 *
 * The admin's actions show up on the website (a suspended customer is signed
 * out, a link taken offline shows guests a 410 page), so the tests drive the
 * website too. Starts the three dev servers if they aren't already running:
 * the API from ../Wedding-card-backend (needs its database), the website
 * from ../Wedding-Card and this app. Uses the Chrome installed on this
 * machine. Test accounts are throwaway `@e2e.test` users, created in
 * global-setup and deleted in global-teardown (the backend's `pnpm e2e-users`).
 *
 * Locally, cookies are shared by every port of `localhost`, so one sign-in
 * covers both apps. In production they're separate hosts and sessions.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  // The API rate-limits sign-ins per IP (10 a minute), so keep runs serial.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  // Generous: dev servers compile each page on its first visit.
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://localhost:5173",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
    {
      name: "phone",
      use: {
        ...devices["Pixel 7"],
        channel: "chrome",
        viewport: { width: 360, height: 780 },
      },
      testMatch: /layout\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: "pnpm start:dev",
      cwd: "../Wedding-card-backend",
      url: "http://localhost:4000/v1/health",
      reuseExistingServer: true,
      timeout: 300_000,
    },
    {
      command: "pnpm dev",
      cwd: "../Wedding-Card",
      url: "http://localhost:3000",
      reuseExistingServer: true,
      timeout: 300_000,
    },
    {
      command: "pnpm dev",
      url: "http://localhost:5173",
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
