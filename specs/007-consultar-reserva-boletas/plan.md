# Plan: 007 Consultar reserva y boletas

## Decisiones que aplican

- **ADR-001 — Arquitectura Hexagonal (`RT-01`, `RT-02`, `PA-01`):** la lógica de autorización de la consulta (`S-08`), el estado efectivo de la reserva, la habilitación del pago y el enmascaramiento del correo viven en `src/backend/nucleo/`, que no importa nada de `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode` ni `node:fs`.
- **ADR-002 — Node.js LTS + TypeScript estricto + Fastify (`RT-07`, `RT-09`, `RN-04`):** Fastify queda confinado a `controlador-comprador.ts`, que valida el payload de consulta con JSON Schema en el borde; la imagen QR se obtiene por el puerto `PuertoGeneradorQR` (adaptador con `qrcode`).
- **ADR-003 — SPA React + Vite + TypeScript (`RT-06`, `S-08`, `EAC-03`):** pantalla de consulta en la ruta del comprador `/`, con formulario `documento` + código y/o correo, listado de reservas, boletas con QR y enlace al reintento de pago de `CU-05`; se refresca tras adelantar el reloj en `BarraRelojDemo.tsx`.
- **ADR-004 — PostgreSQL local nativo con `pg` y *Data Mappers* (`RT-04`, `PA-02`, `PA-07`):** lectura real de `reservas`, `compradores`, `eventos`, `localidades`, `pagos` y `boletas` con SQL parametrizado; el QR no se almacena, se genera bajo demanda y de forma determinista a partir de `codigoUnico`.
- **ADR-005 — `PuertoReloj` y evaluación por `expiraEn` (`RT-05`, `PA-04`, `EAC-03`, `EAC-06`):** el estado efectivo (`vencida`) y el cierre de venta se calculan contra `PuertoReloj.ahora()` en cada consulta, sin `cron`. La consulta es de solo lectura y **no** toma bloqueos `FOR UPDATE`; el bloqueo de cobros duplicados sigue siendo responsabilidad de `PagarReservaUseCase` (`CU-05`).
- **ADR-006 — Puertos de dominio y protección de datos sin contraseña (`RN-04`, `S-08`, `EAC-04`, `PA-07`):** coincidencia exacta de `documento` con código de reserva y/o correo; respuesta idéntica de "no encontrado" para no revelar datos de terceros (`R-07`); no requiere pasarela, mensajería ni SIA.
- **Vistas de referencia:** [01-logica.md](../../docs/vistas/01-logica.md) (ciclos de vida de `Reserva`, `Pago`, `Boleta`), [02-procesos.md](../../docs/vistas/02-procesos.md), [03-desarrollo.md](../../docs/vistas/03-desarrollo.md) (`ControladorHTTPComprador` → `PuertoConsultaBoleteria` → `ConsultarBoleteriaUseCase`, dependencias `RepositorioEventos`, `RepositorioReservas`, `RepositorioPagosYBoletas`, `PuertoReloj`, `PuertoGeneradorQR`) y [04-fisica.md](../../docs/vistas/04-fisica.md).

> [!IMPORTANT]
> **Dependencia previa:** este plan reutiliza artefactos que define `specs/005-pagar-reserva/plan.md` y que aún no existen en `src/` (`dominio/pago.ts`, `dominio/boleta.ts`, `puertos/salida/repositorio-pagos-y-boletas.ts`, `puertos/salida/puerto-generador-qr.ts`, tablas `pagos`/`boletas`, `AdaptadorGeneradorBoletaQR`, `PuertoPagarReserva` y la pantalla `PagarReserva.tsx`). La implementación de `CU-07` debe ejecutarse después de completar las tareas de `CU-05`; no se crean versiones paralelas de esos archivos.

## Componentes

Recorrido vertical ceñido a [03-desarrollo.md](../../docs/vistas/03-desarrollo.md). `CU-07` pertenece al módulo `ConsultarBoleteriaUseCase` (junto con `CU-03`), por lo que se **amplían** archivos existentes en lugar de crear casos de uso nuevos.

