# Validación — CU-07 Consultar reserva y boletas

**Fecha:** 2026-12-04
**Alcance:** validación funcional y arquitectónica de T-14 según `spec.md`, `plan.md` y `prompts/5-validar.md`.

## Evidencia y límites de ejecución

- `npm run build` en la raíz: **PASS**, código de salida 0.
- `Set-Location src\frontend; npm run build`: **PASS**, código de salida 0 (TypeScript y Vite).
- La SPA ya estaba disponible en `http://localhost:5173` y el backend en `http://localhost:3000`; se verificó la navegación desde `/` hasta `/consultar` con el navegador.
- La base PostgreSQL local estaba accesible mediante `pg`. Tras la limpieza de la prueba temporal, el inventario fue: 4 eventos, 4 localidades, 2 compradores, 4 reservas, 3 pagos y 3 boletas. No hay filas de prueba para los códigos fijos `RES-2026-0701` a `RES-2026-0712`; los datos existentes cubren solo parte de los estados.
- Para comprobar el cierre por inicio se creó una reserva y un comprador sintéticos en un evento de prueba. Se eliminaron al finalizar: no quedaron pagos, boletas ni comprador de esa prueba. También se restauró el reloj controlable a `2026-12-04 19:41` (America/Bogota).
- No se añadió una suite automatizada: el plan excluye esa suite por RT-08/DT-04 y dispone validación escenario por escenario en este archivo.

## Validación funcional

| Escenario | Resultado | Evidencia |
|---|---|---|
| Consultar una reserva pagada y visualizar datos, pago aprobado y boletas con QR (E01) | Parcial | Una reserva existente respondió con pago aprobado y 2 boletas emitidas con QR; al repetir la consulta, las imágenes QR fueron idénticas. Los datos no corresponden a todos los montos y datos nominales fijados en el escenario de `spec.md`. |
| Consultar todas las reservas por documento y correo, ordenadas de más reciente a más antigua (E02) | No verificado | Ninguno de los compradores disponibles tiene dos reservas; no se pudo comprobar el orden ni el listado de varias reservas de un mismo titular. |
| Consultar con documento, código y correo, exigiendo coincidencia y normalizando espacios/mayúsculas (E03) | Cumple | Consulta real contra PostgreSQL con documento y correo rodeados de espacios, código en minúsculas y correo en mayúsculas: HTTP 200 y `encontrado=true`. Con el mismo código y correo distinto: HTTP 404. |
| Reintentar un pago rechazado dentro de la vigencia (E04) | Cumple | Una reserva existente con último pago `rechazado` se consultó antes del inicio del evento y antes del vencimiento: HTTP 200, reserva `vigente` y `puedeIniciarPago=true`. |
| Mantener bloqueado un nuevo pago mientras hay pago pendiente (E05) | No verificado | La base no tiene pagos `pendientes`; falta ese estado para comprobar la interfaz y el bloqueo. |
| Mostrar una reserva vencida y deshabilitar el pago (E06) | Cumple | Se adelantó el reloj a después del vencimiento de una reserva vigente y se consultó sin modificarla: el API devolvió `estado=vencida` y `puedeIniciarPago=false`. El reloj se restauró. |
| Mostrar una reserva vencida con pago reembolsado (E07) | No verificado | No hay pagos `reembolsados` en la base disponible. |
| Bloquear el pago cuando el evento ya inició (E08) | Cumple | Con un evento que iniciaba a las 19:00, se creó una reserva a las 18:55 (vencía a las 19:05). Al consultar a las 19:00, API HTTP 200; la interfaz mostró `Vigente` y “La venta está cerrada por inicio del evento”, sin enlace “Pagar / Reintentar pago”. El pago a las 19:00 y a las 19:01 respondió HTTP 409, con 0 pagos y 0 boletas persistidos. Una nueva reserva a las 19:01 también respondió HTTP 409. |
| Consultar evento cancelado y ocultar QR de boleta anulada (E09) | No verificado | No hay eventos cancelados ni boletas `anuladas` disponibles para comprobar este escenario. |
| Rechazar consultas de terceros sin revelar datos del titular (E10) | Cumple | Se consultó una reserva existente con documento incorrecto, primero por código y luego por correo: ambas respuestas HTTP 404, mensaje genérico idéntico y sin documento, código ni correo del titular en el cuerpo. |
| Informar ausencia de resultados para código/correo inexistentes (E11) | Cumple | Con el documento real de una reserva, código inexistente y correo no asociado: ambas consultas respondieron HTTP 404 con el mismo mensaje genérico. |
| Rechazar criterios incompletos o inválidos (E12) | Cumple | API: documento omitido, documento vacío, sin código ni correo, y correo inválido respondieron HTTP 400. |
| Verificar códigos únicos no consecutivos y QR determinista para cuatro boletas emitidas (EAC-04) | Parcial | Se observaron 3 boletas emitidas en los datos existentes. Los QR de una reserva con 2 boletas fueron idénticos entre consultas y los códigos observados fueron únicos; no se pudo evaluar el conjunto de 4 boletas del escenario. |
| Reflejar vencimiento/cierre de venta al adelantar el reloj (EAC-03) | Parcial | El vencimiento efectivo de una reserva y el cierre de venta al inicio del evento se verificaron con el reloj controlable; la interfaz también volvió a solicitar datos al cambiarlo. No se reprodujo el conjunto exacto de dos reservas del escenario ni se verificó visualmente el estado vencido tras el refresco. |
| Bloquear cobros duplicados durante un pago pendiente (EAC-06) | No verificado | No hay reserva ni pago `pendiente`; no se pudieron ejecutar los 20 intentos de cobro indicados por el escenario. |

