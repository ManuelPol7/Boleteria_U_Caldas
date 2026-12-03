# Plan: 006 Procesar confirmación asíncrona de pago

## Decisiones que aplican

- **ADR-001 — Arquitectura Hexagonal (`RT-01`, `RT-02`, `PA-01`):** `src/backend/nucleo/` (`dominio/`, `puertos/`, `casos-uso/`) mantiene cero dependencias hacia `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode`, `node:crypto` o `node:fs`.
- **ADR-002 — Backend sobre Node.js LTS con TypeScript estricto y Fastify (`RT-02`, `RT-07`, `RT-08`, `RT-09`):** contratos expresados como `interface` de TypeScript (`strict: true`), controlador de webhook aislado en `src/backend/adaptadores/entrada/http/controlador-webhook.ts` y generación criptográfica de códigos y QR encapsulada detrás de puertos secundarios.
- **ADR-003 — Frontend SPA en React + Vite + TypeScript (`RT-06`, `OB-01`, `S-01`, `S-03`):** controles reales en `src/frontend/` para disparar la confirmación asíncrona simulada (`aprobado` o `rechazado`) en cualquier modo de reloj (`sistema` o `controlable`), integrados con `BarraRelojDemo.tsx` y con la vista de pago/estado de la reserva para evidenciar en vivo emisión de boletas con QR, desbloqueo de reintentos y reembolsos automáticos.
- **ADR-004 — Persistencia en PostgreSQL local nativo (`RT-04`, `RT-08`, `PA-02`):** persistencia transaccional real sobre las tablas `eventos`, `localidades`, `compradores`, `reservas`, `pagos` y `boletas` mediante `pg`, SQL parametrizado, *Data Mappers* explícitos y unicidad de `(pasarela_id, referencia_externa)` y `codigo_unico`.
- **ADR-005 — Concurrencia con `SELECT ... FOR UPDATE` y tiempo como puerto `PuertoReloj` (`PA-04`, `PA-06`, `RT-05`, `EAC-02`, `EAC-03`, `EAC-06`):** bloqueo pesimista por fila en orden canónico estricto `evento → localidades → reservas` (y el `pago` asociado) evaluando vencimiento (`expiraEn <= reloj.ahora()`) y cierre de venta (`reloj.ahora() >= horaInicio`) exclusivamente mediante `PuertoReloj`, y liberando el bloqueo en PostgreSQL (`COMMIT`) **antes** de invocar adaptadores externos de reembolso o mensajería.
- **ADR-006 — Puertos de dominio, enrutamiento por `pasarelaId` y composición por `.env` (`OB-03`, `OB-05`, `RT-03`, `EAC-01`, `PA-03`, `PA-05`, `RN-05`, `S-01`, `S-05`, `S-09`):** `ControladorWebhookPasarela` traduce la notificación asíncrona al puerto primario `PuertoConfirmarPagoAsincrono`; el catálogo de pasarelas en `adaptadores/salida/pasarelas/` resuelve reembolsos contra el `pasarelaId` original registrado en el `Pago` (`pasarela_a` o `pasarela_b`) aun si `PASARELA_ACTIVA` cambió en `.env`, manteniendo `0` archivos modificados en `nucleo/` al rotar `PASARELA_ACTIVA` o `MENSAJERIA_ACTIVA`.
- **Vistas de referencia:** [contexto.md](../../docs/contexto.md), [01-logica.md](../../docs/vistas/01-logica.md), [02-procesos.md](../../docs/vistas/02-procesos.md), [03-desarrollo.md](../../docs/vistas/03-desarrollo.md), [04-fisica.md](../../docs/vistas/04-fisica.md) y secuencia [cu06-confirmar-pago-tardio.puml](../../docs/diagramas/secuencias/cu06-confirmar-pago-tardio.puml).

## Componentes

Recorrido vertical completo reutilizando la base construida y planificada en `CU-01`..`CU-05` y respetando estrictamente el catálogo de [03-desarrollo.md](../../docs/vistas/03-desarrollo.md):