### 1. Núcleo — Dominio (`src/backend/nucleo/dominio/` — cero imports externos)
- `src/backend/nucleo/dominio/reserva.ts` (ampliación): método `estadoEfectivo(ahora): EstadoReserva` que devuelve `'vencida'` cuando `estado = 'vigente'` y `expiraEn <= ahora` (reutiliza `estaExpirada`).
- `src/backend/nucleo/dominio/comprador.ts` (ampliación): normalización estática de criterios de consulta (`documento` recortado; `correo` recortado y en minúsculas) y método `correoEnmascarado(): string` para minimización Ley 1581 (`RN-04`); el `celular` nunca sale del núcleo en esta consulta.
- `src/backend/nucleo/dominio/pago.ts` y `src/backend/nucleo/dominio/boleta.ts` (de `CU-05`, sin cambios de reglas): se usan `EstadoPago` y `EstadoBoleta` (`'emitida' | 'anulada'`).
- Regla de habilitación de pago (función pura en `reserva.ts`): `puedeIniciarPago = estadoEfectivo = 'vigente' ∧ evento.estado = 'publicado' ∧ ahora < horaInicio ∧ no existe pago 'pendiente' ∧ no existe pago 'aprobado'`, junto con el motivo informativo (`venta cerrada`, `pago pendiente`, `vencida`, `pagada`, `cancelada`).

### 2. Núcleo — Puertos (`src/backend/nucleo/puertos/`)
- **Entrada:** `src/backend/nucleo/puertos/entrada/puerto-consulta-boleteria.ts` (ampliación de `PuertoConsultaBoleteria`) con la operación `consultarReservasComprador(consulta)` y DTO explícitos:
  - `ConsultarReservaEntradaDTO { documento: string; codigoReserva?: string; correo?: string }`.
  - `ConsultarReservaSalidaDTO { encontrado: boolean; mensaje: string | null; comprador: { documento; correoEnmascarado } | null; reservas: ReservaConsultadaDTO[] }`.
  - `ReservaConsultadaDTO` con `codigo`, `estado` (efectivo), evento (`nombre`, `fecha`, `horaInicio`, `lugar`, `estado`), `localidad`, `cantidadBoletas`, `descuentoAplicadoCOP`, `valorTotalCOP`, `expiraEn`, `fechaCreacion`, `ultimoPago { estado, montoCOP } | null`, `ventaCerrada`, `puedeIniciarPago`, `motivoPagoDeshabilitado` y `boletas: BoletaConsultadaDTO[]` (`codigoUnico`, `precioPagadoCOP`, `esTarifaPreferencial`, `estado`, `qrDataUrl: string | null`).
- **Salida:**
  - `src/backend/nucleo/puertos/salida/repositorio-reservas.ts` (ampliación): `buscarPorDocumentoYCodigo(documento, codigo)` y `listarPorDocumentoYCorreo(documento, correo)` ordenadas por `fechaCreacion` descendente, filtrando siempre por el titular.
  - `src/backend/nucleo/puertos/salida/repositorio-pagos-y-boletas.ts` (ampliación sobre `CU-05`): `listarPagosPorReservas(ids)` y `listarBoletasPorReservas(ids)`.
  - `src/backend/nucleo/puertos/salida/repositorio-eventos.ts` (reutilizado): lectura de evento y localidad por id.
  - `puerto-reloj.ts` y `puerto-generador-qr.ts` (reutilizados sin cambios).

### 3. Núcleo — Caso de uso (`src/backend/nucleo/casos-uso/`)
- `src/backend/nucleo/casos-uso/consultar-boleteria.ts` (ampliación de `ConsultarBoleteriaUseCase`): implementa `consultarReservasComprador`:
  1. Valida entrada: `documento` no vacío y al menos un `codigoReserva` no vacío o un `correo` con formato válido; si falla, lanza `ErrorDominio` con el mensaje del spec.
  2. Normaliza (`trim`; código en mayúsculas; correo en minúsculas).
  3. Selecciona criterio: con código → `buscarPorDocumentoYCodigo` y, si además llega correo, exige que coincida con el del comprador; solo con correo → `listarPorDocumentoYCorreo`.
  4. Sin resultados → `encontrado = false` con el mensaje genérico "no se encontraron reservas asociadas a los datos ingresados" (mismo mensaje para documento ajeno o inexistente, `R-07`).
  5. Obtiene `ahora` de `PuertoReloj`, carga eventos/localidades, pagos y boletas, calcula `estadoEfectivo`, `ventaCerrada` y `puedeIniciarPago`.
  6. Genera `qrDataUrl` con `PuertoGeneradorQR` **solo** para boletas `'emitida'`; boletas `'anulada'` se devuelven con `qrDataUrl = null`.
  7. Devuelve el DTO con `correoEnmascarado` y sin `celular`.

