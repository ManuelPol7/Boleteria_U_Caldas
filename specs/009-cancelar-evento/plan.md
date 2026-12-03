# Plan: 009 Cancelar un evento

## Decisiones que aplican

- **ADR-001 — Arquitectura Hexagonal (Puertos y Adaptadores) (`RT-01`, `RT-02`, `PA-01`):** la cancelación se orquesta en `src/backend/nucleo/casos-uso/gestion-eventos.ts` (`GestionEventosUseCase` ya gestiona `CU-01`, `CU-02` y `CU-08` según [03-desarrollo.md](../../docs/vistas/03-desarrollo.md)) sin importar nada de `adaptadores/`, `configuracion/`, `fastify`, `pg`, `node:crypto`, `node:fs` ni `qrcode`. La transición `publicado → cancelado` se agrega como método `cancelar()` en la entidad `Evento`.
- **ADR-002 — Backend sobre Node.js LTS con TypeScript estricto y Fastify (`RT-02`, `RT-07`, `RT-08`):** el adaptador HTTP se comunica con el núcleo solo mediante `PuertoGestionEventos` y DTO explícitos; Fastify queda confinado a `adaptadores/entrada/http/`.
- **ADR-003 — Interfaz web SPA en React con Vite y TypeScript (`RT-06`, `OB-06`):** la pantalla `/organizador` (`PaginaOrganizador.tsx`) agrega un botón "Cancelar evento" condicionado al estado `publicado`, que invoca el endpoint de cancelación, muestra confirmación y recarga la lista.
- **ADR-004 — Persistencia en PostgreSQL local nativo con `pg` y *Data Mappers* explícitos (`RT-04`, `RT-08`, `PA-02`):** las actualizaciones masivas de reservas, pagos y boletas se ejecutan con SQL parametrizado; la lectura de pagos y boletas asociadas a reservas pagadas se hace dentro de la transacción bloqueante para garantizar consistencia.
- **ADR-005 — Concurrencia con `SELECT ... FOR UPDATE` y tiempo como puerto `PuertoReloj` (`PA-04`, `PA-06`, `RT-05`, `EAC-03`, `R-08`):** bloqueo pesimista corto en orden canónico estricto `evento → localidades → reservas` (y pagos/boletas asociados) para garantizar que ninguna reserva ni pago cambie de estado mientras se ejecuta la cancelación. Se libera el lock en PostgreSQL **antes** de invocar las pasarelas de reembolso y la mensajería; toda hora se obtiene de `PuertoReloj.ahora()`.
- **ADR-006 — Proveedores intercambiables y composición por `.env` (`OB-03`, `RT-03`, `EAC-01`, `PA-03`, `PA-05`, `S-01`, `S-09`):** cada reembolso se ejecuta sobre la pasarela **original** registrada en el campo `pasarelaId` de cada `Pago` (`S-09`), no sobre `PASARELA_ACTIVA` vigente en `.env`. La mensajería de notificación sí usa el adaptador activo. Con `0` cambios en `nucleo/`.
- **Vistas de referencia:** [contexto.md](../../docs/contexto.md) (actor `Organizador`), [01-logica.md](../../docs/vistas/01-logica.md) (`Evento` → `cancelado`, `Reserva` → `cancelada`, `Boleta` → `anulada`, `Pago` → `reembolsado`), [02-procesos.md](../../docs/vistas/02-procesos.md), [03-desarrollo.md](../../docs/vistas/03-desarrollo.md), [04-fisica.md](../../docs/vistas/04-fisica.md) y secuencia [cu09-cancelar-evento.puml](../../docs/diagramas/secuencias/cu09-cancelar-evento.puml).

## Componentes

Recorrido vertical completo reutilizando la infraestructura de `CU-01`..`CU-08` (`PuertoReloj`, `GestorTransacciones`, `Evento`, `Reserva`, `Pago`, `Boleta`, `PuertoPasarelaPago`, `PuertoMensajeria`, repositorios y adaptadores) y ciñéndose estrictamente a las rutas de [03-desarrollo.md](../../docs/vistas/03-desarrollo.md):

