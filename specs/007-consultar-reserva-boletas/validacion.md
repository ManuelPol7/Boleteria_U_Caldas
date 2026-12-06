# Validación — CU-07 Consultar reserva y boletas

**Fecha:** 2026-12-05 (America/Bogota)
**Alcance:** validación funcional y arquitectónica de T-14 según `spec.md`, `plan.md` y `prompts/5-validar.md`.
**Aprobación de calidad:** Jacobo Arroyave Ortiz — Gerente de calidad y proceso (Aprobado tras auditoría técnica en main — 06/12/2026)

## Evidencia y límites de ejecución

- Se usó una base PostgreSQL aislada, `boleteria_cu07_validation_20261205_2125`, con fixtures sintéticos (`999999...`, `@example.test`) y el esquema del proyecto. No se usaron datos personales reales ni se modificó `boleteria_db`.
- Se consultó el backend local (`http://127.0.0.1:3000`) y la pantalla `/consultar` del frontend (`http://127.0.0.1:5173/consultar`); los resultados anotados abajo provienen de respuestas HTTP, interfaz y consultas de verificación a la base aislada.
- `npm run build`: **PASS**, TypeScript terminó con código 0.
- `Set-Location src\frontend; npm run build`: **PASS**, TypeScript y Vite terminaron con código 0.
- No se añadió una suite automatizada: el plan excluye esa suite por RT-08/DT-04 y dispone validación escenario por escenario en este archivo.

## Validación funcional

| Escenario | Resultado (Cumple o No cumple) | Evidencia |
|---|---|---|
| E01 — Reserva pagada, datos del evento, pago y boletas con QR | Cumple | `POST /api/reservas/consulta` devolvió HTTP 200: `pagada`, total $45.000 COP, descuento $15.000, pago `aprobado`, dos boletas por $15.000 y $30.000, ambas con QR. La interfaz mostró correo `c***@example.test`; no mostró correo completo ni celular. |
| E02 — Listar reservas por documento + correo y normalizar entradas | Cumple | En interfaz se consultó con documento rodeado de espacios y correo en mayúsculas/espacios. Orden observado: `RES-2026-0702B`, `RES-2026-0702A`; la primera muestra el enlace de pago y la segunda su QR. |
| E03 — Exigir coincidencia de documento, código y correo | Cumple | API con documento/código rodeados de espacios y correo en mayúsculas: HTTP 200. Mismo documento/código con otro correo: HTTP 404. |
| E04 — Permitir reintento de pago rechazado dentro del plazo | Cumple | Reloj demo a `2026-12-15 18:05`: interfaz para `RES-2026-0703` mostró estado `Vigente`, pago `Rechazado · $40.000 COP`, enlace de reintento y 0 boletas/QR. |
| E05 — Bloquear otro pago mientras hay uno pendiente | Cumple | A las `18:06`, `RES-2026-0704` se mostró `Vigente`, pago pendiente, aviso “Hay un pago pendiente de confirmación; no inicie otro pago”, sin enlace de pago y con 0 boletas/QR. |
| E06 — Mostrar vencimiento sin pago aprobado ni pendiente | Cumple | A las `18:11`, la interfaz mostró `RES-2026-0705` como `Vencida`, con aviso de vencimiento, sin enlace de pago ni boletas/QR. |
| E07 — Reserva vencida con pago reembolsado | Cumple | Consulta de `RES-2026-0706`: estado vencido y pago `Reembolsado · $60.000 COP`; sin enlace de pago. La respuesta API confirmó 0 boletas/QR. |
| E08 — Cerrar el pago al alcanzar el inicio del evento | Cumple | Con reloj demo en `2026-12-15 19:00`, la interfaz de `RES-2026-0707` mostró “La venta está cerrada por inicio del evento”, sin enlace de pago. Las solicitudes de pago al llegar al inicio respondieron HTTP 409, sin pagos ni boletas persistidos. |
| E09 — Evento cancelado y QR oculto de boleta anulada | Cumple | La interfaz de `RES-2026-0708` mostró el evento cancelado y la boleta anulada con el aviso de QR no disponible; se verificaron 0 imágenes QR y ninguna opción de pago. |
| E10 — Rechazar consulta de terceros sin filtrar datos | Cumple | API con documento ajeno, primero por código y luego por correo: HTTP 404 en ambos casos, mismo mensaje genérico, sin comprador ni reservas en las respuestas. |
| E11 — Informar ausencia de reservas para código/correo no asociados | Cumple | API para código inexistente y correo no asociado: ambas respuestas HTTP 404 y mismo mensaje genérico. |
| E12 — Rechazar criterios incompletos o inválidos | Cumple | Las tres entradas inválidas de `spec.md` respondieron HTTP 400. En interfaz, documento vacío con código mostró el mensaje “Debe ingresar el número de documento acompañado del código de reserva o de un correo electrónico válido.” |
| EAC-04 — Códigos aleatorios únicos y QR determinista en cuatro boletas | Cumple | Flujo real de prueba: `POST /api/reservas` HTTP 201 para 4 boletas; pago simulado aprobado HTTP 200. La consulta devolvió 4 códigos hexadecimales de 32 caracteres (128 bits), todos únicos, 0 pares consecutivos y 4 QR. Dos consultas consecutivas devolvieron los mismos QR. El generador usa `randomBytes(16)` en `adaptador-generador-boleta-qr.ts:12`. |
| EAC-03 — Vencimiento/cierre inmediato con reloj controlable | Cumple | En la interfaz se adelantó el reloj directamente a `18:00` para `RES-2026-0710` y se observó `Vencida`; luego a `18:05` para `RES-2026-0711` y se observó el cierre de venta. No se esperó el vencimiento en tiempo real; el pago permaneció deshabilitado en ambos casos. |
| EAC-06 — Rechazar cobros duplicados mientras existe pago pendiente | Cumple | `RES-2026-0712` se mostró con pago pendiente y sin enlace de pago. Se enviaron 20 solicitudes concurrentes adicionales: las 20 respondieron HTTP 409. Verificación SQL posterior: exactamente 1 pago, 1 pendiente y 0 aprobados para esa reserva. |

