import { defineConfig, devices } from "@playwright/test";
import fs from "node:fs";

const chromium = ["/opt/pw-browsers/chromium-1194/chrome-linux/chrome", "/opt/pw-browsers/chromium/chrome-linux/chrome", "/opt/pw-browsers/chromium"].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
const port = 3101;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./e2e/artifacts",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  retries: 1, // absorbs rare load-induced timing flakes in a busy sandbox; a passed-on-retry test is reported as flaky
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${port}`, launchOptions: { executablePath: chromium, args: ["--no-sandbox"] } },
  webServer: {
    command: process.env["E2E_PROD"] ? `npx next start -p ${port}` : `npx next dev -p ${port}`,
    port,
    reuseExistingServer: true,
    env: { PROXIMO_EPOCH: "2026-10-12", PROXIMO_FAKE_TODAY: "2026-10-14", PROXIMO_SECRET: "e2e-secret-0123456789", PROXIMO_RATE_LIMIT_SCALE: "50" },
    timeout: 120_000,
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions: { executablePath: chromium, args: ["--no-sandbox"] } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
});