### 1. Núcleo — Dominio (`src/backend/nucleo/dominio/` — cero imports externos)
- `src/backend/nucleo/dominio/evento.ts`: nuevo método `cancelar()` que valida la transición `publicado → cancelado`; rechaza si el estado es `borrador` (con mensaje diferenciado) o `cancelado` (ya cancelado).
- `src/backend/nucleo/dominio/reserva.ts`: nuevo método `cancelar()` que transiciona de `vigente` o `pagada` a `cancelada`; las reservas `vencida` o ya `cancelada` se ignoran sin error.
- `src/backend/nucleo/dominio/boleta.ts` (creada en `CU-05`): nuevo método `anular()` que transiciona de `emitida` a `anulada`.
- `src/backend/nucleo/dominio/pago.ts` (creado en `CU-05`): nuevo método `marcarComoReembolsado()` que transiciona de `aprobado` a `reembolsado`.

### 2. Núcleo — Puertos (`src/backend/nucleo/puertos/`)
- **Entrada (`nucleo/puertos/entrada/`):**
  - `src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts`: se amplía `PuertoGestionEventos` con `cancelarEvento(comando: CancelarEventoEntradaDTO): Promise<CancelarEventoSalidaDTO>` y los DTO explícitos:
    - `CancelarEventoEntradaDTO` (`eventoId: number | string`).
    - `CancelarEventoSalidaDTO` (`id`, `nombre`, `estado`, `reservasCanceladas: number`, `reembolsosEjecutados: number`, `notificacionesEnviadas: number`).
- **Salida (`nucleo/puertos/salida/`):**
  - `src/backend/nucleo/puertos/salida/repositorio-reservas.ts`: nueva interfaz segregada por ISP `CancelacionMasivaReservas` con:
    - `obtenerReservasActivasPorEvento(eventoId: number): Promise<Reserva[]>` — retorna reservas en estado `vigente` o `pagada`.
    - `cancelarReservasMasivamente(reservaIds: readonly number[]): Promise<number>` — actualiza estado a `cancelada` en un solo `UPDATE`.
  - `src/backend/nucleo/puertos/salida/repositorio-pagos-y-boletas.ts` (creado en `CU-05`): nueva interfaz segregada `ConsultaPagosYBoletasParaCancelacion` con:
    - `obtenerPagosAprobadosPorReservas(reservaIds: readonly number[]): Promise<PagoConReserva[]>` — retorna cada pago `aprobado` con su `reservaId`, `montoCOP`, `pasarelaId` y `referenciaExterna`.
    - `obtenerBoletasEmitidasPorReservas(reservaIds: readonly number[]): Promise<Boleta[]>`.
    - `marcarPagosComoReembolsados(pagoIds: readonly number[]): Promise<number>`.
    - `anularBoletasPorReservas(reservaIds: readonly number[]): Promise<number>`.
  - `src/backend/nucleo/puertos/salida/puerto-pasarela-pago.ts` (creado en `CU-05`): se amplía con `reembolsar(solicitud: SolicitudReembolso): Promise<ResultadoReembolso>` si aún no existe, recibiendo `pasarelaId`, `referenciaExterna` y `montoCOP`.
  - `src/backend/nucleo/puertos/salida/puerto-mensajeria.ts` (creado en `CU-05`): se amplía con `enviarNotificacionCancelacionEvento(notificacion: NotificacionCancelacion): Promise<void>` que incluye datos del evento, la reserva y si hubo reembolso.
  - Reutilizados sin cambios: `puerto-reloj.ts`, `gestor-transacciones.ts`, `repositorio-eventos.ts` (`BloqueadorEventoParaActualizar.buscarEventoPorIdParaActualizar`).

