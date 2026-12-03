# Validación: CU-03 Consultar cartelera

**Fecha de validación:** 2 de diciembre de 2026
**Spec validada:** [`spec.md`](./spec.md) · **Tareas cubiertas:** T-01 a T-10 (`tasks.md`)
**Revisión humana de calidad:** Aprobado por Jacobo Arroyave Ortiz (Gerente de calidad y proceso) — 2 de diciembre de 2026 ([PR #88](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/88#issuecomment-7363372290))

## Validación funcional

| Escenario | Resultado (Cumple o No cumple) | Evidencia |
|---|---|---|
| Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro | Cumple | Prueba de integración contra PostgreSQL temporal y `GET /api/cartelera`: el evento del 15 de diciembre quedó antes del evento del 20, y las localidades conservaron el orden `Platea`, `General`, con cupos 100 y 250. |
| Desempatar por identificador de registro cuando dos eventos publicados coinciden en fecha y hora de inicio | Cumple | Prueba de integración: dos eventos del 18 de diciembre a las 19:00 se devolvieron en orden ascendente de ID; Piano antes que Cuerdas. |
| Mostrar cartelera vacía cuando no existen eventos publicados | Cumple | Prueba de integración con un borrador y un cancelado: `eventos` fue `[]` y `mensaje` fue `No hay eventos publicados disponibles en este momento.` |
| Ocultar en la cartelera pública únicamente los eventos en estado borrador y los eventos cancelados | Cumple | Prueba de integración con un publicado, un borrador y un cancelado: la respuesta incluyó únicamente el publicado. |
| Calcular el cupo disponible por localidad descontando solo boletas pagadas y reservas vigentes no expiradas | Cumple | Prueba de integración a las 10:15 con 10 boletas pagadas, 4 en reserva vigente, 3 expiradas y 2 canceladas: la API devolvió `cupoDisponible: 86` y `precioCOP: 30000`. |
| Mantener visibles en la cartelera el evento y la localidad cuando el cupo disponible llega a cero | Cumple | Prueba de integración: el evento y la localidad se mantuvieron en la respuesta con `cupoDisponible: 0` y `agotada: true`. En navegador, la presentación controlada mostró `0 cupos disponibles — Agotado` y el botón deshabilitado. |
| Mantener visible con indicación de venta cerrada un evento publicado cuya hora de inicio ya llegó o pasó | Cumple | Prueba de integración a las 18:00 del 10 de diciembre: los eventos pasado y de inicio exacto devolvieron `ventaCerrada: true` / `estadoComercial: Venta cerrada`; el futuro quedó abierto. En navegador, una respuesta controlada verificó los botones deshabilitados para agotado/cerrado y habilitado para el evento futuro. |
| EAC-03 Reflejar de inmediato en la cartelera la liberación de cupo vencido y el cierre de venta adelantando el reloj controlable sin espera en tiempo real | Cumple | Prueba de integración con reloj controlable: a las 18:50 devolvió 46 cupos; a las 19:00, 50 cupos y venta abierta; a las 19:05, venta cerrada. En navegador, fijar el reloj generó una nueva consulta de cartelera (contador de solicitudes: 2 → 3). |

Las ocho pruebas de API se ejecutaron contra una base PostgreSQL temporal con el esquema del proyecto y se eliminaron sus datos al terminar. La interfaz se comprobó en Vite con la API local; para verificar los estados de agotado/cerrado y el refresco del reloj se controlaron las respuestas HTTP de la interfaz. La instancia local estaba en modo de reloj sistema: `GET /api/demo/reloj` respondió 404 y la barra demo se ocultó, como está previsto para ese modo. El caso EAC-03 se comprobó en una instancia aislada con reloj controlable y la actualización de la interfaz se verificó con respuestas HTTP controladas. La base `boleteria_db` del usuario no se truncó ni se modificó durante estas pruebas.

## Validación arquitectónica

- **RT-02 — Regla de dependencia:** búsquedas en `src/backend/nucleo/` de imports hacia `adaptadores/`, `configuracion/`, Fastify, `pg`, `qrcode` y `node:fs`: sin coincidencias.
- **RT-05 — Tiempo como puerto:** búsqueda de `new Date` y `Date.now()` en `src/backend/nucleo/`: sin coincidencias. La consulta del instante entra mediante `PuertoReloj`.
- **ADR-001 / ADR-002 / ADR-004 / ADR-005 / ADR-006:** el API Fastify respondió mediante `ContenedorComposicion`, `pg` leyó el esquema y datos reales en PostgreSQL temporal, y el reloj controlable se usó para verificar expiración y cierre de venta.
- **ADR-003:** `npm run build --prefix src/frontend` pasó y la SPA Vite se abrió en navegador; se verificaron renderizado de eventos, precio y cupo, botones según estado y nueva consulta al fijar el reloj.
- **Compilación backend:** `npm run build` pasó.
- **Compilación frontend y TypeScript:** `npm run build --prefix src/frontend` pasó.

## Conclusión

Los 8 escenarios de `spec.md` cumplen contra PostgreSQL real y las reglas `RT-02` y `RT-05` se verificaron sin coincidencias. Limitación registrada: en navegador, los estados agotado/cerrado y el refresco por reloj se comprobaron con respuestas HTTP controladas, no con el backend en `MODO_RELOJ=controlable`. Recomendación para la demostración de `v0.1`: levantar el backend en ese modo para evidenciarlo en vivo. Aprobada por Gerencia de Calidad y Proceso.