### 1. Núcleo — Dominio (`src/backend/nucleo/dominio/` — cero imports externos)
- `src/backend/nucleo/dominio/pago.ts`: ampliación sobre la entidad `Pago` (`CU-05`) con verificación de pertenencia a `pasarelaId`, detección de pago ya resuelto (`estado !== 'pendiente'`) para atención idempotente y transiciones controladas `aprobar()`, `rechazar()` y `marcarReembolsado()` (soportando la cadena `pendiente → aprobado → reembolsado` definida en `01-logica.md`).
- `src/backend/nucleo/dominio/reserva.ts`: ampliación sobre `Reserva` con transiciones explícitas para confirmación asíncrona: `marcarComoVencida()`, preservación de `'cancelada'` cuando el evento fue cancelado (`CU-09`) y evaluación de elegibilidad para reactivar una reserva `'vencida'` a `'pagada'` verificando evento `'publicado'`, `ahora < horaInicio`, `cupoDisponible >= cantidadBoletas` y cumplimiento de los topes del comprador en el evento (`boletasAcumuladas + cantidadBoletas <= 4` y a lo sumo `1` boleta con descuento en el evento si `tieneDescuentoAplicado()`, `RN-02`, `OB-04`).
- `src/backend/nucleo/dominio/errores.ts`: incorporación de `ErrorPagoNoEncontrado` cuando no existe ningún pago registrado para la combinación `(pasarelaId, referenciaExterna)`.

### 2. Núcleo — Puertos (`src/backend/nucleo/puertos/`)
- **Entrada (`nucleo/puertos/entrada/`):**
  - `src/backend/nucleo/puertos/entrada/puerto-confirmar-pago-asincrono.ts`: interfaz `PuertoConfirmarPagoAsincrono` (`confirmarPagoAsincrono(comando: ConfirmarPagoAsincronoDTO): Promise<ResultadoConfirmacionAsincronaDTO>`) con DTO explícitos de entrada (`pasarelaId`, `referenciaExterna`, `estadoNotificado: 'aprobado' | 'rechazado'`) y de salida (`codigoReserva`, `pasarelaId`, `referenciaExterna`, `estadoPago`, `estadoReserva`, `idempotente: boolean`, `reembolsoEjecutado: boolean`, `motivoReembolso?: string`, `boletasEmitidas: BoletaEmitidaDTO[]`).
- **Salida (`nucleo/puertos/salida/` — segregados por ISP):**
  - `src/backend/nucleo/puertos/salida/puerto-pasarela-pago.ts`: adición de la operación de reembolso enrutada por medio original (`solicitarReembolso(solicitud: SolicitudReembolsoPasarela): Promise<void>` recibiendo `pasarelaId`, `referenciaExterna` y `montoCOP`, `S-09`, `ADR-006`).
  - `src/backend/nucleo/puertos/salida/puerto-mensajeria.ts`: adición de `enviarNotificacionReembolso(notificacion: NotificacionReembolsoDTO): Promise<void>` junto al envío de boletas con QR de `CU-05`.
  - `src/backend/nucleo/puertos/salida/repositorio-pagos-y-boletas.ts` y `src/backend/nucleo/puertos/salida/repositorio-reservas.ts`: contratos transaccionales para localizar el pago por `(pasarelaId, referenciaExterna)`, bloquear en orden canónico `Evento → Localidad → Reserva → Pago`, consultar cupo ocupado activo en la localidad y resumen acumulado del comprador en el evento, y persistir la confirmación (`Pago = 'aprobado'`, `Reserva = 'pagada'`, `Boleta[]` en `'emitida'`) o el rechazo / reembolso (`Pago = 'rechazado' | 'reembolsado'`, `Reserva = 'vigente' | 'vencida' | 'cancelada'`). *(Se reutilizan sin cambios `puerto-reloj.ts`, `gestor-transacciones.ts`, `repositorio-eventos.ts` y `puerto-generador-qr.ts`).*

### 3. Núcleo — Caso de uso (`src/backend/nucleo/casos-uso/`)
- `src/backend/nucleo/casos-uso/confirmar-pago-asincrono.ts`: clase `ConfirmarPagoAsincronoUseCase` que implementa `PuertoConfirmarPagoAsincrono`.
  - Ejecuta la verificación transaccional con bloqueo canónico y `PuertoReloj.ahora()`, resuelve de manera idempotente notificaciones repetidas sobre pagos que ya no están en `'pendiente'`, emite códigos únicos y boletas cuando el pago aprobado es válido (en plazo o tardío con cupo y dentro de los topes del comprador antes de `horaInicio`), o transiciona `pendiente → aprobado → reembolsado` liberando el bloqueo en BD antes de ejecutar el reembolso en `PuertoPasarelaPago` y la notificación en `PuertoMensajeria`.

### 4. Adaptadores de salida (`src/backend/adaptadores/salida/`)
- **Persistencia PostgreSQL (`adaptadores/salida/persistencia-postgres/`):**
  - `src/backend/adaptadores/salida/persistencia-postgres/esquema.sql`: restricción/índice único sobre `(pasarela_id, referencia_externa)` (cuando `referencia_externa IS NOT NULL`) en `pagos` para búsquedas deterministas de webhooks e integridad de referencias por pasarela.
  - `src/backend/adaptadores/salida/persistencia-postgres/repositorio-pagos-y-boletas-postgres.ts`, `src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts` y `src/backend/adaptadores/salida/persistencia-postgres/mapeador-pago-boleta.ts`: consultas SQL parametrizadas con `SELECT ... FOR UPDATE` siguiendo estrictamente el orden `eventos → localidades → reservas → pagos` (`ADR-005`), lectura de boletas ya emitidas para respuestas idempotentes y actualización atómica de estados de `Pago`, `Reserva` y `Boleta[]`.
