import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3000);
const mockPort = 3999;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 5,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure", actionTimeout: 10_000 },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], permissions: ["clipboard-read", "clipboard-write"] } }],
  // Tests run against the production build: `npm run build` first.
  // An already running server is never reused, because it could hold real, billable API keys.
  webServer: [
    { command: "node tests/e2e/mock-providers.mjs", url: `http://127.0.0.1:${mockPort}/health`, reuseExistingServer: false },
    {
      command: `npx next start -p ${port}`, url: `http://localhost:${port}/login`, reuseExistingServer: false,
      env: {
        GEMINI_API_KEY: "test-gemini-key", GEMINI_BASE_URL: `http://127.0.0.1:${mockPort}/gemini`, GEMINI_IMAGE_MODEL: "mock-gemini",
        OPENAI_API_KEY: "test-openai-key", OPENAI_BASE_URL: `http://127.0.0.1:${mockPort}/openai`, OPENAI_IMAGE_MODEL: "mock-openai",
        GENERATION_DAILY_LIMIT: "6",
      },
    },
  ],
});
