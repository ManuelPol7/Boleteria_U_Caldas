# Plan: 004 Reservar boletas

## Decisiones que aplican

- **ADR-001 — Arquitectura Hexagonal (`RT-01`, `RT-02`, `PA-01`):** `src/backend/nucleo/` (`dominio/`, `puertos/`, `casos-uso/`) no importa nada de `adaptadores/`, `configuracion/`, `fastify`, `pg`, `node:crypto` ni librerías externas al lenguaje.
- **ADR-002 — Backend sobre Node.js LTS con TypeScript estricto y Fastify (`RT-02`, `RT-07`, `RT-08`):** contratos de puertos como `interface` de TypeScript (`strict: true`); Fastify queda estrictamente confinado a `src/backend/adaptadores/entrada/http/`.
- **ADR-003 — Frontend SPA en React + Vite + TypeScript (`RT-06`, `OB-01`, `RN-04`, `RN-05`, `S-03`, `S-10`):** formulario de reserva accesible desde las localidades habilitadas de `PaginaCartelera.tsx` (`/`), capturando `documento`, `correo`, `celular` y casilla obligatoria Ley 1581, y presentando el código de reserva, el desglose en COP y el plazo de expiración de 10 minutos.
- **ADR-004 — Persistencia en PostgreSQL local nativo (`RT-04`, `RT-08`, `PA-02`):** almacenamiento real sobre las tablas `compradores` y `reservas` en PostgreSQL mediante `pg`, SQL parametrizado (`$1, $2...`) y *Data Mappers* explícitos, sin repositorios en memoria.
- **ADR-005 — Concurrencia con `SELECT ... FOR UPDATE` y tiempo como puerto `PuertoReloj` (`PA-04`, `PA-06`, `RT-05`, `EAC-02`, `EAC-03`):** reutiliza `PuertoReloj` (`AdaptadorRelojSistema` / `AdaptadorRelojControlable`) y `GestorTransacciones` construidos en `CU-01`. Bloqueo pesimista corto en orden canónico `evento → localidades → reservas`, prohibición total de `new Date()` y `Date.now()` en `nucleo/`, y liberación inmediata de reservas con `expiraEn <= reloj.ahora()` sin procesos `cron`.
- **ADR-006 — Integración con SIA y composición por `.env` (`RT-03`, `EAC-05`, `PA-03`, `PA-05`, `S-02`, `S-10`):** `PuertoSIA` desacopla al núcleo del formato externo del SIA (`0` esquemas del SIA en `nucleo/`), y `ContenedorComposicion` (`configuracion/contenedor.ts`) ensambla todas las dependencias.
- **Vistas de referencia:** [contexto.md](../../docs/contexto.md), [01-logica.md](../../docs/vistas/01-logica.md), [02-procesos.md](../../docs/vistas/02-procesos.md), [03-desarrollo.md](../../docs/vistas/03-desarrollo.md), [04-fisica.md](../../docs/vistas/04-fisica.md) y secuencia [cu04-reservar-boletas.puml](../../docs/diagramas/secuencias/cu04-reservar-boletas.puml).

## Componentes

Recorrido vertical completo reutilizando la infraestructura ya creada en `CU-01`..`CU-03` (`PuertoReloj`, `GestorTransacciones`, `AdaptadorReloj*`, `GestorTransaccionesPostgres`, `BarraRelojDemo`) y creando o ampliando únicamente lo propio de `CU-04` según [03-desarrollo.md](../../docs/vistas/03-desarrollo.md):

### 1. Núcleo — Dominio (`src/backend/nucleo/dominio/` — cero imports externos)
- `src/backend/nucleo/dominio/comprador.ts` y `src/backend/nucleo/dominio/errores.ts`: entidad `Comprador` (`documento`, `correo`, `celular`, `tipoPublico`: `'ESTUDIANTE' | 'EGRESADO' | 'AMBOS' | 'EXTERNO'`, `consentimientoDatos: boolean`), validando formato de contacto no vacío/válido y autorización obligatoria Ley 1581 (`consentimientoDatos === true`, `RN-04`, `S-10`).
- `src/backend/nucleo/dominio/reserva.ts`: entidad `Reserva` y tipo `EstadoReserva` (`'vigente' | 'pagada' | 'vencida' | 'cancelada'`), validando cantidad entre `1` y `4` boletas, cálculo exacto de `expiraEn = fechaCreacion + 10 minutos` (recibiendo `ahora: Date` desde el caso de uso) y liquidación entera en COP (`50 %` para `ESTUDIANTE` o `AMBOS`, `30 %` para `EGRESADO`, `0 %` para `EXTERNO`, aplicado sobre máximo `1` boleta cuando el comprador aún no usó beneficio en el evento).
- `src/backend/nucleo/dominio/evento.ts`: ampliación sobre los métodos de `CU-01`..`CU-03` (`estaVentaCerrada` en `Evento` y `calcularCupoDisponible` en `Localidad` ya existen desde `CU-03`) para validar estado `'publicado'`, tope máximo acumulado de `4` boletas por comprador en el evento (reservas vigentes + boletas pagadas) y elegibilidad de máximo `1` boleta con descuento por comprador y evento.

