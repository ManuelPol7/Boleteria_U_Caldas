# Plan: 005 Pagar una reserva

## Decisiones que aplican

- **ADR-001 — Arquitectura Hexagonal (`RT-01`, `RT-02`, `PA-01`):** `src/backend/nucleo/` (`dominio/`, `puertos/`, `casos-uso/`) no importa nada de `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode`, `node:crypto` ni `node:fs`.
- **ADR-002 — Backend sobre Node.js LTS con TypeScript estricto y Fastify (`RT-02`, `RT-07`, `RT-08`, `RT-09`):** puertos expresados como `interface` de TypeScript (`strict: true`); Fastify confinado a `src/backend/adaptadores/entrada/http/`; generación de códigos aleatorios (`node:crypto`) y QR (`qrcode`) encapsulada en adaptadores de salida.
- **ADR-003 — Frontend SPA en React + Vite + TypeScript (`RT-06`, `OB-01`, `RN-05`, `S-03`):** pantalla de pago en `src/frontend/` conectada al flujo de reserva en `/`, presentando el precio final exacto en COP antes de iniciar el cobro (Ley 1480, `RN-05`), reflejando los resultados `aprobado` (con boletas y QR), `rechazado` (habilitando reintento dentro de los 10 minutos) y `pendiente` (bloqueando nuevos intentos), e integrándose con `BarraRelojDemo.tsx` (`EAC-03`).
- **ADR-004 — Persistencia en PostgreSQL local nativo (`RT-04`, `RT-08`, `PA-02`):** almacenamiento real sobre las tablas `pagos` y `boletas` (con `UNIQUE (codigo_unico)`) junto a `reservas` mediante `pg`, SQL parametrizado y *Data Mappers* explícitos; la imagen QR se renderiza de forma determinista a partir de `codigoUnico` sin almacenar binarios pesados en PostgreSQL.
- **ADR-005 — Concurrencia con `SELECT ... FOR UPDATE` y tiempo como puerto `PuertoReloj` (`PA-04`, `PA-06`, `RT-05`, `EAC-03`, `EAC-06`):** reutiliza `PuertoReloj`, `GestorTransacciones`, `AdaptadorReloj*` y `GestorTransaccionesPostgres` creados en `CU-01`. Bloqueo pesimista corto en orden canónico `evento → localidades → reservas` (y pagos asociados) para impedir cobros simultáneos o reintentos sobre reservas con pago `'pendiente'`, liberando el lock en PostgreSQL **antes** de invocar el adaptador de pasarela.
- **ADR-006 — Proveedores intercambiables y composición por `.env` (`OB-03`, `RT-03`, `EAC-01`, `PA-03`, `PA-05`, `S-01`, `S-05`, `S-09`):** dos pasarelas simuladas (`AdaptadorPasarelaA`, `AdaptadorPasarelaB`) y dos adaptadores de mensajería (`AdaptadorMensajeriaConsola`, `AdaptadorMensajeriaArchivo`) seleccionados exclusivamente en `configuracion/contenedor.ts` mediante `PASARELA_ACTIVA` y `MENSAJERIA_ACTIVA` en `.env`, registrando `pasarelaId` y `referenciaExterna` en cada `Pago` (`S-09`) con `0` cambios en `nucleo/`.
- **Vistas de referencia:** [contexto.md](../../docs/contexto.md), [01-logica.md](../../docs/vistas/01-logica.md), [02-procesos.md](../../docs/vistas/02-procesos.md), [03-desarrollo.md](../../docs/vistas/03-desarrollo.md), [04-fisica.md](../../docs/vistas/04-fisica.md) y secuencia [cu05-pagar-reserva.puml](../../docs/diagramas/secuencias/cu05-pagar-reserva.puml).

## Componentes

Recorrido vertical completo reutilizando la infraestructura de `CU-01`..`CU-04` (`PuertoReloj`, `GestorTransacciones`, `AdaptadorReloj*`, `GestorTransaccionesPostgres`, entidades `Evento`/`Localidad`/`Comprador`/`Reserva`) y ciñéndose estrictamente a las rutas de [03-desarrollo.md](../../docs/vistas/03-desarrollo.md):

