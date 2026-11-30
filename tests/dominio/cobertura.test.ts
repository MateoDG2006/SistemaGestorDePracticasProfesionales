import { describe, it, expect } from "vitest";
import { validarEnviable, type DatosEnviable } from "@/src/modules/solicitudes/dominio/solicitud";
import { validarEvaluacion, type DatosEvaluacion } from "@/src/modules/solicitudes/dominio/evaluacion";
import {
  RUTA_INICIO, textoDuracionMinima, textoVencimientoInvitacion,
  textoLimitePdf, textoPeriodos,
} from "@/src/shared/dominio/reglas";
import { validarPdf } from "@/src/shared/pdf/validadorPdf";
import { ErrorTipoArchivo } from "@/src/shared/errores/errores";
import { serializarSesion, verificarSesion } from "@/src/shared/auth/token";
import { pd, captura, camposDe } from "../_util";

const baseEnviable = (): DatosEnviable => ({
  empresaId: "emp-1", supervisorNombre: "S", supervisorCargo: "C",
  supervisorCorreo: "sup@x.com", supervisorTelefono: "1", objetivo: "o",
  actividades: "a", fechaInicio: pd("2027-01-04"), fechaFin: pd("2027-07-10"),
  consentimientoDatos: true, tieneNotaAceptacion: true, asesorCorreo: "ase@x.com",
});

// CU-01 envío: cada campo obligatorio, quitado individualmente, se reporta.
describe("validarEnviable: campo obligatorio por campo [CP-02/EV-07]", () => {
  const casos: Array<[keyof DatosEnviable, string]> = [
    ["empresaId", "empresaNombre"],
    ["supervisorNombre", "supervisorNombre"],
    ["supervisorCargo", "supervisorCargo"],
    ["supervisorCorreo", "supervisorCorreo"],
    ["supervisorTelefono", "supervisorTelefono"],
    ["objetivo", "objetivo"],
    ["actividades", "actividades"],
    ["fechaInicio", "fechaInicio"],
    ["fechaFin", "fechaFin"],
  ];
  it.each(casos)("falta %s -> campo %s", (campo, esperado) => {
    const d = baseEnviable();
    (d as any)[campo] = null;
    expect(camposDe(captura(() => validarEnviable(d)))).toContain(esperado);
  });
});

// CU-02 aprobación: cada verificación del Art. 41, desmarcada individualmente.
describe("validarEvaluacion: verificación por verificación [RN-01/CP-06/EV-19]", () => {
  const base = (): DatosEvaluacion => ({
    decision: "APROBAR", asignaturasAprobadas: true, indiceMinimo: true,
    documentacionCompleta: true, jefeDepartamento: "J", fechaAprobacionJefe: pd("2026-11-20"),
    documentoComisionId: "d", observaciones: null,
  });
  const flags: Array<keyof DatosEvaluacion> = ["asignaturasAprobadas", "indiceMinimo", "documentacionCompleta"];
  it.each(flags)("sin %s -> ese campo", (flag) => {
    const d = base();
    (d as any)[flag] = false;
    expect(camposDe(captura(() => validarEvaluacion(d)))).toContain(flag as string);
  });
});

// Rutas de inicio por rol (RNF-01: cada rol aterriza en su panel).
describe("RUTA_INICIO por rol", () => {
  it("cada rol tiene su ruta", () => {
    expect(RUTA_INICIO.ESTUDIANTE).toBe("/estudiante");
    expect(RUTA_INICIO.VICEDECANATO).toBe("/vicedecanato");
    expect(RUTA_INICIO.SUPERVISOR).toBe("/supervisor");
    expect(RUTA_INICIO.ASESOR).toBe("/asesor");
  });
});

// Textos de regla mostrados en la interfaz.
describe("textos de regla", () => {
  it("duración mínima menciona 6 meses y RN-03", () => {
    expect(textoDuracionMinima()).toContain("6 meses");
    expect(textoDuracionMinima()).toContain("RN-03");
  });
  it("vencimiento de invitación = 72 h [RNF-02]", () => {
    expect(textoVencimientoInvitacion()).toBe("72 h");
  });
  it("límite de PDF = 10 MB [RNF-09]", () => {
    expect(textoLimitePdf()).toBe("10 MB");
  });
  it("cantidad de períodos = 6 períodos [RN-03]", () => {
    expect(textoPeriodos()).toBe("6 períodos");
  });
});

// Bordes adicionales.
describe("bordes", () => {
  it("un archivo vacío no es PDF válido -> 415 [RNF-09]", () => {
    expect(captura(() => validarPdf(Buffer.alloc(0), "application/pdf"))).toBeInstanceOf(ErrorTipoArchivo);
  });
  it("una sesión en el límite de inactividad sigue siendo válida", () => {
    const token = serializarSesion({ uid: "u", iat: Date.now() - 29 * 60 * 1000 });
    expect(verificarSesion(token)?.uid).toBe("u");
  });
});
