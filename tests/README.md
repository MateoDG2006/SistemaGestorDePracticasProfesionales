# Pruebas unitarias (Vitest)

Pruebas unitarias del **dominio** del SGPP: validan reglas de negocio y
validaciones puras, sin base de datos ni red. Cubren los casos del catálogo
de la Fase 4 (CP-01…CP-12) y las comprobaciones HTTP (EV-…) que dependen de
lógica de dominio.

## Ejecutar

Requiere Node.js 26+ (el proyecto usa `Temporal` nativo; ver README 3.1).

```bash
npm install              # instala vitest (devDependency)
npm test                 # todo menos integración (los tests de defectos salen en rojo)
npm run test:dominio     # solo reglas de dominio (deben pasar todos)
npm run test:defectos    # solo defectos conocidos (rojos hasta corregirlos)
npm run test:integracion # P-04 contra PostgreSQL (requiere npm run db:up y .env)
npm run test:watch       # modo interactivo
```

## Archivos y cobertura

| Archivo | Qué cubre | Casos del catálogo |
|---------|-----------|--------------------|
| `tests/dominio/reglas.test.ts` | Duración mínima, períodos mensuales, máquina de estados, efecto de decisión, límites de archivo, vencimiento de invitación | RN-02, RN-03, RN-05, RNF-02, RNF-09; CP-03, CP-04, CP-09 |
| `tests/dominio/solicitud.test.ts` | `validarEnviable`: campos obligatorios, consentimiento, duración, supervisor ≠ asesor | CP-01, CP-02, CP-03; EV-07, EV-12, EV-13, EV-14; RNF-03, RN-04 |
| `tests/dominio/evaluacion.test.ts` | `validarEvaluacion`: requisitos de aprobación, devolución/rechazo con motivo | CP-05, CP-06, CP-07; EV-19, EV-20, EV-21; RN-01 |
| `tests/dominio/practica.test.ts` | `validarFormalizacion`: asesor ≠ supervisor, duración, convenio | CP-09, CP-10; EV-24, EV-25, EV-26; RN-03, RN-04 |
| `tests/dominio/pdf.test.ts` | `validarPdf`: firma `%PDF-`, tamaño ≤ 10 MB, MIME | CP-11; EV-10, EV-11; RNF-09 |
| `tests/shared/sesion.test.ts` | Firma y expiración de la cookie de sesión | EV-01, EV-02, EV-05; RNF-02 |
| `tests/dominio/cobertura.test.ts` | Campo por campo (obligatorios, verificaciones), rutas por rol, textos de regla, bordes | CP-02, CP-06; RNF-01, RNF-02, RNF-09 |

## Alcance

Estas son pruebas **unitarias**: aíslan funciones del dominio. Las
comprobaciones del catálogo que dependen de estado persistido o de HTTP
—autorización 401/403 (EV-02…EV-05), conflictos de versión y de estado
409 (EV-08, EV-09, EV-15, EV-22, EV-23, CP-04, CP-08), carga de archivos
(EV-10, EV-11), outbox y worker (EV-31…EV-33)— requieren **pruebas de
integración** contra una base de datos de prueba y no se cubren aquí.

## Defectos conocidos (tests en rojo a propósito)

Estos tests reproducen defectos reales encontrados en las pruebas HTTP. Hoy
**fallan**; al aplicar la corrección pasan a verde, lo que evidencia el ciclo
falla → defecto → corrección → reejecución de la Fase 4. Los tests marcados
como «control» describen el comportamiento correcto que ya existe y deben
seguir pasando después de corregir.

| Archivo | Defecto | Dónde está el error | Qué exige el test |
|---------|---------|---------------------|-------------------|
| `tests/defectos/p07-proxy-asesor.test.ts` | P-07: `/asesor` no se protege desde el servidor | `proxy.ts:20-29` (falta en `matcher`) | `matcher` incluye `/asesor` y `/asesor/:path*` |
| `tests/defectos/p05-vincular-supervisor.test.ts` | P-05: se vincula como supervisor cualquier cuenta con ese correo | `src/modules/identidad/infra/identidadApi.ts:44-45` | No vincular cuentas ESTUDIANTE, ASESOR ni supervisores inactivos |
| `tests/defectos/p06-auditoria-actualizar.test.ts` | P-06: editar un borrador no se audita | `src/modules/solicitudes/aplicacion/guardarSolicitud.ts:141-148` | `actualizarBorrador` llama a `registrarAuditoria` |
| `tests/defectos/p02-p03-rutas-faltantes.test.ts` | P-02 / P-03: rutas inexistentes (404) | `app/` | Existen `/invitaciones/[token]`, `/api/invitaciones/mias`, `/api/auditoria`, `/api/notificaciones` |
| `tests/integracion/p04-rn02-concurrencia.test.ts` | P-04: RN-02 se viola con peticiones simultáneas | `guardarSolicitud.ts:76` vs `:102`; falta índice único parcial en la migración | 5 creaciones simultáneas dejan 1 sola solicitud activa y el resto recibe 409 |

La prueba de P-04 es de **integración**: crea un estudiante temporal en la base
del `.env`, lo usa y lo elimina al terminar. Por eso no forma parte de `npm test`.