### 1. Núcleo — Dominio (`src/backend/nucleo/dominio/` — cero imports externos)
- `src/backend/nucleo/dominio/pago.ts`: entidad `Pago` y tipo `EstadoPago` (`'pendiente' | 'aprobado' | 'rechazado' | 'reembolsado'`), conservando `id`, `reservaId`, `pasarelaId`, `referenciaExterna`, `montoCOP` entero `> 0`, `estado` y `fechaRegistro`, con transiciones controladas (`pendiente → aprobado | rechazado`).
- `src/backend/nucleo/dominio/boleta.ts`: entidad `Boleta` y tipo `EstadoBoleta` (`'emitida' | 'anulada'`), con `codigoUnico` no vacío, `reservaId`, `precioPagadoCOP`, `esTarifaPreferencial` y estado inicial `'emitida'`.
- `src/backend/nucleo/dominio/reserva.ts`: ampliación sobre la entidad creada en `CU-04` para validar elegibilidad de inicio de pago (exige estado `'vigente'`, `expiraEn > ahora`, evento en estado `'publicado'` con `ahora < horaInicio` y ausencia de cualquier `Pago` previo en estado `'pendiente'`, rechazando también reservas ya `'pagada'`) y transición `marcarComoPagada()`.

### 2. Núcleo — Puertos (`src/backend/nucleo/puertos/`)
- **Entrada (`nucleo/puertos/entrada/`):**
  - `src/backend/nucleo/puertos/entrada/puerto-pagar-reserva.ts`: interfaz `PuertoPagarReserva` con operaciones para consultar el resumen económico previo al cobro (`obtenerResumenPagoReserva`) e iniciar el pago (`pagarReserva`), con DTO explícitos de entrada/salida (incluyendo `valorTotalCOP`, `descuentoAplicadoCOP`, `estadoPago`, `pasarelaId`, `referenciaExterna`, `expiraEn` y lista de `BoletaEmitidaDTO` con `codigoUnico` e imagen `qrDataUrl` cuando aprueba).
- **Salida (`nucleo/puertos/salida/`):**
  - `src/backend/nucleo/puertos/salida/puerto-pasarela-pago.ts`: interfaz `PuertoPasarelaPago` (`obtenerPasarelaId(): string`, `iniciarCobro(solicitud): Promise<ResultadoCobroPasarela>` devolviendo `'aprobado' | 'rechazado' | 'pendiente'`, `pasarelaId` y `referenciaExterna`).
  - `src/backend/nucleo/puertos/salida/puerto-mensajeria.ts`: interfaz `PuertoMensajeria` (`enviarBoletasEmitidas(notificacion): Promise<void>`).
  - `src/backend/nucleo/puertos/salida/puerto-generador-qr.ts`: interfaces `PuertoGeneradorCodigo` (`generarCodigoUnicoBoleta(): string`) y `PuertoGeneradorQR` (`generarImagenQR(codigoUnico: string): Promise<string>`), declaradas en el archivo único definido en `03-desarrollo.md`.
  - `src/backend/nucleo/puertos/salida/repositorio-pagos-y-boletas.ts` y ampliación de `src/backend/nucleo/puertos/salida/repositorio-reservas.ts`: lectura y bloqueo canónico de la cadena `Evento → Localidad → Reserva → Pago[]`, registro atómico de intento `'pendiente'`, confirmación de pago aprobado con inserción de `Boleta[]` y actualización a `'rechazado'` o referencia pendiente. *(Se reutilizan sin cambios `puerto-reloj.ts` y `gestor-transacciones.ts` de `CU-01`).*

