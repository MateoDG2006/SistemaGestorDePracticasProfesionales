// DEFECTO P-04 (RN-02): con peticiones simultáneas un estudiante puede quedar
// con más de una solicitud en trámite. crearBorrador consulta (findFirst,
// guardarSolicitud.ts:76) y luego inserta (create, :102); la migración no
// tiene un índice único parcial que lo impida, así que el catch de P2002
// (:118) nunca se activa.
//
// Prueba de INTEGRACIÓN: usa la base PostgreSQL real del .env.
// Ejecutar con: npm run test:integracion  (requiere npm run db:up).
// El test marcado DEFECTO FALLA mientras el defecto exista.
import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "@/src/shared/db/prisma";
import { crearBorrador } from "@/src/modules/solicitudes/aplicacion/guardarSolicitud";
import { EstadoSolicitud, Rol } from "@/src/shared/dominio/enums";

const ACTIVOS = [
  EstadoSolicitud.BORRADOR,
  EstadoSolicitud.DEVUELTA,
  EstadoSolicitud.ENVIADA,
  EstadoSolicitud.APROBADA,
];
const creados: string[] = [];

// Cada prueba usa un estudiante temporal propio; se elimina al final.
async function estudianteTemporal(): Promise<string> {
  const u = await prisma.usuario.create({
    data: {
      correo: `rn02-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@prueba.local`,
      nombre: "Estudiante de prueba RN-02",
      rol: Rol.ESTUDIANTE,
    },
  });
  creados.push(u.id);
  return u.id;
}

afterAll(async () => {
  await prisma.registroAuditoria.deleteMany({ where: { usuarioId: { in: creados } } });
  await prisma.solicitud.deleteMany({ where: { estudianteId: { in: creados } } });
  await prisma.usuario.deleteMany({ where: { id: { in: creados } } });
  await prisma.$disconnect();
});

describe("P-04 · RN-02 bajo concurrencia (integración)", () => {
  it("control: dos creaciones seguidas -> la segunda recibe 409 [EV-08]", async () => {
    const est = await estudianteTemporal();
    await crearBorrador(est, {});
    await expect(crearBorrador(est, {})).rejects.toMatchObject({ codigo: "CONFLICTO", httpStatus: 409 });
  });

  it("DEFECTO P-04: cinco creaciones simultáneas dejan una sola solicitud activa", async () => {
    const est = await estudianteTemporal();

    const resultados = await Promise.allSettled(
      Array.from({ length: 5 }, () => crearBorrador(est, {})),
    );

    const activas = await prisma.solicitud.count({
      where: { estudianteId: est, estado: { in: ACTIVOS } },
    });
    expect(activas).toBe(1);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const r of resultados) {
      if (r.status === "rejected") {
        expect(r.reason).toMatchObject({ codigo: "CONFLICTO", httpStatus: 409 });
      }
    }
  });
});
