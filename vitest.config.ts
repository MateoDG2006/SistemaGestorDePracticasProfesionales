import { defineConfig } from "vitest/config";
import path from "node:path";

// Pruebas unitarias del dominio (sin base de datos ni red).
// Alias @/ -> raíz del proyecto, igual que en tsconfig.json.
export default defineConfig({
  resolve: {
    alias: [{ find: /^@\//, replacement: path.resolve(__dirname) + "/" }],
  },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
  },
});
