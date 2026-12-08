# Tareas: 009 Cancelar un evento

Desglose de implementación siguiendo el orden vertical de `plan.md`.
Cada tarea produce un commit atómico en la rama `docs/cu09-cancelar-evento`.

> **Dependencia externa:** las tareas T-03, T-04, T-06, T-07, T-08 y T-09 dependen de que las entidades `Pago`, `Boleta` y los puertos `PuertoPasarelaPago`, `PuertoMensajeria`, `RepositorioPagosYBoletas` ya existan en el código (creados en CU-05 T-01..T-07). Si CU-05 aún no se ha implementado, esas tareas deben crear los artefactos faltantes o esperar a que CU-05 los entregue.

---

- [x] **T-01 — Dominio: método `cancelar()` en `Evento`**
  - Archivos: `src/backend/nucleo/dominio/evento.ts`, `src/backend/nucleo/dominio/errores.ts`
  - Agregar método `cancelar(): void` en la entidad `Evento` que valide la transición `publicado → cancelado`; lanzar `ErrorConflictoDominio` con mensaje diferenciado si el estado es `borrador` ("solo se pueden cancelar eventos en estado publicado") o `cancelado` ("el evento ya se encuentra cancelado").
  - Agregar `ErrorEventoNoCancelable` si se decide crear un error específico (opcional; `ErrorConflictoDominio` basta).
  - Escenarios: 1, 2, 3, 4, 5, 6, 7, 9
  - Depende de: —

- [x] **T-02 — Dominio: método `cancelar()` en `Reserva`**
  - Archivos: `src/backend/nucleo/dominio/reserva.ts`
  - Agregar método `cancelar(): void` que transicione de `vigente` o `pagada` a `cancelada`; si el estado ya es `vencida` o `cancelada`, no hacer nada (operación idempotente, sin error).
  - Escenarios: 2, 3, 4, 5
  - Depende de: —

- [x] **T-03 — Dominio: método `anular()` en `Boleta` y `marcarComoReembolsado()` en `Pago`**
  - Archivos: `src/backend/nucleo/dominio/boleta.ts`, `src/backend/nucleo/dominio/pago.ts`
  - En `Boleta`: agregar método `anular(): void` que transicione de `emitida` a `anulada`.
  - En `Pago`: agregar método `marcarComoReembolsado(): void` que transicione de `aprobado` a `reembolsado`.
  - **Nota:** estos archivos se crean en CU-05 T-01/T-02. Si aún no existen, esta tarea los crea con la estructura mínima necesaria para CU-09.
  - Escenarios: 3, 4, 10
  - Depende de: —

- [x] **T-04 — Puertos de salida: interfaces ISP para cancelación masiva en repositorios**
  - Archivos: `src/backend/nucleo/puertos/salida/repositorio-reservas.ts`, `src/backend/nucleo/puertos/salida/repositorio-pagos-y-boletas.ts`
  - En `repositorio-reservas.ts`: agregar interfaz `CancelacionMasivaReservas` con `obtenerReservasActivasPorEvento(eventoId)` y `cancelarReservasMasivamente(reservaIds)`. Extender `RepositorioReservas` con ella.
  - En `repositorio-pagos-y-boletas.ts`: agregar interfaz `ConsultaPagosYBoletasParaCancelacion` con `obtenerPagosAprobadosPorReservas(reservaIds)`, `obtenerBoletasEmitidasPorReservas(reservaIds)`, `marcarPagosComoReembolsados(pagoIds)` y `anularBoletasPorReservas(reservaIds)`.
  - **Nota:** `repositorio-pagos-y-boletas.ts` se crea en CU-05 T-04. Si aún no existe, esta tarea lo crea.
  - Escenarios: 2, 3, 4, 5
  - Depende de: T-02, T-03

- [x] **T-05 — Puerto de entrada: `cancelarEvento` en `PuertoGestionEventos` con DTOs**
  - Archivos: `src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts`
  - Agregar `cancelarEvento(comando: CancelarEventoEntradaDTO): Promise<CancelarEventoSalidaDTO>` a la interfaz `PuertoGestionEventos`.
  - Definir `CancelarEventoEntradaDTO` (`eventoId: number | string`) y `CancelarEventoSalidaDTO` (`id`, `nombre`, `estado`, `reservasCanceladas`, `reembolsosEjecutados`, `notificacionesEnviadas`).
  - Escenarios: todos
  - Depende de: T-01

