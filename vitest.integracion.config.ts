import { defineConfig } from "vitest/config";
import path from "node:path";

// Pruebas de integración: usan la base PostgreSQL real definida en .env.
// Ejecutar con: npm run test:integracion
export default defineConfig({
  resolve: {
    alias: [{ find: /^@\//, replacement: path.resolve(__dirname) + "/" }],
  },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/integracion/**/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
  },
});
