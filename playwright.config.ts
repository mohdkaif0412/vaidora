import { defineConfig, devices } from "@playwright/test";

process.loadEnvFile(".env.local");
const baseURL = process.env.NEXT_PUBLIC_SITE_URL;

export default defineConfig({
  testDir: "tests",
  globalSetup: "./tests/setup.ts",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: { baseURL, actionTimeout: 8_000, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: "npm run start", url: baseURL, reuseExistingServer: true },
});
