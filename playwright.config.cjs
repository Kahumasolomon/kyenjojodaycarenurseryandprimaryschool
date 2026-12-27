const { defineConfig } = require("@playwright/test");

if (!process.env.E2E_BASE_URL) {
  throw new Error("E2E_BASE_URL must identify the isolated Vercel preview deployment.");
}

const extraHTTPHeaders = {};
if (process.env.E2E_VERCEL_BYPASS_TOKEN) {
  extraHTTPHeaders["x-vercel-protection-bypass"] = process.env.E2E_VERCEL_BYPASS_TOKEN;
}

module.exports = defineConfig({
  testDir: "./tests/e2e",
  testMatch: "messaging-roles.spec.cjs",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["line"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL,
    extraHTTPHeaders,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  outputDir: "test-results",
});
