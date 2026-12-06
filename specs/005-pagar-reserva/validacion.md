# Validación — CU-05 Pagar una reserva

**Fecha de validación:** 2 de diciembre de 2026  
**Spec validada:** [`spec.md`](./spec.md) · **Tareas cubiertas:** T-01 a T-13 ([`tasks.md`](./tasks.md))  
**Aprobación de calidad:** Jacobo Arroyave Ortiz — Gerente de calidad y proceso (Aprobado tras auditoría técnica en main — 06/12/2026)

## 1. Entorno de ejecución

- **Backend:** API Fastify en `http://localhost:3000`, iniciada desde `dist/servidor.js`, con `MODO_RELOJ=controlable`.
- **Base de datos:** PostgreSQL local nativo; se aplicó el esquema mediante `npm run db:setup`. Los escenarios consultaron el estado persistido de pagos, reservas y boletas.
- **Frontend:** Vite en `http://localhost:5173`; se abrió `/pagar/:codigo` en navegador para validar el resumen previo y la emisión visible de boletas y QR.
- Los escenarios usaron eventos, compradores y reservas temporales con nombres de prueba únicos. Los registros de eventos de validación se limpiaron al terminar y la consulta final encontró `0` eventos con el prefijo `T13-`.
- No se añadió una suite automatizada: la validación manual escenario por escenario corresponde a `RT-08` y `DT-04`.

### Comandos de compilación y esquema

| Comando | Resultado |
|---|---|
| `npm run typecheck` | Pasó, código de salida `0`. |
| `npm --prefix src/frontend run typecheck` | Pasó, código de salida `0`. |
| `npm run build` | Pasó, código de salida `0`. |
| `npm --prefix src/frontend run build` | Pasó, código de salida `0`; Vite generó el paquete de producción. |
| `npm run db:setup` | Pasó; esquema idempotente aplicado en PostgreSQL. |

## 2. Validación funcional

| Escenario | Resultado | Evidencia |
|---|---|---|
| Aprobar el pago de una reserva vigente y emitir sus boletas | Cumple | `GET /api/reservas/:codigo/resumen-pago` devolvió `45.000 COP` para 3 boletas. `POST /api/reservas/:codigo/pagos` devolvió `200`, `estadoPago='aprobado'` y `pasarelaId='pasarela-a'`; PostgreSQL registró el pago por `45000 COP`, la reserva `pagada` y exactamente 3 boletas `emitida` con QR. La mensajería de consola registró la notificación. |
| Rechazar el cobro y conservar la reserva vigente para reintentar | Cumple | El primer intento devolvió `402`; PostgreSQL mostró pago `rechazado`, reserva `vigente` y 0 boletas. Un segundo intento antes del vencimiento fue aprobado (`200`) y emitió las 2 boletas. |
| Mantener el pago pendiente y bloquear nuevos intentos | Cumple | El intento simulado pendiente devolvió `202`, conservó el `expiraEn` original y dejó la reserva `vigente`. |
| Rechazar un nuevo cobro mientras exista un pago pendiente | Cumple | El segundo intento devolvió `409`; PostgreSQL conservó exactamente 1 pago `pendiente` y 0 boletas. |
| Rechazar el pago de una reserva vencida | Cumple | Con reloj controlable en `10:11` y expiración `10:10`, el intento devolvió `409`; no se registraron pagos ni boletas. |
| Rechazar el pago después de iniciarse la hora del evento | Cumple | Al fijar el reloj exactamente en la hora de inicio, el intento devolvió `409` y no creó pagos ni boletas. |
| Impedir pagos simultáneos duplicados sobre la misma reserva | Cumple | Dos solicitudes concurrentes produjeron exactamente una respuesta `202` y una `409`; PostgreSQL mostró un único pago `pendiente` y 0 boletas. |
| EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo | Cumple con limitación | Tras reiniciar con `PASARELA_ACTIVA=pasarela-b` y `MENSAJERIA_ACTIVA=archivo`, el cobro devolvió y persistió `pasarela-b`; el archivo de mensajería contuvo las 2 boletas emitidas. No se modificó ningún archivo de `nucleo/`. La selección se hizo con variables de entorno temporales del proceso, no editando el `.env` local; ver §4. |
| EAC-03 Validar vencimiento y cierre de venta con reloj controlable sin espera real | Cumple | Una reserva creada a `16:55` expiraba a `17:05`; al fijar el reloj en `17:06`, el intento fue rechazado (`409`). Otro intento al fijar el reloj exactamente en la hora de inicio también fue rechazado (`409`). No se introdujo espera real entre ajustes. |
| EAC-04 Generar códigos y QR seguros en cada boleta aprobada | Cumple | La aprobación de 4 boletas produjo 4 códigos hexadecimales de 32 caracteres, distintos y no consecutivos. Cada imagen QR coincidió con el resultado determinista de `QRCode.toDataURL(codigoUnico)`. |
| EAC-06 Evitar cobro duplicado ante cualquier pago pendiente | Cumple | Después de registrar un pago pendiente, las 20 solicitudes adicionales devolvieron `409`; PostgreSQL conservó un único pago pendiente y 0 boletas adicionales. |
| Rechazar un intento aprobado o pendiente si la reserva ya está pagada | Cumple | Tras el primer pago aprobado, el reintento devolvió `409`; persistieron un único pago aprobado y exactamente 2 boletas. |
| Información económica obligatoria antes de cobrar | Cumple | El resumen previo mostró `30.000 COP` para 2 boletas. El pago quedó aprobado y el monto persistido en PostgreSQL coincidió exactamente con el importe mostrado. |