## Validación arquitectónica

- **RT-02 — Cumple.** El escaneo de `src/backend/nucleo/` no encontró imports a `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode` o `node:fs`.
- **RT-05 — Cumple.** El mismo escaneo no encontró `new Date()` ni `Date.now()` en `src/backend/nucleo/`. La consulta obtiene la hora mediante `this.reloj.ahora()` en `consultar-boleteria.ts:60` y `:234`.
- **ADR-001/ADR-002 — Cumple en lo verificado.** La consulta está en el núcleo y el controlador Fastify en el adaptador HTTP; `npm run build` pasó.
- **ADR-003 — Cumple.** React y Vite están declarados en `src/frontend/package.json`; la ruta de consulta está registrada en `src/frontend/src/App.tsx:40`, se recorrió en navegador y el build frontend pasó.
- **ADR-004 — Cumple.** El contenedor crea un `Pool` de `pg` en `contenedor.ts:141`; el backend consultó y actualizó la base PostgreSQL aislada. El repositorio de reservas usa consultas parametrizadas en `repositorio-reservas-postgres.ts:109`, `:111`, `:144` y `:147`.
- **ADR-005 — Cumple.** El caso de uso depende de `PuertoReloj`; el vencimiento y el inicio de venta se verificaron con el reloj demo adelantado sin espera real.
- **ADR-006 — Cumple en lo verificado.** El ensamblaje del adaptador QR y del caso de uso está en `contenedor.ts:163` y `:187`; el enmascaramiento y las respuestas genéricas se comprobaron en los escenarios E01, E03 y E10.
- **AGENTS.md y Glosario — Cumple para T-14.** Se mantuvo la validación manual definida en el plan, se emplearon términos del dominio (`Reserva`, `Pago`, `Boleta`, estados y puertos), los datos fueron sintéticos y no se cambió código de producción ni `.env`.

## Cierre

Los 15 escenarios funcionales de `spec.md` cuentan con evidencia y cumplen. Los builds backend y frontend finalizaron correctamente. Los servicios temporales se detuvieron y la base aislada se eliminó; `boleteria_db` no se modificó.
