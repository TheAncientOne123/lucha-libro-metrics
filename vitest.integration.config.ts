import { defineConfig } from "vitest/config";
import path from "node:path";

process.env.DATABASE_URL = process.env.DATABASE_URL_TEST || "postgresql://lucha:lucha_dev@localhost:5432/lucha_libro_test?schema=public";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/server-only.ts") } },
  test: { environment: "node", include: ["tests/integration/**/*.test.ts"], fileParallelism: false, hookTimeout: 30_000, testTimeout: 30_000 },
});