## Validación arquitectónica

- **Regla de dependencia RT-02 — Cumple.** El escaneo de `src/backend/nucleo/` no encontró referencias a `adaptadores`, `configuracion`, `fastify`, `pg`, `qrcode` ni `node:fs`. Los imports de `nucleo/dominio/` observados son entre módulos del propio dominio.
- **Tiempo como puerto RT-05 — Cumple.** No se encontraron llamadas a `new Date()` ni `Date.now()` en `src/backend/nucleo/`. La consulta obtiene la hora mediante `this.reloj.ahora()` en `src/backend/nucleo/casos-uso/consultar-boleteria.ts`.
- **ADR-001/ADR-002 — Cumple en lo inspeccionado.** El caso de uso implementa la consulta en núcleo y la ruta HTTP está en `src/backend/adaptadores/entrada/http/controlador-comprador.ts`; ambos builds finalizaron correctamente.
- **ADR-003 — Cumple.** React/Vite compila y la navegación `/` → `/consultar` se verificó en navegador. `src/frontend/src/App.tsx` registra la ruta y pasa `revisionReloj`.
- **ADR-004 — Cumple en lo inspeccionado.** `ContenedorComposicion` instancia `Pool` de `pg`; la API se probó contra PostgreSQL local. Las consultas de reservas y pagos/boletas usan parámetros (`$1`, `ANY($1::int[])`) en `repositorio-reservas-postgres.ts` y `repositorio-pagos-y-boletas-postgres.ts`.
- **ADR-005 — Cumple en lo inspeccionado.** El caso de uso consulta `PuertoReloj`; se verificó el vencimiento efectivo y el cierre de venta en la hora de inicio. La UI volvió a solicitar los datos tras cambiar el reloj demo.
- **ADR-006 — Cumple en lo inspeccionado.** El ensamblaje de dependencias se encuentra en `src/backend/configuracion/contenedor.ts`.
- **RT-08 y convenciones del proyecto — Cumple para esta validación.** Se mantuvo la validación manual definida en el plan; no se modificó código de producción ni `.env`.

## Pendiente para cerrar T-14

Preparar en una base de desarrollo aislada los fixtures faltantes de `spec.md` (en particular, varias reservas del mismo comprador, pago pendiente y reembolsado, evento cancelado con boleta anulada y cuatro boletas emitidas). Repetir los escenarios no verificados desde API/interfaz y agregar sus resultados observados. No reutilizar datos personales reales ni preparar estos estados en una base productiva.
