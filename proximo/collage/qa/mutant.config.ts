import path from "node:path";
import { defineConfig } from "vitest/config";

/** Changes to source files that only exist in the memory of this one test run. */
export interface Change { file: string; from: string; to: string }

const app = path.resolve(__dirname, "../..");
const changes = JSON.parse(process.env.COLLAGE_CHANGES ?? "[]") as Change[];

export default defineConfig({
  root: app,
  resolve: { alias: { "@": app } },
  plugins: [{
    name: "changed-in-memory",
    enforce: "pre",
    transform(code: string, id: string): string | null {
      const mine = changes.filter(({ file }) => id.split("?")[0] === path.join(app, file));
      if (mine.length === 0) return null;
      return mine.reduce((text, { file, from, to }) => { if (!text.includes(from)) throw new Error(`NO SUCH PLACE in ${file}: ${from}`); return text.replace(from, () => to); }, code);
    },
  }],
  /* Vitest keeps finished modules on disk and would hand a changed one to the next run. */
  test: { fsModuleCache: false, testTimeout: 30_000, include: ["tests/collage/**/*.test.ts"], exclude: ["node_modules"] },
});