### 3. Núcleo — Caso de uso (`src/backend/nucleo/casos-uso/`)
- `src/backend/nucleo/casos-uso/pagar-reserva.ts`: clase `PagarReservaUseCase` que implementa `PuertoPagarReserva`.
  1. En una primera transacción corta (`GestorTransacciones`), bloquea la reserva y sus pagos (`SELECT ... FOR UPDATE`), consulta `reloj.ahora()`, verifica vigencia (`expiraEn > ahora`), estado `'publicado'`, cierre de venta (`ahora < horaInicio`), que la reserva no esté `'pagada'` y que no exista ningún pago `'pendiente'` (`EAC-06`); si todo cumple, inserta un único `Pago` en estado `'pendiente'` con el `pasarelaId` activo y hace `COMMIT` liberando el bloqueo de BD (`ADR-005`).
  2. Fuera del bloqueo de BD, invoca `PuertoPasarelaPago.iniciarCobro(...)` con el monto exacto en COP (`RN-05`).
  3. Si responde `'aprobado'`, genera un `codigoUnico` y su QR por cada cupo reservado (`1..4`, asignando tarifa preferencial a la primera boleta cuando `descuentoAplicadoCOP > 0`), abre una segunda transacción corta para pasar `Pago` a `'aprobado'`, `Reserva` a `'pagada'` e insertar las `Boleta[]` en `'emitida'`, y finalmente notifica al comprador mediante `PuertoMensajeria`.
  4. Si responde `'rechazado'`, actualiza `Pago` a `'rechazado'` conservando `Reserva` en `'vigente'` para permitir reintento antes de `expiraEn`.
  5. Si responde `'pendiente'`, guarda `referenciaExterna` manteniendo `Pago` en `'pendiente'` (bloqueando nuevos intentos mientras el plazo de 10 minutos sigue corriendo).

### 4. Adaptadores de salida (`src/backend/adaptadores/salida/`)
- **Persistencia PostgreSQL (`adaptadores/salida/persistencia-postgres/`):**
  - `src/backend/adaptadores/salida/persistencia-postgres/esquema.sql`: adición idempotente (`CREATE TABLE IF NOT EXISTS`) de las tablas `pagos` y `boletas` (`codigo_unico TEXT NOT NULL UNIQUE`, claves foráneas hacia `reservas`) e índice parcial único `CREATE UNIQUE INDEX IF NOT EXISTS idx_unico_pago_pendiente_reserva ON pagos (reserva_id) WHERE estado = 'pendiente'` como defensa adicional en motor relacional contra cobros pendientes duplicados (`EAC-06`).
  - `src/backend/adaptadores/salida/persistencia-postgres/mapeador-pago-boleta.ts`, `src/backend/adaptadores/salida/persistencia-postgres/repositorio-pagos-y-boletas-postgres.ts` y ampliación de `repositorio-reservas-postgres.ts`: consultas SQL parametrizadas con `SELECT ... FOR UPDATE` en orden canónico `evento → localidad → reserva`.
- **Pasarelas simuladas (`adaptadores/salida/pasarelas/`):**
  - `src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-a.ts` (`pasarelaId = 'pasarela_a'`) y `src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-b.ts` (`pasarelaId = 'pasarela_b'`), ambos implementando `PuertoPasarelaPago`. Soportan simulación determinista en demostración (`resultadoSimulado`: `'aprobado'` por defecto, `'rechazado'` o `'pendiente'`) para poder validar los 3 flujos en vivo sin editar código (`S-01`, `S-05`).
- **Mensajería simulada (`adaptadores/salida/mensajeria/`):**
  - `src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-consola.ts` (registra en `stdout`) y `src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-archivo.ts` (registra en archivo `.log` local con `node:fs`), intercambiables por `MENSAJERIA_ACTIVA` (`S-01`, `EAC-01`).
- **Códigos seguros y QR (`adaptadores/salida/qr/`):**
  - `src/backend/adaptadores/salida/qr/adaptador-generador-boleta-qr.ts`: implementa `PuertoGeneradorCodigo` (usando `crypto.randomBytes(16)` — 128 bits de entropía CSPRNG no consecutivos, `EAC-04`) y `PuertoGeneradorQR` (usando `qrcode.toDataURL` determinista sobre `codigoUnico`, `RT-09`, `ADR-004`).

### 5. Adaptador de entrada HTTP y composición (`src/backend/adaptadores/entrada/http/` y `configuracion/`)
- `src/backend/adaptadores/entrada/http/controlador-comprador.ts`: ampliación de `ControladorHTTPComprador` (sin crear archivos de rutas paralelos fuera de `03-desarrollo.md`) con `GET /api/reservas/:codigo/resumen-pago` (presenta monto final exacto en COP y estado antes de cobrar, `RN-05`) y `POST /api/reservas/:codigo/pagos` (retorna `200 OK` en aprobado, `202 Accepted` en pendiente, `402 Payment Required` en rechazado y `409 Conflict` en reserva vencida, ya pagada, venta cerrada o con pago pendiente activo).
- `src/backend/configuracion/contenedor.ts` y `.env.example`: lectura y validación estricta al arranque de `PASARELA_ACTIVA` (`pasarela_a` | `pasarela_b`) y `MENSAJERIA_ACTIVA` (`consola` | `archivo`), inyectando los adaptadores seleccionados en `PagarReservaUseCase` (`ADR-006`, `R-09`).