- **Pasarelas simuladas y catálogo de enrutamiento (`adaptadores/salida/pasarelas/`):**
  - `src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-a.ts` (`pasarela_a`), `src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-b.ts` (`pasarela_b`) y `src/backend/adaptadores/salida/pasarelas/catalogo-pasarelas.ts` (`03-desarrollo.md` línea 27): implementación del reembolso simulado en cada adaptador y enrutador que delega `iniciarCobro` en la pasarela activa de `.env` pero resuelve `solicitarReembolso` buscando en el catálogo el adaptador cuyo identificador coincida con `pago.pasarelaId` (`S-09`, `EAC-01`, `ADR-006`).
- **Mensajería simulada (`adaptadores/salida/mensajeria/`):**
  - `src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-consola.ts` y `src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-archivo.ts`: implementación de `enviarNotificacionReembolso(...)` registrando destinatario, código de reserva, monto reembolsado en COP, `pasarelaId` y motivo en consola (`stdout`) o en archivo `.log` según `MENSAJERIA_ACTIVA`.
- **Códigos seguros y QR (`adaptadores/salida/qr/`):**
  - Reutilización de `src/backend/adaptadores/salida/qr/adaptador-generador-boleta-qr.ts` (`CU-05`) para códigos de 128 bits de entropía (`node:crypto`) e imágenes QR deterministas (`qrcode`).

### 5. Adaptador de entrada HTTP y composición (`src/backend/adaptadores/entrada/http/` y `configuracion/`)
- `src/backend/adaptadores/entrada/http/controlador-webhook.ts`: clase `ControladorWebhookPasarela` que registra `POST /api/webhooks/pagos/:pasarelaId`, valida esquema de entrada (`referenciaExterna` no vacía y `estado` en `'aprobado' | 'rechazado'`), invoca `PuertoConfirmarPagoAsincrono` y devuelve `200 OK` con el resultado (nueva resolución o recepción idempotente), `400 Bad Request` ante datos inválidos y `404 Not Found` ante `(pasarelaId, referenciaExterna)` inexistente.
- `src/backend/adaptadores/entrada/http/traductor-errores-http.ts`: adición del mapeo `['ErrorPagoNoEncontrado', 404]`.
- `src/backend/configuracion/contenedor.ts`: registro de `AdaptadorPasarelaA` y `AdaptadorPasarelaB` en `CatalogoPasarelas` junto con la selección de `PASARELA_ACTIVA` y `MENSAJERIA_ACTIVA` desde `.env`, cableado de `ConfirmarPagoAsincronoUseCase` y registro de `ControladorWebhookPasarela` en la instancia de Fastify.

### 6. Frontend SPA (`src/frontend/` — React + Vite + TypeScript)
- `src/frontend/src/servicios/api.ts`: cliente HTTP `confirmarPagoAsincronoWebhook(pasarelaId, referenciaExterna, estado)` hacia `POST /api/webhooks/pagos/:pasarelaId`.
- `src/frontend/src/componentes/SimuladorWebhookDemo.tsx`, `src/frontend/src/paginas/PagarReserva.tsx` y `src/frontend/src/App.tsx`: control de demostración disponible tanto con `MODO_RELOJ=sistema` como con `MODO_RELOJ=controlable`, accesible directamente sobre cualquier reserva con pago `'pendiente'` en `PagarReserva.tsx` (precargando su `pasarelaId` y `referenciaExterna` para disparar `'aprobado'` o `'rechazado'` en un clic) y como panel rápido de simulación por referencia/pasarela, actualizando de inmediato en pantalla el estado del pago, de la reserva, el desbloqueo del botón de reintento, las boletas emitidas con QR o el aviso de reembolso automático.

## Flujo

Basado en el diagrama de secuencia [cu06-confirmar-pago-tardio.puml](../../docs/diagramas/secuencias/cu06-confirmar-pago-tardio.puml) y los escenarios resueltos en [spec.md](spec.md):

