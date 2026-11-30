// DEFECTO P-06 (RNF-04): actualizarBorrador (PUT /api/solicitudes/{id})
// modifica la solicitud pero no llama a registrarAuditoria
// (guardarSolicitud.ts:141-148). crearBorrador sí audita (:109).
// El test marcado DEFECTO FALLA mientras el defecto exista.
import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => ({
  tx: {
    solicitud: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
    empresa: { findFirst: vi.fn(), create: vi.fn() },
  } as any,
  registrarAuditoria: vi.fn(),
}));

vi.mock("@/src/shared/db/prisma", () => ({
  prisma: { $transaction: (fn: (tx: unknown) => unknown) => fn(h.tx) },
}));
vi.mock("@/src/modules/auditoria/auditoriaApi", () => ({
  registrarAuditoria: h.registrarAuditoria,
}));

import { actualizarBorrador, crearBorrador } from "@/src/modules/solicitudes/aplicacion/guardarSolicitud";
import { EstadoSolicitud } from "@/src/shared/dominio/enums";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("P-06 · auditoría de la edición de borradores (RNF-04)", () => {
  it("control: crear un borrador registra auditoría [guardarSolicitud.ts:109]", async () => {
    h.tx.solicitud.findFirst.mockResolvedValue(null);
    h.tx.solicitud.create.mockResolvedValue({ id: "sol-2", estado: EstadoSolicitud.BORRADOR, version: 0 });

    await crearBorrador("est-1", { objetivo: "Objetivo inicial" });

    expect(h.registrarAuditoria).toHaveBeenCalledWith(
      h.tx,
      expect.objectContaining({ usuarioId: "est-1", accion: "SOLICITUD_BORRADOR_CREADA", entidadId: "sol-2" }),
    );
  });

  it("DEFECTO P-06: editar un borrador debe registrar auditoría [guardarSolicitud.ts:141-148]", async () => {
    h.tx.solicitud.findUnique
      .mockResolvedValueOnce({ id: "sol-1", estudianteId: "est-1", estado: EstadoSolicitud.BORRADOR, version: 0 })
      .mockResolvedValueOnce({ id: "sol-1", estudianteId: "est-1", estado: EstadoSolicitud.BORRADOR, version: 1 });
    h.tx.solicitud.updateMany.mockResolvedValue({ count: 1 });

    await actualizarBorrador("sol-1", "est-1", 0, { objetivo: "Objetivo corregido" });

    // La edición sí ocurre...
    expect(h.tx.solicitud.updateMany).toHaveBeenCalled();
    // ...pero debe quedar en el registro de auditoría, en la misma transacción.
    expect(h.registrarAuditoria).toHaveBeenCalledWith(
      h.tx,
      expect.objectContaining({ usuarioId: "est-1", entidad: "solicitud", entidadId: "sol-1" }),
    );
  });
});