### 6. Frontend SPA (`src/frontend/` — React + Vite + TypeScript)
- `src/frontend/src/servicios/api.ts`: funciones `obtenerResumenPagoReserva(codigo)` e `iniciarPagoReserva(codigo, opcionSimulada)`.
- `src/frontend/src/paginas/PaginaReserva.tsx`, `src/frontend/src/paginas/PagarReserva.tsx` y `src/frontend/src/App.tsx`: enlace directo desde la reserva recién creada hacia la vista de pago, mostrando el precio total exacto en COP antes de confirmar el cobro (`RN-05`), selector de resultado simulado de demostración (`aprobado`, `rechazado`, `pendiente`), renderizado de las boletas emitidas con su `codigoUnico` e imagen QR, opción de reintentar cuando fue `rechazado` dentro del plazo, y deshabilitación de pago cuando queda `pendiente`, `pagada` o expirada.

## Flujo

Siguiendo el diagrama [cu05-pagar-reserva.puml](../../docs/diagramas/secuencias/cu05-pagar-reserva.puml):

1. **Revisión económica previa en la SPA (`RN-05`):** tras apartar su reserva en `CU-04`, el Comprador visualiza en `PagarReserva.tsx` (`GET /api/reservas/:codigo/resumen-pago`) la cantidad de boletas, el descuento aplicado y el monto final exacto en COP antes de autorizar el cobro, y acciona `POST /api/reservas/:codigo/pagos`.
2. **Transacción corta #1 (bloqueo e inserción de `pendiente`):** `ControladorHTTPComprador` delega en `PagarReservaUseCase`, que abre transacción en PostgreSQL, bloquea en orden canónico `Evento → Localidad → Reserva` y sus pagos, verifica contra `PuertoReloj.ahora()` que el evento siga `'publicado'` antes de `horaInicio`, que `expiraEn > ahora` (si expiró, marca la reserva `'vencida'`), que no esté `'pagada'` y que no exista pago `'pendiente'`. Si alguna condición falla, aborta y responde `409 Conflict` sin tocar la pasarela (`EAC-06`). Si cumple, inserta el `Pago` en `'pendiente'` con `pasarelaId` activa y ejecuta `COMMIT` liberando el lock.
3. **Cobro en el adaptador de pasarela configurado (`EAC-01`):** fuera de la transacción de BD, invoca `PuertoPasarelaPago.iniciarCobro(...)` sobre `AdaptadorPasarelaA` o `AdaptadorPasarelaB` según `.env`.
4. **Resolución del resultado:**
   - **`aprobado`:** genera códigos de 128 bits y QR con `AdaptadorGeneradorBoletaQR` (`EAC-04`), abre la transacción corta #2 para actualizar `Pago = 'aprobado'`, `Reserva = 'pagada'` e insertar las `Boleta[]` (`'emitida'`), envía la notificación con `PuertoMensajeria` (`Consola` o `Archivo`) y responde `200 OK` mostrando códigos y QR en la SPA.
   - **`rechazado`:** actualiza `Pago = 'rechazado'` manteniendo `Reserva = 'vigente'` y responde `402` habilitando reintento mientras `expiraEn > ahora`.
   - **`pendiente`:** guarda `referenciaExterna` dejando `Pago = 'pendiente'` (mientras los 10 minutos siguen corriendo) y responde `202` bloqueando nuevos intentos hasta recibir respuesta de la pasarela.

## Fuera de alcance

- Recepción de confirmaciones asíncronas tardías por webhook y reembolsos automáticos por falta de cupo o inicio del evento (`CU-06`).
- Búsqueda abierta posterior de reservas y boletas mediante `documento` + código/correo (`CU-07`).
- Cancelación de eventos y reembolsos masivos (`CU-09`).
- Integración real por red con pasarelas bancarias o proveedores externos de correo/SMS (`vision.md` sección 3, `S-01`).
- Suite de pruebas automatizadas (`RT-08`, `DT-04`); la validación real se documentará en `specs/005-pagar-reserva/validacion.md`.
