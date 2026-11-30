import { describe, it, expect } from "vitest";
import { validarPdf } from "@/src/shared/pdf/validadorPdf";
import { ErrorArchivoGrande, ErrorTipoArchivo } from "@/src/shared/errores/errores";
import { captura } from "../_util";
import { MAX_PDF_BYTES } from "@/src/shared/dominio/reglas";

// RNF-09: solo PDF (firma %PDF-) de hasta 10 MB.
describe("validarPdf (RNF-09)", () => {
  it("PDF válido no lanza [EV-11]", () => {
    expect(() => validarPdf(Buffer.from("%PDF-1.4 contenido"), "application/pdf")).not.toThrow();
  });

  it("archivo sin la firma %PDF- -> 415 TIPO_NO_PERMITIDO [EV-10/CP-11]", () => {
    const err = captura(() => validarPdf(Buffer.from("NO-ES-PDF"), "application/pdf"));
    expect(err).toBeInstanceOf(ErrorTipoArchivo);
    expect(err.httpStatus).toBe(415);
  });

  it("archivo mayor a 10 MB -> 413 ARCHIVO_GRANDE [EV-10]", () => {
    const grande = Buffer.alloc(MAX_PDF_BYTES + 1, 0x25); // relleno '%'
    const err = captura(() => validarPdf(grande, "application/pdf"));
    expect(err).toBeInstanceOf(ErrorArchivoGrande);
    expect(err.httpStatus).toBe(413);
  });

  it("MIME declarado distinto de application/pdf -> 415", () => {
    const err = captura(() => validarPdf(Buffer.from("%PDF-1.4"), "image/png"));
    expect(err).toBeInstanceOf(ErrorTipoArchivo);
  });
});
