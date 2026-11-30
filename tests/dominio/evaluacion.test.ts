import { describe, it, expect } from "vitest";
import { validarEvaluacion, type DatosEvaluacion } from "@/src/modules/solicitudes/dominio/evaluacion";
import { ErrorValidacion } from "@/src/shared/errores/errores";
import { pd, captura, camposDe } from "../_util";

const aprobarOk = (): DatosEvaluacion => ({
  decision: "APROBAR",
  asignaturasAprobadas: true,
  indiceMinimo: true,
  documentacionCompleta: true,
  jefeDepartamento: "Dr. Luis Gómez",
  fechaAprobacionJefe: pd("2026-11-20"),
  documentoComisionId: "doc-1",
  observaciones: null,
});

// CU-02: validarEvaluacion según la decisión.
describe("validarEvaluacion (CU-02)", () => {
  it("aprobación completa no lanza [CP-05]", () => {
    expect(() => validarEvaluacion(aprobarOk())).not.toThrow();
  });

  it("aprobar sin verificar requisitos -> 422 con cada campo [RN-01/CP-06/EV-19]", () => {
    const d: DatosEvaluacion = {
      decision: "APROBAR", asignaturasAprobadas: false, indiceMinimo: false,
      documentacionCompleta: false, jefeDepartamento: null, fechaAprobacionJefe: null,
      documentoComisionId: null, observaciones: null,
    };
    const err = captura(() => validarEvaluacion(d));
    expect(err).toBeInstanceOf(ErrorValidacion);
    expect(camposDe(err)).toEqual(
      expect.arrayContaining([
        "asignaturasAprobadas", "indiceMinimo", "documentacionCompleta",
        "documentoComision", "jefeDepartamento", "fechaAprobacionJefe",
      ]),
    );
  });

  it("aprobar sin recomendación de la Comisión -> documentoComision [Art. 5]", () => {
    const d = aprobarOk(); d.documentoComisionId = null;
    expect(camposDe(captura(() => validarEvaluacion(d)))).toContain("documentoComision");
  });

  it("devolver sin observaciones -> campo observaciones [CP-07/EV-20]", () => {
    const d: DatosEvaluacion = { ...aprobarOk(), decision: "DEVOLVER", observaciones: "" };
    expect(camposDe(captura(() => validarEvaluacion(d)))).toContain("observaciones");
  });

  it("rechazar sin motivo -> campo observaciones", () => {
    const d: DatosEvaluacion = { ...aprobarOk(), decision: "RECHAZAR", observaciones: "   " };
    expect(camposDe(captura(() => validarEvaluacion(d)))).toContain("observaciones");
  });

  it("devolver con observaciones no lanza [EV-21]", () => {
    const d: DatosEvaluacion = { ...aprobarOk(), decision: "DEVOLVER", observaciones: "Corrija las fechas." };
    expect(() => validarEvaluacion(d)).not.toThrow();
  });

  it("decisión inválida -> campo decision", () => {
    const d: DatosEvaluacion = { ...aprobarOk(), decision: "OTRA" };
    expect(camposDe(captura(() => validarEvaluacion(d)))).toContain("decision");
  });
});
