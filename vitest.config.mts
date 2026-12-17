import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  // Browser tests run with Playwright (pnpm e2e).
  test: { exclude: [...configDefaults.exclude, "e2e/**"] },
});
