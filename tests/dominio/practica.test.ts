import { describe, it, expect } from "vitest";
import { validarFormalizacion } from "@/src/modules/practicas/dominio/practica";
import { ErrorValidacion } from "@/src/shared/errores/errores";
import { pd, captura, camposDe } from "../_util";

const ok = () => ({
  asesorCorreo: "asesor1@utp.ac.pa",
  supervisorCorreo: "rsanchez@istmo.com",
  fechaInicio: pd("2027-01-04"),
  fechaFin: pd("2027-07-10"),
  tieneConvenio: true,
});

// CU-03: validarFormalizacion.
describe("validarFormalizacion (CU-03)", () => {
  it("formalización válida no lanza [CP-09/EV-26]", () => {
    expect(() => validarFormalizacion(ok())).not.toThrow();
  });

  it("asesor igual al supervisor (sin distinguir mayúsculas) -> asesorId [RN-04/CP-10/EV-25]", () => {
    const d = { ...ok(), asesorCorreo: "ASESOR1@utp.ac.pa", supervisorCorreo: "asesor1@utp.ac.pa" };
    const err = captura(() => validarFormalizacion(d));
    expect(err).toBeInstanceOf(ErrorValidacion);
    expect(camposDe(err)).toContain("asesorId");
  });

  it("duración menor a 6 meses -> fechaFin [RN-03/EV-25]", () => {
    const d = { ...ok(), fechaFin: pd("2027-04-04") };
    expect(camposDe(captura(() => validarFormalizacion(d)))).toContain("fechaFin");
  });

  it("sin convenio -> campo convenio [EV-24]", () => {
    const d = { ...ok(), tieneConvenio: false };
    expect(camposDe(captura(() => validarFormalizacion(d)))).toContain("convenio");
  });
});