- [x] **T-06 — Puertos de salida: `reembolsar` en `PuertoPasarelaPago` y `enviarNotificacionCancelacionEvento` en `PuertoMensajeria`**
  - Archivos: `src/backend/nucleo/puertos/salida/puerto-pasarela-pago.ts`, `src/backend/nucleo/puertos/salida/puerto-mensajeria.ts`
  - En `PuertoPasarelaPago`: agregar `reembolsar(solicitud: SolicitudReembolso): Promise<ResultadoReembolso>` con tipos `SolicitudReembolso` (`pasarelaId`, `referenciaExterna`, `montoCOP`) y `ResultadoReembolso` (`exito`, `mensaje`).
  - En `PuertoMensajeria`: agregar `enviarNotificacionCancelacionEvento(notificacion: NotificacionCancelacion): Promise<void>` con tipo `NotificacionCancelacion` (datos del evento, reserva, comprador, si hubo reembolso y monto).
  - **Nota:** estos puertos se crean en CU-05 T-03/T-04. Si aún no existen, esta tarea los crea con la firma mínima.
  - Escenarios: 3, 4, 10, 11
  - Depende de: —

- [x] **T-07 — Caso de uso: `cancelarEvento` en `GestionEventosUseCase`**
  - Archivos: `src/backend/nucleo/casos-uso/gestion-eventos.ts`
  - Implementar `cancelarEvento` con la lógica transaccional descrita en `plan.md` sección "Flujo":
    1. Abrir transacción, bloquear evento con `SELECT ... FOR UPDATE`, ejecutar `evento.cancelar()`.
    2. Obtener reservas activas (`vigente` / `pagada`), separar en dos listas.
    3. Para reservas pagadas: obtener pagos `aprobado` y boletas `emitida`.
    4. Actualizar evento a `cancelado`, cancelar masivamente reservas, anular boletas, marcar pagos como `reembolsado`. COMMIT.
    5. Fuera de transacción: reembolsar cada pago por su `pasarelaId` original (mapa de pasarelas).
    6. Fuera de transacción: notificar a compradores de reservas que eran `vigente` o `pagada`.
  - Ampliar `DependenciasGestionEventos` con `RepositorioReservas` (cancelación masiva), `RepositorioPagosYBoletas`, mapa de pasarelas y `PuertoMensajeria`.
  - Los pagos `pendiente` se dejan intactos para CU-06.
  - Escenarios: todos (1–12)
  - Depende de: T-01, T-02, T-03, T-04, T-05, T-06

- [x] **T-08 — Adaptador persistencia: queries de cancelación masiva en repositorios Postgres**
  - Archivos: `src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts`, `src/backend/adaptadores/salida/persistencia-postgres/repositorio-pagos-y-boletas-postgres.ts`
  - En `repositorio-reservas-postgres.ts`: implementar `obtenerReservasActivasPorEvento` con `SELECT ... FROM reservas WHERE evento_id = $1 AND estado IN ('vigente', 'pagada') FOR UPDATE` y `cancelarReservasMasivamente` con `UPDATE reservas SET estado = 'cancelada' WHERE id = ANY($1::int[])`.
  - En `repositorio-pagos-y-boletas-postgres.ts`: implementar `obtenerPagosAprobadosPorReservas`, `obtenerBoletasEmitidasPorReservas`, `marcarPagosComoReembolsados` y `anularBoletasPorReservas` con SQL parametrizado y `ANY($1::int[])`.
  - **Nota:** `repositorio-pagos-y-boletas-postgres.ts` se crea en CU-05 T-07. Si aún no existe, esta tarea lo crea.
  - Escenarios: 2, 3, 4, 5, 9
  - Depende de: T-04

- [x] **T-09 — Adaptadores pasarela y mensajería: `reembolsar` y `enviarNotificacionCancelacionEvento`**
  - Archivos: `src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-a.ts`, `src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-b.ts`, `src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-consola.ts`, `src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-archivo.ts`
  - Implementar `reembolsar(solicitud)` en ambas pasarelas simuladas (log en stdout / éxito determinista).
  - Implementar `enviarNotificacionCancelacionEvento(notificacion)` en ambos adaptadores de mensajería (consola y archivo).
  - **Nota:** estos adaptadores se crean en CU-05 T-05/T-06. Si aún no existen, esta tarea los crea con la estructura base.
  - Escenarios: 3, 10, 11
  - Depende de: T-06