### 2. Núcleo — Puertos (`src/backend/nucleo/puertos/`)
- **Entrada (`nucleo/puertos/entrada/`):**
  - `src/backend/nucleo/puertos/entrada/puerto-reservar-boletas.ts`: interfaz `PuertoReservarBoletas` con `reservarBoletas(comando: ReservarBoletasEntradaDTO): Promise<ReservaCreadaSalidaDTO>` y sus DTO explícitos (`eventoId`, `localidadId`, `documento`, `correo`, `celular`, `cantidadBoletas`, `consentimientoDatos` → `codigo`, `eventoId`, `localidadId`, `cantidadBoletas`, `valorTotalCOP`, `descuentoAplicadoCOP`, `fechaCreacion`, `expiraEn`, `estado`).
- **Salida (`nucleo/puertos/salida/`):**
  - `src/backend/nucleo/puertos/salida/puerto-sia.ts`: interfaz `PuertoSIA` (`consultarVinculoPorDocumento(documento: string): Promise<TipoPublico>`).
  - `src/backend/nucleo/puertos/salida/repositorio-eventos.ts`: ampliación con operación para obtener y bloquear en orden canónico (`SELECT ... FOR UPDATE`) el `Evento` y su `Localidad` dentro de la transacción activa.
  - `src/backend/nucleo/puertos/salida/repositorio-reservas.ts`: ampliación sobre el contrato iniciado en `CU-03` para vencer atómicamente reservas expiradas (`expiraEn <= ahora`), consultar ocupación de la localidad, consultar boletas/descuentos acumulados del comprador en el evento y persistir `Comprador` + `Reserva` asignando su `codigo` único. *(Se reutilizan sin cambios `puerto-reloj.ts` y `gestor-transacciones.ts` creados en `CU-01`).*

### 3. Núcleo — Caso de uso (`src/backend/nucleo/casos-uso/`)
- `src/backend/nucleo/casos-uso/reservar-boletas.ts`: clase `ReservarBoletasUseCase` que implementa `PuertoReservarBoletas` inyectando `PuertoSIA`, `RepositorioEventos`, `RepositorioReservas`, `GestorTransacciones` y `PuertoReloj`. Valida datos de `Comprador` y consentimiento Ley 1581 antes de tocar BD, consulta `PuertoSIA` fuera del lock de BD (`ADR-005`), y dentro de `GestorTransacciones` bloquea evento y localidad, consulta `reloj.ahora()`, verifica estado `'publicado'` y cierre de venta, vence reservas expiradas, valida cupo y tope de `4` boletas, calcula tarifa/descuento y persiste `Comprador` y `Reserva`.

### 4. Adaptadores de salida (`src/backend/adaptadores/salida/`)
- **SIA simulado (`adaptadores/salida/sia/`):**
  - `src/backend/adaptadores/salida/sia/datos-semilla-sia.ts` y `src/backend/adaptadores/salida/sia/adaptador-sia-simulado.ts`: `AdaptadorSIASimulado` que implementa `PuertoSIA` con registros semilla de estudiantes, egresados, doble vínculo y público externo (`RT-08`, `EAC-05`), traduciendo su estructura interna a `TipoPublico` del dominio.
- **Persistencia PostgreSQL (`adaptadores/salida/persistencia-postgres/`):**
  - `src/backend/adaptadores/salida/persistencia-postgres/esquema.sql`: asegura restricciones `UNIQUE`, claves foráneas e índices sobre `compradores` y `reservas` (creadas idempotentemente desde `CU-03`).
  - `src/backend/adaptadores/salida/persistencia-postgres/mapeador-comprador.ts` y `src/backend/adaptadores/salida/persistencia-postgres/mapeador-reserva.ts`: *Data Mappers* explícitos fila ↔ entidad.
  - `src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts` y `src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts`: bloqueo pesimista `SELECT ... FOR UPDATE` en orden canónico (`evento → localidad`), `UPDATE` de reservas vencidas (`estado = 'vigente' AND expira_en <= $1`), consultas agregadas parametrizadas, `UPSERT` de `compradores` e `INSERT` de `reservas` generando el `codigo` único (`RES-...` con `node:crypto` en el adaptador para mantener `nucleo/` libre de `node:*`, `RT-02`). *(Se reutilizan `gestor-transacciones-postgres.ts` y `adaptador-reloj-*` de `CU-01`).*

