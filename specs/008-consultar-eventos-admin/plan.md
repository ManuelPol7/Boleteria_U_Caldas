# Plan: 008 Consultar eventos, cupo y reservas

## Decisiones que aplican

- **ADR-001 — Arquitectura Hexagonal (Puertos y Adaptadores) (`RT-01`, `RT-02`, `PA-01`):** la consulta administrativa se orquesta en `src/backend/nucleo/casos-uso/gestion-eventos.ts` (`GestionEventosUseCase` ya ejecuta `CU-08` según [03-desarrollo.md](../../docs/vistas/03-desarrollo.md)) sin importar nada de `adaptadores/`, `configuracion/`, `fastify` ni `pg`. El orden cronológico reutiliza `Evento.compararCronologicamente` del dominio; no hay reglas nuevas en `nucleo/dominio/`.
- **ADR-002 — Backend sobre Node.js LTS con TypeScript estricto y Fastify (`RT-02`, `RT-07`, `RT-08`):** el adaptador HTTP se comunica con el núcleo solo mediante `PuertoGestionEventos` y DTO explícitos; Fastify queda confinado a `adaptadores/entrada/http/`.
- **ADR-003 — Interfaz web SPA en React con Vite y TypeScript (`RT-06`, `OB-06`, `EAC-03`, `S-04`):** la pantalla `/organizador` (`PaginaOrganizador.tsx`) muestra la lista administrativa sin login (organizador único precargado, `S-04`), solo con cifras agregadas, y se refresca al cambiar el reloj demo.
- **ADR-004 — Persistencia en PostgreSQL local nativo con `pg` y *Data Mappers* explícitos (`RT-04`, `RT-08`, `OB-02`, `PA-02`):** consultas reales (sin repositorios en memoria) con SQL parametrizado (`$1, $2...`); el desglose se calcula con una sola consulta agregada (`COUNT`/`SUM ... FILTER`) agrupada por `localidad_id`. Sin cambios en `esquema.sql`: las tablas `eventos`, `localidades` y `reservas` ya existen.
- **ADR-005 — Integridad de cupo por marca `expiraEn` y tiempo como puerto `PuertoReloj` (`RT-05`, `OB-02`, `EAC-03`, `RN-02`, `S-03`, `PA-04`):** una reserva cuenta como vigente solo si `estado = 'vigente'` y `expira_en > ahora`, con `ahora = PuertoReloj.ahora()`; prohibido `new Date()` y `Date.now()` en `nucleo/`. Es una consulta de solo lectura: no usa `SELECT ... FOR UPDATE` ni marca reservas como `vencida` (el vencimiento persistido sigue siendo de `CU-04`).
- **ADR-006 — Raíz de composición guiada por `.env` (`RT-03`, `PA-05`):** la nueva dependencia (`RepositorioReservas`) se inyecta en `GestionEventosUseCase` exclusivamente en `src/backend/configuracion/contenedor.ts`.
- **Vistas arquitectónicas de referencia:**
  - [Contexto (`contexto.md`)](../../docs/contexto.md): actor `Organizador` sobre HTTP (`CU-01`, `CU-02`, `CU-08`, `CU-09`).
  - [Vista lógica (`01-logica.md`)](../../docs/vistas/01-logica.md): `Evento` (`borrador`, `publicado`, `cancelado`), `Localidad` (`aforo`) y `Reserva` (`vigente`, `pagada`, `vencida`, `cancelada`, `expiraEn`), con nombres del [Glosario](../../docs/arquitectura.md#10-glosario).
  - [Vista de procesos (`02-procesos.md`)](../../docs/vistas/02-procesos.md): `SPA React` ↔ `API Fastify` (`HTTP/JSON`) ↔ `PostgreSQL` (`pg`).
  - [Vista de desarrollo (`03-desarrollo.md`)](../../docs/vistas/03-desarrollo.md): `ControladorHTTPOrganizador` → `PuertoGestionEventos` → `GestionEventosUseCase` → `RepositorioEventos`, `RepositorioReservas`, `PuertoReloj`.
  - [Vista física (`04-fisica.md`)](../../docs/vistas/04-fisica.md): ejecución local nativa configurada por `.env`.

## Componentes

Recorrido vertical completo respetando los componentes y rutas de [03-desarrollo.md](../../docs/vistas/03-desarrollo.md). No se crean componentes nuevos: se amplían los existentes.

### 1. Núcleo — Dominio (`src/backend/nucleo/dominio/` — sin cambios)
- `src/backend/nucleo/dominio/evento.ts`: se reutiliza `Evento.compararCronologicamente` (fecha y hora de inicio en `America/Bogota`, desempate por identificador) y `Evento.reconstruir`, que ya admiten los tres estados. `Localidad` ya expone `id`, `nombre` y `aforo`.

### 2. Núcleo — Puertos (`src/backend/nucleo/puertos/`)
- **Entrada (`nucleo/puertos/entrada/`):**
  - `src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts`: se amplía `PuertoGestionEventos` con `consultarEventosAdministracion(consulta: ConsultarEventosAdministracionEntradaDTO): Promise<ConsultarEventosAdministracionSalidaDTO>` y los DTO explícitos `ConsultarEventosAdministracionEntradaDTO` (vacío), `ConsultarEventosAdministracionSalidaDTO` (`eventos`, `mensaje`), `EventoAdministracionSalidaDTO` (`id`, `nombre`, `fecha`, `horaInicio`, `lugar`, `estado`, `localidades`) y `LocalidadAdministracionSalidaDTO` (`id`, `nombre`, `aforo`, `boletasPagadas`, `reservasVigentes`, `boletasEnReservasVigentes`). Los DTO no incluyen datos del comprador ni códigos de reserva (`RN-04`).
- **Salida (`nucleo/puertos/salida/`):**
  - `src/backend/nucleo/puertos/salida/repositorio-eventos.ts`: nueva interfaz segregada por ISP `LectorEventosAdministracion` con `listarTodosLosEventos(): Promise<Evento[]>` (cualquier estado, localidades en orden de registro), incorporada a `RepositorioEventos`.
  - `src/backend/nucleo/puertos/salida/repositorio-reservas.ts`: nueva interfaz segregada por ISP `ConsultaDesgloseReservas` con `contarDesgloseReservasPorLocalidades(localidadIds, ahora): Promise<Map<number, DesgloseReservasLocalidad>>` y el tipo `DesgloseReservasLocalidad` (`boletasPagadas`, `reservasVigentes`, `boletasEnReservasVigentes`), incorporada a `RepositorioReservas`.
  - `src/backend/nucleo/puertos/salida/puerto-reloj.ts`: sin cambios (`ahora(): Date`).

### 3. Núcleo — Caso de uso (`src/backend/nucleo/casos-uso/`)
- `src/backend/nucleo/casos-uso/gestion-eventos.ts`: `GestionEventosUseCase` recibe además `RepositorioReservas` en `DependenciasGestionEventos` e implementa `consultarEventosAdministracion`: obtiene `ahora = reloj.ahora()`, lista todos los eventos, retorna `[]` con el mensaje `"No hay eventos registrados."` si no hay ninguno, ordena con `Evento.compararCronologicamente`, consulta el desglose por localidad frente a `ahora` y proyecta cada localidad con `0` en las cifras que no tengan reservas. No abre transacción ni bloquea filas (solo lectura).

### 4. Adaptadores de salida (`src/backend/adaptadores/salida/`)
- **Persistencia PostgreSQL (`adaptadores/salida/persistencia-postgres/`):**
  - `src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts` (y `mapeador-evento.ts`, reutilizado): `listarTodosLosEventos()` con SQL parametrizado sobre `eventos` (sin filtro de estado, `ORDER BY fecha ASC, hora_inicio ASC, id ASC`) y `localidades` (`WHERE evento_id = ANY($1::int[]) ORDER BY evento_id ASC, id ASC`).
  - `src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts`: `contarDesgloseReservasPorLocalidades` con una consulta agregada: `SUM(cantidad_boletas) FILTER (WHERE estado = 'pagada')`, `COUNT(*) FILTER (WHERE estado = 'vigente' AND expira_en > $2)` y `SUM(cantidad_boletas) FILTER (WHERE estado = 'vigente' AND expira_en > $2)`, `GROUP BY localidad_id`; `vencida` y `cancelada` no se cuentan.
- **Reloj (`adaptadores/salida/reloj/`):** sin cambios; `AdaptadorRelojSistema` y `AdaptadorRelojControlable` ya implementan `PuertoReloj` (`EAC-03`).

### 5. Adaptadores de entrada HTTP y composición
- `src/backend/adaptadores/entrada/http/controlador-organizador.ts`: `ControladorHTTPOrganizador` registra `GET /api/organizador/eventos`, que invoca `PuertoGestionEventos.consultarEventosAdministracion({})` y responde `200 OK` con `ConsultarEventosAdministracionSalidaDTO`.
- `src/backend/configuracion/contenedor.ts`: `ContenedorComposicion` inyecta `repositorioReservas` en `GestionEventosUseCase` (ya existe la instancia usada por `CU-03` y `CU-04`).

### 6. Frontend SPA (`src/frontend/` — React + Vite + TypeScript)
- `src/frontend/src/servicios/api.ts`: tipos `LocalidadAdministracionSalidaDTO`, `EventoAdministracionSalidaDTO`, `ConsultarEventosAdministracionSalidaDTO` y la función `obtenerEventosAdministracion()` hacia `GET /api/organizador/eventos`.
- `src/frontend/src/paginas/PaginaOrganizador.tsx` y `src/frontend/src/App.tsx`: nueva sección "Eventos registrados" en `/organizador` con cada evento (nombre, fecha, hora de inicio, lugar, estado) y, por localidad, aforo, boletas pagadas y reservas vigentes (con sus boletas); mensaje `"No hay eventos registrados."` cuando la lista está vacía. Se recarga al montar la pantalla, con un botón "Actualizar", tras registrar o publicar un evento y al cambiar `revisionReloj` (`App.tsx` se lo pasa a `PaginaOrganizador`), de modo que `BarraRelojDemo` refleje el vencimiento de reservas sin espera real (`EAC-03`).

## Flujo

Conforme a [drivers.md](../../docs/drivers.md#7-escenarios-1) (sección 7), `CU-08` es una consulta lineal sobre PostgreSQL sin proveedores externos ni bloqueos de escritura, por lo que no requiere diagrama `.puml` en `docs/diagramas/secuencias/`. Flujo paso a paso:

1. **Pantalla `/organizador`:** `PaginaOrganizador.tsx` (al abrirse, al pulsar "Actualizar", tras registrar o publicar, o al cambiar el reloj demo) llama a `obtenerEventosAdministracion()` → `GET /api/organizador/eventos`, sin autenticación (`S-04`).
2. **Adaptador HTTP (`ControladorHTTPOrganizador`):** Fastify delega en `PuertoGestionEventos.consultarEventosAdministracion({})`.
3. **Tiempo por puerto (`GestionEventosUseCase` → `PuertoReloj`):** el caso de uso obtiene `ahora = reloj.ahora()` una sola vez para toda la consulta.
4. **Eventos en cualquier estado (`RepositorioEventosPostgres`):** `listarTodosLosEventos()` ejecuta SQL parametrizado y `mapeador-evento.ts` reconstruye `Evento` y `Localidad`. Si no hay eventos, el caso de uso retorna `eventos: []` y `mensaje: "No hay eventos registrados."`.
5. **Desglose por localidad (`RepositorioReservasPostgres`):** `contarDesgloseReservasPorLocalidades(localidadIds, ahora)` ejecuta una consulta agregada con `ahora` como `$2`; cuenta `pagada` por boletas, y `vigente` con `expira_en > ahora` por reservas y boletas; ignora `vencida`, `cancelada` y `vigente` ya expiradas, sin modificarlas.
6. **Ordenamiento y proyección (`GestionEventosUseCase` + dominio):** ordena con `Evento.compararCronologicamente` (desempate por identificador) y arma `EventoAdministracionSalidaDTO` conservando el orden de registro de las localidades y `0` donde no hay reservas.
7. **Respuesta y renderizado:** el controlador responde `200 OK`; `PaginaOrganizador.tsx` muestra eventos y cifras agregadas, sin documento, correo, celular ni código de reserva (`RN-04`).

## Fuera de alcance

- Creación y publicación de eventos (`CU-01`, `CU-02`), cartelera pública (`CU-03`), reserva (`CU-04`), pago (`CU-05`) y confirmación asíncrona (`CU-06`).
- Consulta de reserva y boletas por el comprador (`CU-07`) y cancelación de eventos con reembolsos (`CU-09`); `CU-08` solo lee el estado que dejen esos casos de uso y no define cómo queda cada reserva al cancelar.
- Editar, publicar o cancelar desde la lista administrativa; la acción de publicar sigue en su sección actual de `/organizador` (`CU-02`).
- Detalle por reserva o por comprador, filtros, búsqueda, paginación, exportación y cálculo del cupo disponible (lo entrega `CU-03`).
- Autenticación o múltiples organizadores (`S-04`, `vision.md` sección 3).
- Suite de pruebas automatizadas (`RT-08`, `DT-04`); la verificación se hará escenario por escenario en `specs/008-consultar-eventos-admin/validacion.md` durante la Fase 5. Como `CU-05` aún no emite reservas `pagada`, esas filas se sembrarán directamente en PostgreSQL durante la validación.