1. **Recepción de la notificación asíncrona:** la pasarela externa o el `SimuladorWebhookDemo` de la SPA envía `POST /api/webhooks/pagos/:pasarelaId` con `{ referenciaExterna, estado: 'aprobado' | 'rechazado' }`. `ControladorWebhookPasarela` valida el cuerpo e invoca `ConfirmarPagoAsincronoUseCase`.
2. **Transacción corta y bloqueo canónico (`ADR-005`):** el caso de uso abre una transacción en PostgreSQL mediante `GestorTransacciones`:
   - Busca el pago asociado a `(pasarelaId, referenciaExterna)`. Si no existe (o la referencia pertenece a otra pasarela), hace `ROLLBACK` y lanza `ErrorPagoNoEncontrado` (`404 Not Found`) dejando intactos los pagos existentes.
   - Adquiere bloqueo pesimista `SELECT ... FOR UPDATE` en orden canónico estricto `Evento → Localidad → Reserva → Pago` y consulta `fechaHoraActual = reloj.ahora()`.
3. **Verificación de idempotencia:** si `pago.estado !== 'pendiente'` (`'aprobado'`, `'rechazado'` o `'reembolsado'`), confirma la lectura sin modificar ningún estado, hace `COMMIT` y retorna `200 OK` (`idempotente: true`) sin reemitir boletas, duplicar reembolsos ni reenviar mensajes.
4. **Rama `estado === 'rechazado'`:**
   - Actualiza `Pago` a `'rechazado'`.
   - Si la reserva estaba `'cancelada'` (por cancelación previa del evento), conserva `Reserva = 'cancelada'`; si estaba `'vigente'` y `expiraEn <= fechaHoraActual`, pasa `Reserva` a `'vencida'` liberando cupo; si `expiraEn > fechaHoraActual` y el evento sigue `'publicado'`, conserva `Reserva = 'vigente'` desbloqueando nuevos intentos de pago dentro del plazo restante.
   - Ejecuta `COMMIT` y responde `200 OK`.
5. **Rama `estado === 'aprobado'`:**
   - Marca como `'vencida'` las reservas `'vigente'` del evento cuyo `expiraEn <= fechaHoraActual` (incluida la reserva actual si ya superó sus 10 minutos).
   - **Caso 5A — Emisión de boletas (en plazo o tardía elegible):** si `evento.estado === 'publicado'`, `fechaHoraActual < evento.horaInicio` y además (a) la reserva seguía `'vigente'` (`expiraEn > fechaHoraActual`), o (b) estaba `'vencida'` pero en la localidad `cupoDisponible >= reserva.cantidadBoletas` y el comprador no supera `4` boletas acumuladas ni `1` boleta con descuento en el evento:
     1. Genera `cantidadBoletas` códigos únicos de 128 bits con `PuertoGeneradorCodigo` (`EAC-04`).
     2. Actualiza `Pago = 'aprobado'`, `Reserva = 'pagada'`, inserta `Boleta[]` en estado `'emitida'` y ejecuta `COMMIT` liberando el bloqueo en PostgreSQL.
     3. Fuera de la transacción de BD, genera las imágenes QR deterministas con `PuertoGeneradorQR`, envía las boletas al comprador con `PuertoMensajeria.enviarBoletasEmitidas(...)` y responde `200 OK`.
   - **Caso 5B — Reembolso automático inmediato (`OB-05`, `RN-05`, `S-09`):** si el evento está `'cancelado'`, si `fechaHoraActual >= evento.horaInicio`, o si la reserva había vencido y no hay cupo suficiente en la localidad o reactivarla superaría el tope de `4` boletas o de `1` descuento del comprador en el evento:
     1. Dentro de la transacción corta: conserva `Reserva = 'cancelada'` (si el evento fue cancelado) o la deja en `'vencida'`, transiciona `Pago` (`pendiente → aprobado → reembolsado`) y ejecuta `COMMIT` liberando los locks en PostgreSQL (`ADR-005`).
     2. Fuera de la transacción de BD: invoca `PuertoPasarelaPago.solicitarReembolso({ pasarelaId: pago.pasarelaId, referenciaExterna: pago.referenciaExterna, montoCOP: pago.montoCOP })` (enrutado por `CatalogoPasarelas` al medio original aunque cambiara `.env`), notifica el reembolso y su motivo al comprador mediante `PuertoMensajeria.enviarNotificacionReembolso(...)` y responde `200 OK`.

## Fuera de alcance

- Consulta abierta posterior de reservas y descarga/visualización histórica de boletas mediante `documento` + código de reserva o correo (`CU-07`).
- Consulta administrativa de eventos, aforos y reservas por el organizador (`CU-08`).
- Flujo administrativo de cancelación masiva de un evento y anulación de boletas ya emitidas (`CU-09`).
- Firmas HMAC o comunicación por red real con pasarelas bancarias o servicios externos de mensajería (`vision.md` sección 3, `S-01`).
- Suite de pruebas automatizadas (`RT-08`, `DT-04`); la verificación se documentará escenario por escenario con evidencia real en `specs/006-confirmar-pago-asincrono/validacion.md`.
