import { describe, it, expect } from "vitest";
import {
  cumpleDuracionMinima,
  sumarMeses,
  sumarDias,
  generarPeriodos,
  estadoInicialPractica,
  solicitudEditable,
  puedeEvaluar,
  solicitudActiva,
  impideCrearSolicitud,
  pasoDeSolicitud,
  efectoDecision,
  excedePdf,
  mimePdfInvalido,
  venceInvitacion,
  enlaceInvitacion,
  TipoEvento,
  MAX_PDF_BYTES,
  CANTIDAD_PERIODOS,
} from "@/src/shared/dominio/reglas";
import { EstadoSolicitud, EstadoPractica } from "@/src/shared/dominio/enums";

// RN-03: duración mínima de 6 meses (Art. 39).
describe("cumpleDuracionMinima (RN-03)", () => {
  it("acepta exactamente 6 meses [EV-14/EV-26]", () => {
    expect(cumpleDuracionMinima("2027-01-04", "2027-07-04")).toBe(true);
  });
  it("rechaza menos de 6 meses [EV-12/CP-03]", () => {
    expect(cumpleDuracionMinima("2027-01-04", "2027-04-04")).toBe(false);
  });
  it("rechaza un día por debajo del mínimo", () => {
    expect(cumpleDuracionMinima("2027-01-04", "2027-07-03")).toBe(false);
  });
  it("rechaza cuando falta alguna fecha", () => {
    expect(cumpleDuracionMinima("", "2027-07-04")).toBe(false);
    expect(cumpleDuracionMinima("2027-01-04", "")).toBe(false);
  });
});

describe("sumarMeses / sumarDias", () => {
  it("suma 6 meses", () => {
    expect(sumarMeses("2027-01-04", 6)).toBe("2027-07-04");
  });
  it("ajusta el día al último del mes (31 ene + 1 mes = 28 feb)", () => {
    expect(sumarMeses("2027-01-31", 1)).toBe("2027-02-28");
  });
  it("suma días cruzando el mes", () => {
    expect(sumarDias("2027-02-03", 15)).toBe("2027-02-18");
  });
});

// RN-03 / RN-05: 6 períodos mensuales; el informe vence 15 días tras el cierre.
describe("generarPeriodos (RN-03, RN-05) [EV-26/CP-09]", () => {
  const p = generarPeriodos("2027-01-04", "2027-07-04");
  it("genera exactamente 6 períodos", () => {
    expect(p).toHaveLength(CANTIDAD_PERIODOS);
    expect(p).toHaveLength(6);
  });
  it("el primer período inicia en la fecha de inicio", () => {
    expect(p[0]).toMatchObject({ numero: 1, fechaInicio: "2027-01-04", fechaCierre: "2027-02-03" });
  });
  it("el sexto período cierra en la fecha de fin", () => {
    expect(p[5].numero).toBe(6);
    expect(p[5].fechaCierre).toBe("2027-07-04");
  });
  it("el vencimiento del informe es el cierre + 15 días", () => {
    expect(p[0].venceInforme).toBe("2027-02-18");
    expect(p[5].venceInforme).toBe("2027-07-19");
  });
});

describe("estadoInicialPractica [CP-09 / EV-26·EV-32]", () => {
  it("fecha futura -> POR_INICIAR", () => {
    expect(estadoInicialPractica("2030-01-01", "2026-11-30")).toBe(EstadoPractica.POR_INICIAR);
  });
  it("fecha ya alcanzada -> EN_CURSO", () => {
    expect(estadoInicialPractica("2026-11-30", "2026-11-30")).toBe(EstadoPractica.EN_CURSO);
    expect(estadoInicialPractica("2026-01-01", "2026-11-30")).toBe(EstadoPractica.EN_CURSO);
  });
});

