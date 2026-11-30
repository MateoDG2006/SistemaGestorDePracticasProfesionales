// DEFECTOS P-02 y P-03: rutas que la aplicación usa o declara, pero no existen.
// Las comprobaciones HTTP del README devolvieron 404 (sección 5.6).
// Los tests marcados DEFECTO FALLAN hasta que se creen las rutas.
import { describe, it, expect } from "vitest";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const APP = path.join(RAIZ, "app");

// Lista las rutas de Next.js (App Router) de un tipo: "page" o "route".
// Los grupos "(x)" no suman segmento y las carpetas "_x" son privadas.
function rutas(tipo: "page" | "route"): string[] {
  const out: string[] = [];
  const recorrer = (dir: string, segs: string[]) => {
    for (const n of readdirSync(dir)) {
      const p = path.join(dir, n);
      if (statSync(p).isDirectory()) {
        if (n.startsWith("_")) continue;
        recorrer(p, /^\(.*\)$/.test(n) ? segs : [...segs, n]);
      } else if (n === `${tipo}.ts` || n === `${tipo}.tsx`) {
        out.push("/" + segs.join("/"));
      }
    }
  };
  recorrer(APP, []);
  return out;
}

describe("P-02 · aceptación de la invitación del supervisor (CU-03)", () => {
  it("control: existe POST /api/invitaciones/{token}/aceptacion", () => {
    expect(rutas("route")).toContain("/api/invitaciones/[token]/aceptacion");
  });

  it("DEFECTO P-02: debe existir la página /invitaciones/{token} que abre el enlace del correo", () => {
    const paginas = rutas("page").filter((r) => /^\/invitaciones\/\[[^\]]+\]$/.test(r));
    expect(paginas).not.toHaveLength(0);
  });

  it("DEFECTO P-02: debe existir GET /api/invitaciones/mias", () => {
    expect(rutas("route")).toContain("/api/invitaciones/mias");
  });
});

describe("P-03 · lectura de auditoría y notificaciones (RNF-04, RF-09)", () => {
  it("DEFECTO P-03: debe existir GET /api/auditoria", () => {
    expect(rutas("route")).toContain("/api/auditoria");
  });

  it("DEFECTO P-03: debe existir GET /api/notificaciones", () => {
    expect(rutas("route")).toContain("/api/notificaciones");
  });
});
