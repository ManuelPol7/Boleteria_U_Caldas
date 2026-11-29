# Plan: 004 Reservar boletas

## Decisiones que aplican

- **ADR-001 / RT-01 / RT-02 / PA-01:** Arquitectura Hexagonal (Puertos y Adaptadores). `src/backend/nucleo/` (`dominio/`, `puertos/`, `casos-uso/`) no importa adaptadores, configuración, Fastify, `pg` ni ninguna librería externa al lenguaje.
- **ADR-002 / RT-07:** Backend sobre Node.js LTS con TypeScript estricto. Fastify queda estrictamente confinado a `src/backend/adaptadores/entrada/http/`.
- **ADR-003 / RT-06:** Frontend SPA en React + Vite + TypeScript. La reserva se realiza desde la interfaz del comprador en la ruta `/` de `src/frontend/`.
- **ADR-004 / RT-04 / PA-02:** Persistencia real en PostgreSQL local nativo (sin Docker) con `pg`, SQL parametrizado y *Data Mappers* explícitos en `src/backend/adaptadores/salida/persistencia-postgres/`.
- **ADR-005 / PA-04 / PA-06 / RT-05 / EAC-02 / EAC-03:** Concurrencia y cupo atómico con bloqueo pesimista `SELECT ... FOR UPDATE` en orden canónico `evento → localidades → reservas`. El tiempo se obtiene exclusivamente de `PuertoReloj` (`ahora()`). Las reservas vencidas (`expiraEn <= reloj.ahora()`) liberan cupo sin tareas programadas (`cron`).
- **ADR-006 / RT-03 / EAC-05 / PA-03 / S-02 / S-10:** El puerto secundario `PuertoSIA` aísla al núcleo de tipos externos (0 esquemas externos importados en `nucleo/`). El consentimiento de datos personales Ley 1581 (`S-10`, `RN-04`) es obligatorio para completar la reserva. Todo el ensamblaje se define en `configuracion/contenedor.ts`.

## Componentes

### Recorrido vertical completo

- `src/backend/nucleo/dominio/`
  - Entidad `Comprador`: documento, correo, celular, tipoPublico (`ESTUDIANTE`, `EGRESADO`, `AMBOS`, `EXTERNO`) y `consentimientoDatos: boolean`.
  - Entidad `Reserva`: código único, identificador del comprador, localidad, cantidad (1..4), valorTotalCOP, descuentoAplicadoCOP, fechaCreacion, expiraEn y estado (`vigente`, `pagada`, `vencida`, `cancelada`).
  - Entidades `Evento` y `Localidad`: reglas de cierre de venta (`fechaHoraActual >= horaInicio`), estado `publicado`, aforo y cálculo de cupo disponible.
  - Reglas de negocio: máximo 4 boletas acumuladas por evento (reservas vigentes + boletas pagadas), máximo 1 boleta con descuento por evento y cálculo de tarifas (50 % estudiante/ambos, 30 % egresado, 0 % externo).

- `src/backend/nucleo/puertos/entrada/`
  - Puerto primario `PuertoReservarBoletas`: contrato `reservar(dto: ComandoReservarBoletas): Promise<ResultadoReservaDTO>`.
  - DTO de entrada: `eventoId`, `localidadId`, `documento`, `correo`, `celular`, `cantidadBoletas` y `consentimientoDatos`.
  - DTO de salida: `codigoReserva`, `valorTotalCOP`, `descuentoAplicadoCOP`, `expiraEn`, `cantidadBoletas`, `localidadId`.

- `src/backend/nucleo/puertos/salida/`
  - `RepositorioEventos`: consulta y bloqueo del evento y sus localidades.
  - `RepositorioReservas`: consulta de boletas acumuladas del comprador en el evento, reservas vigentes, liberación/vencimiento atómico de reservas expiradas e inserción de la nueva reserva.
  - `GestorTransacciones`: ejecución atómica en PostgreSQL con control transaccional sin exponer dependencias de `pg`.
  - `PuertoSIA`: consulta de condición académica devolviendo el tipo de público del dominio.
  - `PuertoReloj`: obtención de la fecha/hora actual del sistema o controlable (`ahora(): Date`).

- `src/backend/nucleo/casos-uso/reservar-boletas.ts`
  - Implementación de `ReservarBoletasUseCase`.
  - Orquestación: consulta SIA previa → inicio de transacción con `GestorTransacciones` → bloqueo pesimista en orden canónico (`evento → localidades → reservas`) → verificación de cierre de venta y estado `publicado` → liberación de reservas expiradas → cálculo de cupo disponible y validación de tope de 4 boletas por comprador → liquidación de valores y descuento → inserción/actualización de `Comprador` e inserción de `Reserva` → confirmación de transacción (COMMIT).

