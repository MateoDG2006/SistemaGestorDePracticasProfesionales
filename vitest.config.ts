import { defineConfig, configDefaults } from "vitest/config";
import path from "node:path";

// Pruebas unitarias (dominio y defectos conocidos), sin base de datos ni red.
// Alias @/ -> raíz del proyecto, igual que en tsconfig.json.
export default defineConfig({
  resolve: {
    alias: [{ find: /^@\//, replacement: path.resolve(__dirname) + "/" }],
  },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Las pruebas de integración usan la base real: ver vitest.integracion.config.ts
    exclude: [...configDefaults.exclude, "tests/integracion/**"],
    setupFiles: ["./tests/setup.ts"],
  },
});
