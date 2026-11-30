// DEFECTO P-07 (RNF-01): proxy.ts no protege /asesor desde el servidor.
// Este test FALLA mientras el defecto exista y pasa al corregirlo.
import { describe, it, expect } from "vitest";
import { config } from "@/proxy";

describe("P-07 · proxy.ts protege los paneles autenticados", () => {
  it("control: protege estudiante, vicedecanato, supervisor y auditoría", () => {
    expect(config.matcher).toEqual(
      expect.arrayContaining([
        "/estudiante", "/estudiante/:path*",
        "/vicedecanato", "/vicedecanato/:path*",
        "/supervisor", "/supervisor/:path*",
        "/auditoria", "/auditoria/:path*",
      ]),
    );
  });

  it("DEFECTO P-07: también debe proteger /asesor [proxy.ts:20-29]", () => {
    expect(config.matcher).toEqual(expect.arrayContaining(["/asesor", "/asesor/:path*"]));
  });
});
