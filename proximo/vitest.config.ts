import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: { testTimeout: 30000, include: ["**/*.test.ts", "**/*.test.tsx"], exclude: ["node_modules", "e2e/**", ".next/**"] },
});