// Máquina de estados (D12): qué transición permite cada estado.
describe("máquina de estados de la solicitud (D12)", () => {
  it("solicitudEditable: BORRADOR y DEVUELTA son editables [CP-16/EV-16]", () => {
    expect(solicitudEditable(EstadoSolicitud.BORRADOR)).toBe(true);
    expect(solicitudEditable(EstadoSolicitud.DEVUELTA)).toBe(true);
  });
  it("solicitudEditable: ENVIADA/APROBADA/RECHAZADA no son editables [EV-15]", () => {
    expect(solicitudEditable(EstadoSolicitud.ENVIADA)).toBe(false);
    expect(solicitudEditable(EstadoSolicitud.APROBADA)).toBe(false);
    expect(solicitudEditable(EstadoSolicitud.RECHAZADA)).toBe(false);
  });
  it("puedeEvaluar: solo ENVIADA [EV-18]", () => {
    expect(puedeEvaluar(EstadoSolicitud.ENVIADA)).toBe(true);
    expect(puedeEvaluar(EstadoSolicitud.BORRADOR)).toBe(false);
    expect(puedeEvaluar(EstadoSolicitud.APROBADA)).toBe(false);
  });
  it("impideCrearSolicitud: ENVIADA y APROBADA bloquean (RN-02) [EV-08/CP-04]", () => {
    expect(impideCrearSolicitud(EstadoSolicitud.ENVIADA)).toBe(true);
    expect(impideCrearSolicitud(EstadoSolicitud.APROBADA)).toBe(true);
    expect(impideCrearSolicitud(EstadoSolicitud.BORRADOR)).toBe(false);
  });
  it("solicitudActiva: todo menos RECHAZADA [EV-17]", () => {
    expect(solicitudActiva(EstadoSolicitud.RECHAZADA)).toBe(false);
    expect(solicitudActiva(EstadoSolicitud.ENVIADA)).toBe(true);
  });
  it("pasoDeSolicitud: posición en el asistente", () => {
    expect(pasoDeSolicitud(EstadoSolicitud.BORRADOR)).toBe(0);
    expect(pasoDeSolicitud(EstadoSolicitud.ENVIADA)).toBe(1);
    expect(pasoDeSolicitud(EstadoSolicitud.DEVUELTA)).toBe(1);
    expect(pasoDeSolicitud(EstadoSolicitud.APROBADA)).toBe(2);
  });
});

// CU-02: cada decisión mapea a un estado destino y a un evento.
describe("efectoDecision (CU-02) [EV-19·EV-21]", () => {
  it("APROBAR -> APROBADA + evento SolicitudAprobada", () => {
    expect(efectoDecision("APROBAR")).toEqual({
      estado: EstadoSolicitud.APROBADA,
      evento: TipoEvento.SolicitudAprobada,
    });
  });
  it("DEVOLVER -> DEVUELTA", () => {
    expect(efectoDecision("DEVOLVER")?.estado).toBe(EstadoSolicitud.DEVUELTA);
  });
  it("RECHAZAR -> RECHAZADA", () => {
    expect(efectoDecision("RECHAZAR")?.estado).toBe(EstadoSolicitud.RECHAZADA);
  });
  it("decisión inválida -> null", () => {
    expect(efectoDecision("XX")).toBeNull();
  });
});

// RNF-09: PDF de hasta 10 MB.
describe("límites de archivo (RNF-09)", () => {
  it("excedePdf: 10 MB exacto no excede; +1 byte sí [EV-10]", () => {
    expect(excedePdf(MAX_PDF_BYTES)).toBe(false);
    expect(excedePdf(MAX_PDF_BYTES + 1)).toBe(true);
  });
  it("mimePdfInvalido: solo application/pdf es válido", () => {
    expect(mimePdfInvalido("application/pdf")).toBe(false);
    expect(mimePdfInvalido("image/png")).toBe(true);
    expect(mimePdfInvalido(null)).toBe(false);
  });
});

// RNF-02: invitación de un solo uso con vencimiento de 72 h.
describe("invitación del supervisor (RNF-02)", () => {
  it("venceInvitacion: suma 72 h por defecto [EV-28/EV-33]", () => {
    const desde = new Date("2026-11-30T00:00:00.000Z");
    const vence = venceInvitacion(desde);
    expect(vence.getTime() - desde.getTime()).toBe(72 * 3600 * 1000);
  });
  it("enlaceInvitacion: arma la URL sin duplicar la barra", () => {
    expect(enlaceInvitacion("http://localhost:3000/", "abc")).toBe(
      "http://localhost:3000/invitaciones/abc",
    );
  });
});
