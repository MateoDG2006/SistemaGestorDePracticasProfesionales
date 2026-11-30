// Utilidades compartidas por las pruebas unitarias del dominio.

// Construye una fecha para los validadores. El dominio solo usa .toString()
// sobre la fecha, así que funciona con Temporal nativo (Node 26+) o con un
// stub equivalente en entornos sin Temporal.
export const pd = (iso: string): any =>
  typeof (globalThis as any).Temporal !== "undefined"
    ? (globalThis as any).Temporal.PlainDate.from(iso)
    : { toString: () => iso };

// Ejecuta fn y devuelve el error lanzado (o null si no lanzó).
export function captura(fn: () => unknown): any {
  try {
    fn();
    return null;
  } catch (e) {
    return e;
  }
}

// Lista de nombres de campo de un AppError de validación.
export const camposDe = (err: any): string[] =>
  (err?.campos ?? []).map((c: any) => c.campo);