### 3. Núcleo — Caso de uso (`src/backend/nucleo/casos-uso/`)
- `src/backend/nucleo/casos-uso/gestion-eventos.ts`: `GestionEventosUseCase` recibe además (si no lo tiene ya) `RepositorioReservas`, `RepositorioPagosYBoletas`, `PuertoPasarelaPago` (mapa de pasarelas por `pasarelaId`) y `PuertoMensajeria` en `DependenciasGestionEventos`, e implementa `cancelarEvento`:
  1. **Transacción con bloqueo canónico** (`GestorTransacciones`): bloquea el evento (`SELECT ... FOR UPDATE`), valida estado `publicado` vía `evento.cancelar()`, obtiene reservas activas (`vigente` o `pagada`), consulta pagos `aprobado` y boletas `emitida` asociadas a reservas pagadas. Dentro de la transacción: cambia el estado del evento a `cancelado` (`actualizarEstadoEvento`), cancela masivamente las reservas activas, anula boletas emitidas y marca pagos como `reembolsado`. Ejecuta `COMMIT` liberando el bloqueo.
  2. **Fuera de la transacción — Reembolsos:** para cada pago con estado anterior `aprobado`, invoca `PuertoPasarelaPago.reembolsar(...)` usando el `pasarelaId` original almacenado en el `Pago` (`S-09`, `ADR-006`). Los pagos en estado `pendiente` no se tocan; `CU-06` los resolverá al recibir la confirmación asíncrona.
  3. **Fuera de la transacción — Notificaciones:** para cada comprador cuya reserva fue cancelada (tanto las que eran `vigente` como las que eran `pagada`), invoca `PuertoMensajeria.enviarNotificacionCancelacionEvento(...)` indicando si hubo reembolso y el monto.

### 4. Adaptadores de salida (`src/backend/adaptadores/salida/`)
- **Persistencia PostgreSQL (`adaptadores/salida/persistencia-postgres/`):**
  - `src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts`: implementa `obtenerReservasActivasPorEvento` con `SELECT ... FROM reservas WHERE evento_id = $1 AND estado IN ('vigente', 'pagada') FOR UPDATE` (siguiendo el orden canónico, después de bloquear el evento) y `cancelarReservasMasivamente` con `UPDATE reservas SET estado = 'cancelada' WHERE id = ANY($1::int[])`.
  - `src/backend/adaptadores/salida/persistencia-postgres/repositorio-pagos-y-boletas-postgres.ts` (creado en `CU-05`): implementa `obtenerPagosAprobadosPorReservas` con `SELECT ... FROM pagos WHERE reserva_id = ANY($1::int[]) AND estado = 'aprobado'`, `obtenerBoletasEmitidasPorReservas`, `marcarPagosComoReembolsados` con `UPDATE pagos SET estado = 'reembolsado' WHERE id = ANY($1::int[])` y `anularBoletasPorReservas` con `UPDATE boletas SET estado = 'anulada' WHERE reserva_id = ANY($1::int[])`.
- **Pasarelas simuladas (`adaptadores/salida/pasarelas/`):** `AdaptadorPasarelaA` y `AdaptadorPasarelaB` (creados en `CU-05`) implementan `reembolsar(...)` registrando en `stdout` o devolviendo éxito determinista en demostración.
- **Mensajería simulada (`adaptadores/salida/mensajeria/`):** `AdaptadorMensajeriaConsola` y `AdaptadorMensajeriaArchivo` (creados en `CU-05`) implementan `enviarNotificacionCancelacionEvento(...)` con la misma estrategia de `CU-05`.
- **Reloj y mapa de pasarelas:** sin cambios en `AdaptadorReloj*`. El contenedor (`configuracion/contenedor.ts`) inyecta un `Map<string, PuertoPasarelaPago>` indexado por `pasarelaId` para que el caso de uso localice la pasarela original de cada pago.

### 5. Adaptador de entrada HTTP y composición (`src/backend/adaptadores/entrada/http/` y `configuracion/`)
- `src/backend/adaptadores/entrada/http/controlador-organizador.ts`: `ControladorHTTPOrganizador` registra `POST /api/organizador/eventos/:eventoId/cancelar` que invoca `PuertoGestionEventos.cancelarEvento({ eventoId })` y responde:
  - `200 OK` con `CancelarEventoSalidaDTO` si la cancelación fue exitosa.
  - `404 Not Found` si el evento no existe.
  - `409 Conflict` si el evento no está en estado `publicado` (borrador o ya cancelado).
- `src/backend/configuracion/contenedor.ts`: inyecta `RepositorioPagosYBoletas`, el mapa de pasarelas y `PuertoMensajeria` en `GestionEventosUseCase` para habilitar `cancelarEvento`.

