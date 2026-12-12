import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  workers: 1,
  globalSetup: "./tests/server.ts",
  use: {
    baseURL: "http://127.0.0.1:4328",
    channel: process.env.BROWSER_CHANNEL || "chrome",
  },
});
