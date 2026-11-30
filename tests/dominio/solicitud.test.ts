import { describe, it, expect } from "vitest";
import { validarEnviable, type DatosEnviable } from "@/src/modules/solicitudes/dominio/solicitud";
import { ErrorValidacion } from "@/src/shared/errores/errores";
import { pd, captura, camposDe } from "../_util";

// Base válida; cada prueba invalida un aspecto.
const base = (): DatosEnviable => ({
  empresaId: "emp-1",
  supervisorNombre: "Roberto Sánchez",
  supervisorCargo: "Gerente de TI",
  supervisorCorreo: "rsanchez@istmo.com",
  supervisorTelefono: "6000-0000",
  objetivo: "Apoyar el desarrollo de software.",
  actividades: "Programación y pruebas.",
  fechaInicio: pd("2027-01-04"),
  fechaFin: pd("2027-07-10"),
  consentimientoDatos: true,
  tieneNotaAceptacion: true,
  asesorCorreo: "asesor@utp.ac.pa",
});

// CU-01 envío: validarEnviable reúne todos los errores de campo.
describe("validarEnviable (CU-01)", () => {
  it("solicitud válida no lanza [CP-01/EV-14]", () => {
    expect(() => validarEnviable(base())).not.toThrow();
  });

  it("borrador vacío lanza 422 con todos los campos [CP-02/EV-07]", () => {
    const vacio: DatosEnviable = {
      empresaId: null, supervisorNombre: null, supervisorCargo: null,
      supervisorCorreo: null, supervisorTelefono: null, objetivo: null,
      actividades: null, fechaInicio: null, fechaFin: null,
      consentimientoDatos: false, tieneNotaAceptacion: false, asesorCorreo: null,
    };
    const err = captura(() => validarEnviable(vacio));
    expect(err).toBeInstanceOf(ErrorValidacion);
    expect(err.httpStatus).toBe(422);
    expect(camposDe(err)).toEqual(
      expect.arrayContaining([
        "empresaNombre", "supervisorNombre", "supervisorCargo", "supervisorCorreo",
        "supervisorTelefono", "objetivo", "actividades", "fechaInicio", "fechaFin",
        "consentimientoDatos", "notaAceptacion",
      ]),
    );
  });

  it("sin nota de aceptación en PDF -> campo notaAceptacion [RNF-09]", () => {
    const d = base(); d.tieneNotaAceptacion = false;
    expect(camposDe(captura(() => validarEnviable(d)))).toContain("notaAceptacion");
  });

  it("sin consentimiento -> campo consentimientoDatos [RNF-03]", () => {
    const d = base(); d.consentimientoDatos = false;
    expect(camposDe(captura(() => validarEnviable(d)))).toContain("consentimientoDatos");
  });

  it("duración menor a 6 meses -> campo fechaFin [RN-03/CP-03/EV-12]", () => {
    const d = base(); d.fechaFin = pd("2027-04-04");
    expect(camposDe(captura(() => validarEnviable(d)))).toContain("fechaFin");
  });

  it("supervisor igual al asesor sugerido (sin distinguir mayúsculas) -> supervisorCorreo [RN-04/EV-13]", () => {
    const d = base();
    d.supervisorCorreo = "ASESOR@utp.ac.pa";
    d.asesorCorreo = "asesor@utp.ac.pa";
    expect(camposDe(captura(() => validarEnviable(d)))).toContain("supervisorCorreo");
  });
});