### 4. Adaptador de salida — PostgreSQL (`src/backend/adaptadores/salida/persistencia-postgres/`)
- `repositorio-reservas-postgres.ts` (ampliación): consultas parametrizadas con `JOIN compradores` y comparación `c.documento = $1 AND UPPER(r.codigo) = $2` o `c.documento = $1 AND LOWER(c.correo) = $2`, `ORDER BY r.fecha_creacion DESC, r.id DESC`. Sin `FOR UPDATE` (solo lectura).
- `repositorio-pagos-y-boletas-postgres.ts` y `mapeador-pago-boleta.ts` (de `CU-05`, ampliación): `SELECT ... WHERE reserva_id = ANY($1)` mapeando filas a `Pago` y `Boleta`.
- `mapeador-reserva.ts` / `mapeador-comprador.ts` (reutilizados).
- `esquema.sql`: sin tablas nuevas; índice opcional idempotente `CREATE INDEX IF NOT EXISTS idx_compradores_documento ON compradores (documento)` si no existe.
- `adaptadores/salida/qr/adaptador-generador-boleta-qr.ts` (de `CU-05`, reutilizado): `qrcode.toDataURL` determinista (`EAC-04`).

### 5. Adaptador de entrada HTTP y composición
- `src/backend/adaptadores/entrada/http/controlador-comprador.ts` (ampliación): `POST /api/reservas/consulta` con cuerpo `{ documento, codigoReserva?, correo? }` (POST para no dejar `documento`/correo en URL ni logs de acceso, `RN-04`). Respuestas: `200` con reservas, `404` con mensaje genérico si no hay coincidencias, `400` por validación (vía `traductor-errores-http.ts`).
- `src/backend/configuracion/contenedor.ts`: inyecta en `ConsultarBoleteriaUseCase` los repositorios PostgreSQL, `PuertoReloj` activo y `AdaptadorGeneradorBoletaQR`.

### 6. Frontend SPA (`src/frontend/`)
- `src/frontend/src/servicios/api.ts`: función `consultarReservas({ documento, codigoReserva, correo })`.
- `src/frontend/src/paginas/PaginaConsultaReserva.tsx` (nueva pantalla en la ruta del comprador): formulario, mensaje de error/no encontrado, documento y correo enmascarado, tarjetas de reserva (de la más reciente a la más antigua) con estado, montos en COP, estado del último pago, aviso de "Venta cerrada"/"Pago pendiente", boletas con código, estado e imagen QR (oculta si `anulada`) y botón "Pagar / Reintentar pago" habilitado solo con `puedeIniciarPago` que navega a `PagarReserva.tsx` de `CU-05`.
- `src/frontend/src/App.tsx`: enlace/ruta de navegación hacia la consulta desde la vista de comprador; refresco al cambiar el reloj demo.

## Flujo

No existe diagrama dedicado (ver nota de cobertura en [drivers.md §7](../../docs/drivers.md#7-escenarios-1)). Flujo paso a paso:

1. El Comprador diligencia en `PaginaConsultaReserva.tsx` el `documento` y el código de reserva y/o el correo; la SPA llama `POST /api/reservas/consulta`.
2. `ControladorHTTPComprador` valida la forma del JSON y delega en `PuertoConsultaBoleteria.consultarReservasComprador(dto)`.
3. `ConsultarBoleteriaUseCase` valida y normaliza criterios; consulta `RepositorioReservas` (PostgreSQL) filtrando siempre por el `documento` del titular.
4. Si no hay coincidencia → respuesta genérica `404` sin datos (`S-08`, `R-07`).
5. Si hay coincidencias → obtiene `ahora` de `PuertoReloj`, carga evento/localidad (`RepositorioEventos`) y pagos/boletas (`RepositorioPagosYBoletas`), calcula estado efectivo, cierre de venta y `puedeIniciarPago`, y genera QR con `PuertoGeneradorQR` solo para boletas `emitida`.
6. El controlador responde `200` con el DTO (correo enmascarado, sin celular); la SPA renderiza reservas, boletas y QR.
7. Si `puedeIniciarPago`, el Comprador pulsa "Reintentar pago" y continúa en el flujo de `CU-05` (`POST /api/reservas/:codigo/pagos`), donde el bloqueo `FOR UPDATE` y la regla de pago `pendiente` impiden cobros duplicados (`EAC-06`).
8. En demostración, al adelantar el reloj controlable la SPA vuelve a consultar y refleja de inmediato `vencida` o "Venta cerrada" (`EAC-03`).

## Fuera de alcance

- Lógica de cobro, reintento y bloqueo transaccional de pagos (se reutiliza `CU-05`); confirmaciones asíncronas y reembolsos (`CU-06`); cancelación de eventos (`CU-09`).
- Reenvío de boletas por mensajería desde la consulta y descarga de boletas en PDF.
- Modificar, transferir o anular reservas/boletas desde la consulta; edición de datos personales del comprador.
- Lectura/validación del QR en la puerta y control de acceso físico (`vision.md` §3).
- Limitación de intentos (*rate limiting*) o CAPTCHA en la consulta (no aprobado en ningún ADR).
- Suite de pruebas automatizadas (`RT-08`, `DT-04`); la evidencia irá en `specs/007-consultar-reserva-boletas/validacion.md`.