- `src/backend/adaptadores/entrada/http/controlador-comprador.ts`
  - Endpoint `POST /reservas` con validación de esquema JSON en Fastify.
  - Mapeo de respuestas: `201 Created` con el detalle de la reserva o códigos de error HTTP adecuados (`400 Bad Request` por validación/consentimiento, `409 Conflict` por falta de cupo, límite de boletas excedido o venta cerrada).

- `src/backend/adaptadores/salida/persistencia-postgres/`
  - Consultas SQL parametrizadas para eventos, localidades y reservas.
  - Bloqueo `SELECT ... FOR UPDATE` en orden canónico y consultas atómicas de cupo y acumulación del comprador.
  - Inserción y persistencia en las tablas `compradores` y `reservas`.

- `src/backend/adaptadores/salida/sia/`
  - `AdaptadorSIASimulado`: consulta por documento en el catálogo simulado de estudiantes y egresados (`datos-semilla`), traduciendo la respuesta a `TipoPublico` de dominio.

- `src/backend/adaptadores/salida/reloj/`
  - `AdaptadorRelojSistema` / `AdaptadorRelojControlable`: lectura del reloj para la fecha de creación y cálculo de `expiraEn = ahora + 10 minutos`.

- `src/backend/configuracion/contenedor.ts`
  - Inyección y ensamblaje de `ReservarBoletasUseCase` con los repositorios y adaptadores correspondientes.

- `src/frontend/` (Ruta `/`)
  - Formulario de reserva en la SPA React para el comprador: selección de localidad, cantidad (1..4), captura de datos personales (`documento`, `correo`, `celular`), checkbox obligatorio de autorización Ley 1581.
  - Visualización del desglose económico en COP (valor total y descuento aplicado), código de reserva y temporizador/plazo de 10 minutos de expiración.

## Flujo

Siguiendo el diseño establecido en `docs/diagramas/secuencias/cu04-reservar-boletas.puml`:

1. **Entrada de usuario (Frontend):** El comprador diligencia documento, correo, celular, confirma la casilla de consentimiento Ley 1581 (`S-10`), selecciona localidad y cantidad (1..4) en la SPA y envía la solicitud a `POST /reservas`.
2. **Validación y consulta SIA:** El controlador Fastify valida los campos de entrada y el caso de uso consulta `PuertoSIA.consultarVinculo(documento)` obteniendo el vínculo universitario.
3. **Inicio de transacción ACID y bloqueo canónico:**
   - Se abre transacción en PostgreSQL mediante `GestorTransacciones`.
   - Se ejecuta `SELECT ... FOR UPDATE` sobre el evento y la localidad seleccionada (`ADR-005`).
4. **Verificaciones de vigencia y cupo:**
   - Se consulta `PuertoReloj.ahora()`.
   - Si el evento no está publicado o `fechaHoraActual >= evento.horaInicio`, se hace ROLLBACK y se responde `409 Venta cerrada`.
   - Se evalúan las reservas vigentes; aquellas con `expiraEn <= fechaHoraActual` se consideran vencidas liberando el cupo.
   - Se verifica que `cupoDisponible >= cantidad` y que `totalCompradorEvento + cantidad <= 4`. Si alguna falla, se hace ROLLBACK y se responde `409 Conflicto`.
5. **Cálculo de tarifas y persistencia:**
   - Si el comprador no ha recibido descuento previo en el evento (reservas vigentes o pagadas), se descuenta 50 % (estudiante o ambos) o 30 % (egresado) a máximo 1 boleta.
   - Se guarda o actualiza el registro de `Comprador` y se inserta la `Reserva` con estado `vigente` y `expiraEn = ahora + 10 minutos`.
   - Se confirma la transacción (COMMIT).
6. **Respuesta al Comprador:** Se retorna `201 Created` con el código de reserva, desglose en COP y plazo de expiración, mostrándolo en la SPA React.

## Fuera de alcance

- Pago de la reserva, pasarelas de pago y generación de códigos y QR de boletas (objeto de `CU-05`).
- Confirmación tardía de pagos asíncronos y reembolsos automáticos (objeto de `CU-06`).
- Consulta posterior de la reserva para reintento de pago (objeto de `CU-07`).
- Creación, edición, publicación y cancelación de eventos por parte del organizador (`CU-01`, `CU-02`, `CU-09`).
