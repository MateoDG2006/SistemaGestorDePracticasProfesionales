// DEFECTO P-05 (RN-04 / roles): al formalizar, invitarSupervisor vincula
// cualquier cuenta existente con ese correo, sin comprobar rol ni estado
// (identidadApi.ts:43-46). aceptarInvitacion.ts:56 y :62 sí lo comprueban.
// Los tests marcados DEFECTO FALLAN mientras el defecto exista.
import { describe, it, expect, vi } from "vitest";

vi.mock("@/src/shared/db/prisma", () => ({ prisma: {} }));

import { invitarSupervisor } from "@/src/modules/identidad/infra/identidadApi";
import { Rol, EstadoInvitacion } from "@/src/shared/dominio/enums";

const CORREO = "persona@empresa.com";

// tx simulado: findUnique devuelve la cuenta indicada (o null).
function txCon(usuario: unknown) {
  return {
    usuario: { findUnique: vi.fn().mockResolvedValue(usuario) },
    invitacion: { create: vi.fn().mockResolvedValue({}) },
  } as any;
}

// La corrección puede rechazar (lanzar) o invitar en lugar de vincular;
// el test solo exige que NO se vincule la cuenta.
async function intentar(tx: any) {
  try {
    return await invitarSupervisor(tx, "practica-1", CORREO);
  } catch {
    return null;
  }
}

describe("P-05 · invitarSupervisor al formalizar (CU-03 A1)", () => {
  it("control: sin cuenta previa crea una invitación PENDIENTE de un solo uso", async () => {
    const tx = txCon(null);
    const r = await invitarSupervisor(tx, "practica-1", CORREO);
    expect(r.tipo).toBe("INVITADO");
    expect(tx.invitacion.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        practicaId: "practica-1",
        correoDestino: CORREO,
        estado: EstadoInvitacion.PENDIENTE,
      }),
    });
  });

  it("control: una cuenta SUPERVISOR activa se vincula", async () => {
    const tx = txCon({ id: "sup-1", correo: CORREO, rol: Rol.SUPERVISOR, activo: true });
    expect(await invitarSupervisor(tx, "practica-1", CORREO)).toEqual({
      tipo: "VINCULADO",
      supervisorId: "sup-1",
    });
  });

  it("DEFECTO P-05: no debe vincular una cuenta de ESTUDIANTE como supervisor [identidadApi.ts:44-45]", async () => {
    const tx = txCon({ id: "est-1", correo: CORREO, rol: Rol.ESTUDIANTE, activo: true });
    expect((await intentar(tx))?.tipo).not.toBe("VINCULADO");
  });

  it("DEFECTO P-05: no debe vincular una cuenta de ASESOR como supervisor", async () => {
    const tx = txCon({ id: "ase-1", correo: CORREO, rol: Rol.ASESOR, activo: true });
    expect((await intentar(tx))?.tipo).not.toBe("VINCULADO");
  });

  it("DEFECTO P-05: no debe vincular una cuenta de supervisor inactiva", async () => {
    const tx = txCon({ id: "sup-2", correo: CORREO, rol: Rol.SUPERVISOR, activo: false });
    expect((await intentar(tx))?.tipo).not.toBe("VINCULADO");
  });
});
