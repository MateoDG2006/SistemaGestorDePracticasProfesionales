# Pruebas unitarias (Vitest)

Pruebas unitarias del **dominio** del SGPP: validan reglas de negocio y
validaciones puras, sin base de datos ni red. Cubren los casos del catálogo
de la Fase 4 (CP-01…CP-12) y las comprobaciones HTTP (EV-…) que dependen de
lógica de dominio.

## Ejecutar

Requiere Node.js 26+ (el proyecto usa `Temporal` nativo; ver README 3.1).

```bash
npm install          # instala vitest (devDependency)
npm test             # vitest run
npm run test:watch   # modo interactivo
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