### 6. Frontend SPA (`src/frontend/` — React + Vite + TypeScript)
- `src/frontend/src/servicios/api.ts`: nueva función `cancelarEvento(eventoId: number)` hacia `POST /api/organizador/eventos/:eventoId/cancelar` y tipo `CancelarEventoSalidaDTO`.
- `src/frontend/src/paginas/PaginaOrganizador.tsx`: botón "Cancelar evento" visible solo cuando el estado del evento es `publicado`; al hacer clic muestra un diálogo de confirmación ("¿Está seguro de que desea cancelar este evento? Se reembolsarán todas las boletas pagadas y se notificará a los compradores."); en caso afirmativo invoca `cancelarEvento(id)`, muestra resultado (reservas canceladas, reembolsos ejecutados) y recarga la lista de eventos.

## Flujo

Siguiendo el diagrama [cu09-cancelar-evento.puml](../../docs/diagramas/secuencias/cu09-cancelar-evento.puml) (ESC-04 en [drivers.md](../../docs/drivers.md#7-escenarios-1)):

1. **Pantalla `/organizador`:** el organizador pulsa "Cancelar evento" en un evento con estado `publicado`, confirma la acción en el diálogo y la SPA invoca `POST /api/organizador/eventos/:eventoId/cancelar`.
2. **Adaptador HTTP (`ControladorHTTPOrganizador`):** Fastify delega en `PuertoGestionEventos.cancelarEvento({ eventoId })`.
3. **Transacción con bloqueo canónico (`GestionEventosUseCase` → `GestorTransacciones`):**
   a. Abre transacción en PostgreSQL.
   b. Bloquea el evento con `buscarEventoPorIdParaActualizar(eventoId)` (`SELECT ... FOR UPDATE`); si no existe, lanza `ErrorEventoNoEncontrado`.
   c. Ejecuta `evento.cancelar()` validando estado `publicado`; si no, lanza `ErrorConflictoDominio`.
   d. Obtiene reservas activas con `obtenerReservasActivasPorEvento(eventoId)` (`SELECT ... FOR UPDATE` sobre reservas, respetando orden canónico).
   e. Separa reservas en dos listas: `reservasVigentes` (estado `vigente`) y `reservasPagadas` (estado `pagada`).
   f. Para las reservas pagadas: obtiene pagos `aprobado` y boletas `emitida` asociadas.
   g. Actualiza evento a `cancelado` (`actualizarEstadoEvento`).
   h. Cancela masivamente todas las reservas activas (`cancelarReservasMasivamente`).
   i. Anula boletas emitidas de las reservas pagadas (`anularBoletasPorReservas`).
   j. Marca pagos aprobados como `reembolsado` (`marcarPagosComoReembolsados`).
   k. `COMMIT` — libera todos los bloqueos.
4. **Reembolsos fuera de la transacción:** para cada pago recién marcado como `reembolsado`, localiza la pasarela original por `pasarelaId` en el mapa de pasarelas e invoca `PuertoPasarelaPago.reembolsar(...)` con `referenciaExterna` y `montoCOP`. Los pagos en estado `pendiente` no se tocan (`CU-06`).
5. **Notificaciones fuera de la transacción:** para cada comprador con reserva que pasó de `vigente` o `pagada` a `cancelada`, invoca `PuertoMensajeria.enviarNotificacionCancelacionEvento(...)` indicando si hubo reembolso.
6. **Respuesta:** el controlador responde `200 OK` con el resumen de la cancelación.

## Fuera de alcance

- Resolución de pagos `pendiente` tras la cancelación; eso lo maneja `CU-06` al recibir la confirmación asíncrona (escenario "Procesar confirmación asíncrona recibida después de que el organizador canceló el evento").
- Cancelación parcial de reservas individuales o de localidades específicas dentro de un evento.
- Rechazo de reembolsos por la pasarela (en la simulación siempre se aprueba; ante un fallo real se registraría en log y se marcaría para conciliación manual, fuera del alcance académico).
- Restauración de un evento cancelado a publicado (la transición `cancelado → publicado` no existe en el dominio).
- Autenticación o autorización del organizador (`S-04`, `vision.md` sección 3).
- Suite de pruebas automatizadas (`RT-08`, `DT-04`); la validación se hará escenario por escenario en `specs/009-cancelar-evento/validacion.md` durante la Fase 5.