### 5. Adaptadores de entrada HTTP y composición (`src/backend/adaptadores/entrada/http/` y `configuracion/`)
- `src/backend/adaptadores/entrada/http/controlador-comprador.ts`: ampliación de `ControladorHTTPComprador` con la ruta `POST /api/reservas`, validando esquema JSON básico y traduciendo `ReservaCreadaSalidaDTO` a `201 Created` o errores de dominio a `400 Bad Request` (datos/consentimiento/rango `1..4`) y `409 Conflict` (evento no publicado, venta cerrada, sin cupo o tope de 4 boletas superado).
- `src/backend/configuracion/contenedor.ts`: ampliación de `ContenedorComposicion` para instanciar `AdaptadorSIASimulado` y `ReservarBoletasUseCase` e inyectarlos en `ControladorHTTPComprador`.

### 6. Frontend SPA (`src/frontend/` — React + Vite + TypeScript)
- `src/frontend/src/servicios/api.ts`: función tipada `crearReserva(...)` hacia `POST /api/reservas`.
- `src/frontend/src/paginas/PaginaCartelera.tsx`, `src/frontend/src/componentes/FormularioReserva.tsx`, `src/frontend/src/paginas/PaginaReserva.tsx` y `src/frontend/src/App.tsx`: conexión del botón **"Reservar"** en las localidades vigentes de la cartelera hacia el formulario de reserva (selección de localidad y cantidad `1..4`, campos `documento`, `correo`, `celular` y casilla obligatoria Ley 1581), mostrando al confirmar el `codigo` de reserva, `valorTotalCOP`, `descuentoAplicadoCOP` y la hora/plazo de expiración de 10 minutos, o los mensajes claros de rechazo.

## Flujo

Siguiendo el diagrama [cu04-reservar-boletas.puml](../../docs/diagramas/secuencias/cu04-reservar-boletas.puml):

1. **Captura en la SPA (`/`):** desde una localidad habilitada en `PaginaCartelera.tsx`, el Comprador abre el formulario de reserva, ingresa `documento`, `correo`, `celular`, marca la autorización Ley 1581 (`S-10`), elige entre `1` y `4` boletas y envía `POST /api/reservas`.
2. **Validación previa y consulta SIA fuera del lock:** `ControladorHTTPComprador` invoca `PuertoReservarBoletas.reservarBoletas(...)`. `ReservarBoletasUseCase` valida los datos del `Comprador` (incluyendo `consentimientoDatos === true` y cantidad `1..4`; si fallan, rechaza con `400` sin abrir transacción ni persistir datos personales) y consulta `PuertoSIA.consultarVinculoPorDocumento(documento)` antes de abrir el bloqueo en PostgreSQL (`ADR-005`).
3. **Transacción corta y bloqueo canónico (`GestorTransacciones`):** se abre transacción en PostgreSQL y `RepositorioEventosPostgres` ejecuta `SELECT ... FOR UPDATE` sobre la fila del `Evento` y luego sobre la `Localidad` solicitada.
4. **Evaluación temporal y de disponibilidad (`PuertoReloj`):**
   - Se obtiene `ahora = reloj.ahora()`.
   - Si el evento no está en estado `'publicado'` o `evento.estaVentaCerrada(ahora)` es verdadero, se ejecuta `ROLLBACK` y se responde `409 Conflict`.
   - `RepositorioReservasPostgres` marca como `'vencida'` toda reserva `'vigente'` con `expira_en <= ahora`, liberando su cupo al instante (`EAC-03`), y consulta las boletas ocupadas de la localidad más las boletas/descuentos acumulados del comprador en el evento.
   - Si `cupoDisponible < cantidadBoletas` o `acumuladoCompradorEvento + cantidadBoletas > 4`, se ejecuta `ROLLBACK` y se responde `409 Conflict` (`EAC-02`).
5. **Liquidación de tarifas y persistencia:** el dominio calcula `descuentoAplicadoCOP` (`50 %` o `30 %` sobre máximo `1` boleta si el comprador aún no usó beneficio en ese evento, o `0 COP` en caso contrario, `EAC-05`) y `valorTotalCOP`, fija `expiraEn = ahora + 10 min`, ejecuta `UPSERT` en `compradores`, inserta la `Reserva` en estado `'vigente'` con su `codigo` único generado en el adaptador y ejecuta `COMMIT`.
6. **Respuesta a la SPA:** `ControladorHTTPComprador` responde `201 Created` y la pantalla presenta al comprador el código único de reserva, el desglose económico en COP y el plazo de 10 minutos para proceder al pago.

## Fuera de alcance

- Cobro de la reserva en pasarelas simuladas, emisión de boletas con QR y envío por mensajería (`CU-05`).
- Confirmación asíncrona de pagos pendientes o tardíos y reembolsos automáticos (`CU-06`).
- Consulta posterior de reservas y boletas mediante `documento` + código/correo (`CU-07`).
- Creación, publicación, consulta administrativa y cancelación de eventos (`CU-01`, `CU-02`, `CU-08`, `CU-09`).
- Suite de pruebas automatizadas (`RT-08`, `DT-04`); la validación real se documentará en `specs/004-reservar-boletas/validacion.md`.