### Comprobación visual del comprador

En `/pagar/:codigo`, la SPA mostró el resumen económico de `30.000 COP`, el estado `vigente` y la selección del resultado simulado. Al confirmar, presentó el estado `pagada`, el mensaje de pago aprobado y las 2 boletas con sus códigos e imágenes QR.

## 3. Validación arquitectónica

- **Regla de dependencia (`RT-02`):** búsqueda en `src/backend/nucleo/` de imports hacia `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode` y `node:`: `0` coincidencias.
- **Dominio puro y tiempo como puerto (`RT-05`):** búsqueda en `src/backend/nucleo/` de `new Date(` y `Date.now(`: `0` coincidencias.
- **Proveedores intercambiables (`RT-03`, `ADR-006`):** búsqueda de adaptadores concretos de pasarela, mensajería, SIA, reloj y referencias a `node:fs` en `nucleo/`: `0` coincidencias. El ensamblaje se conserva en `ContenedorComposicion`.
- **Persistencia y concurrencia (`ADR-004`, `ADR-005`, `EAC-06`):** PostgreSQL real persistió los estados y montos comprobados en los escenarios; el esquema define el índice único parcial `idx_unico_pago_pendiente_reserva`. La prueba concurrente permitió un solo pago pendiente.
- **Integridad del cambio:** no hubo archivos modificados en `src/backend/nucleo/`.
- **Compilación:** los cuatro comandos de TypeScript y Vite indicados en §1 terminaron con código `0`.

## 4. Limitaciones e incidencias

1. **Configuración `.env`:** el primer inicio con `npm start` no pudo arrancar porque el `PASARELA_ACTIVA` del `.env` local no coincide con los valores permitidos por el contenedor. No se modificó ese archivo. Para validar el arranque y el cambio de adaptadores se suministraron valores permitidos temporalmente al proceso. Por ello, EAC-01 valida el cableado y la selección de adaptadores, pero no el acto literal de editar el `.env` local.
2. **Limpieza de datos:** durante la limpieza del fixture del navegador se ejecutó una consulta que eliminó compradores sin reservas cuyo correo coincidía con `@example.test`, en lugar de limitarla al comprador de prueba. No se registró el conteo previo de esos compradores; el estado actual consultado es `0` compradores y `0` eventos `T13-*`, por lo que no es posible determinar si se afectaron filas preexistentes ni reconstruirlas. No se intentó restaurar datos.
3. **Revisión de calidad (06/12/2026):** Validación técnica auditada y aprobada por Jacobo Arroyave Ortiz (Gerente de calidad y proceso). La incidencia §4.1 sobre nombres de pasarela (`pasarela-a` vs. `pasarela_a` en `.env.example`) quedó resuelta posteriormente en `main` mediante los PRs `#159` (`dcadeb4`) y `#160` (`c2851a3`).