- [x] **T-10 — Composición: inyectar dependencias de cancelación en el contenedor**
  - Archivos: `src/backend/configuracion/contenedor.ts`
  - Inyectar en `GestionEventosUseCase`: `RepositorioReservas` (cancelación masiva), `RepositorioPagosYBoletas`, mapa `Map<string, PuertoPasarelaPago>` indexado por `pasarelaId` (construido a partir de los adaptadores configurados por `.env`), y `PuertoMensajeria`.
  - Escenarios: 11 (EAC-01), 12 (EAC-03)
  - Depende de: T-07, T-08, T-09

- [x] **T-11 — Adaptador HTTP: endpoint `POST /api/organizador/eventos/:eventoId/cancelar`**
  - Archivos: `src/backend/adaptadores/entrada/http/controlador-organizador.ts`, `src/backend/adaptadores/entrada/http/rutas-organizador.ts` (si existe separado)
  - Registrar ruta `POST /api/organizador/eventos/:eventoId/cancelar` en Fastify con JSON-schema de request (params: `eventoId` numérico) y response.
  - Invocar `PuertoGestionEventos.cancelarEvento({ eventoId })`.
  - Mapear errores: `ErrorEventoNoEncontrado` → 404, `ErrorConflictoDominio` → 409, éxito → 200 con DTO.
  - Escenarios: todos (1–12)
  - Depende de: T-05, T-10

- [x] **T-12 — Frontend: botón "Cancelar evento" en `PaginaOrganizador`**
  - Archivos: `src/frontend/src/servicios/api.ts`, `src/frontend/src/paginas/PaginaOrganizador.tsx`
  - En `api.ts`: agregar `cancelarEvento(eventoId: number): Promise<CancelarEventoSalidaDTO>` hacia `POST /api/organizador/eventos/:eventoId/cancelar`.
  - En `PaginaOrganizador.tsx`: mostrar botón "Cancelar evento" solo cuando `estado === 'publicado'`; al hacer clic abrir diálogo de confirmación; en caso afirmativo invocar `cancelarEvento(id)`, mostrar resumen (reservas canceladas, reembolsos ejecutados) y recargar la lista.
  - Escenarios: 1, 6, 7
  - Depende de: T-11

- [x] **T-13 — Validación manual escenario por escenario**
  - Archivos: `specs/009-cancelar-evento/validacion.md`
  - Ejecutar cada uno de los 12 escenarios de `spec.md` contra la aplicación levantada con la base de datos local y registrar evidencia (capturas, logs de consola, respuestas HTTP) en `validacion.md`.
  - Verificar RT-02 (`grep -r` imports prohibidos en `nucleo/`), RT-05 (`grep -r 'new Date\|Date.now'` en `nucleo/`), RT-03 (TSC sin errores).
  - Escenarios: todos (1–12)
  - Depende de: T-12

---

- [x] **T-14 — Corrección: no barrer ni notificar reservas 'vigente' ya vencidas sin tocar (hallazgo de auditoría previa a la sustentación)**
  - Archivos: `src/backend/nucleo/casos-uso/gestion-eventos.ts`, `specs/009-cancelar-evento/spec.md`, `specs/009-cancelar-evento/validacion.md`
  - `obtenerReservasActivasPorEvento` selecciona por `estado IN ('vigente','pagada')` sin comparar `expiraEn` contra el reloj, a diferencia de `contarBoletasOcupadasEnLocalidad` (CU-06) y `vencerReservasExpiradasPorEvento` (CU-04), que sí tratan una reserva `vigente` ya vencida como inactiva. Esto hacía que `cancelarEvento` pudiera cancelar y notificar reservas que, en los hechos, ya habían vencido.
  - Corrección: `cancelarEvento` invoca `this.repositorioReservas.vencerReservasExpiradasPorEvento(eventoId, ahora)` (puerto ya existente en `EscrituraReservas`, sin cambios de firma) inmediatamente después de `evento.cancelar()` y antes de `obtenerReservasActivasPorEvento`, de modo que toda reserva `vigente` con `expiraEn <= ahora` pase primero a `vencida` y quede fuera del barrido de cancelación/notificación.
  - Nuevo escenario agregado a `spec.md` para cubrir el caso y revalidación arquitectónica (RT-02, RT-05, `npm run typecheck`, `npm run build`).
  - Escenarios: 13 (nuevo)
  - Depende de: T-07
