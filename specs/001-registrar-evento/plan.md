# Plan: 001 Registrar evento en borrador

## Decisiones que aplican

- **ADR-001 — Arquitectura Hexagonal (Puertos y Adaptadores) (`RT-01`, `RT-02`, `PA-01`):** separa el backend en `src/backend/nucleo/` (`dominio/`, `puertos/entrada/`, `puertos/salida/`, `casos-uso/`) con cero dependencias hacia frameworks, drivers o adaptadores, y `src/backend/adaptadores/` (`entrada/http/` y `salida/`).
- **ADR-002 — Backend sobre Node.js LTS con TypeScript estricto y Fastify (`RT-02`, `RT-07`, `RT-08`):** puertos expresados como `interface` de TypeScript (`strict: true`); Fastify confinado a `adaptadores/entrada/http/` para validación estructural del payload JSON y mapeo de errores de dominio a respuestas HTTP.
- **ADR-003 — Interfaz web SPA en React con Vite y TypeScript (`RT-06`, `OB-06`, `EAC-03`, `S-03`, `S-04`):** aplicación en `src/frontend/` con ruta `/organizador` (formulario de creación de evento con localidades dinámicas en un solo paso, sin login según `S-04`), ruta base `/` (sin exponer borradores) y barra de demostración para fijar/adelantar el reloj controlable cuando `MODO_RELOJ=controlable`. Las validaciones de formulario son solo de usabilidad; las invariantes reales residen en `nucleo/`.
- **ADR-004 — Persistencia en PostgreSQL local nativo con `pg` y *Data Mappers* explícitos (`RT-04`, `RT-08`, `PA-02`):** almacenamiento real en tablas relacionales `eventos` y `localidades` (sin Docker ni repositorios en memoria), consultas SQL parametrizadas (`$1, $2...`), mapeadores explícitos fila ↔ entidad y script reproducible `npm run db:setup`.
- **ADR-005 — Transacciones atómicas y tiempo como puerto `PuertoReloj` (`RT-05`, `EAC-03`, `PA-04`, `S-03`, `S-06`):** prohibición total de `new Date()` y `Date.now()` dentro de `src/backend/nucleo/`. La vigencia de `fecha` y `horaInicio` en huso `America/Bogota` (`UTC-5` fijo, calculada aritméticamente con `Date.UTC`) se valida estrictamente contra `PuertoReloj.ahora()`, implementado por `AdaptadorRelojSistema` y `AdaptadorRelojControlable`. La inserción del `Evento` y sus `1..*` `Localidad` se ejecuta de forma atómica mediante `GestorTransacciones`.
- **ADR-006 — Raíz de composición guiada por `.env` (`RT-03`, `PA-05`, `R-09`):** `src/backend/configuracion/contenedor.ts` es el único módulo que lee y valida `.env` (`DATABASE_URL`, `MODO_RELOJ`, `PORT`), abortando el inicio con mensaje claro si algún valor es inválido, y ensambla adaptadores, casos de uso y controladores HTTP.
- **Vistas arquitectónicas de referencia:**
  - [Vista lógica (`01-logica.md`)](../../docs/vistas/01-logica.md): entidades `Evento` (estado inicial `borrador`) y `Localidad` (`1..*`), atributos y lenguaje ubicuo del [Glosario](../../docs/arquitectura.md#10-glosario).
  - [Vista de procesos (`02-procesos.md`)](../../docs/vistas/02-procesos.md): comunicación `SPA React` ↔ `API Backend Fastify` (`HTTP/JSON` + CORS) ↔ `PostgreSQL` (`pg`).
  - [Vista de desarrollo (`03-desarrollo.md`)](../../docs/vistas/03-desarrollo.md): estructura de paquetes en `src/` y grafo permitido de dependencias.
  - [Vista física (`04-fisica.md`)](../../docs/vistas/04-fisica.md): ejecución local nativa de Vite, Node.js LTS, archivo `.env` y servicio PostgreSQL en `localhost`.

## Componentes

Al ser `CU-01` el primer corte vertical del repositorio, incluye el andamiaje base de compilación/ejecución aprobado en `ADR-002`, `ADR-003`, `ADR-004` y `ADR-006`, junto con los componentes declarados en `docs/vistas/03-desarrollo.md`:

### 0. Andamiaje base del proyecto y base de datos
- `package.json`, `tsconfig.json`, `.env.example`: configuración de Node.js LTS + TypeScript (`strict: true`), scripts `dev`, `build` y `db:setup`, y variables `PORT`, `DATABASE_URL`, `MODO_RELOJ`.
- `src/backend/adaptadores/salida/persistencia-postgres/esquema.sql` y `src/backend/adaptadores/salida/persistencia-postgres/setup-db.ts`: creación idempotente de las tablas `eventos` y `localidades` en PostgreSQL local (`ADR-004`).

### 1. Núcleo — Dominio (`src/backend/nucleo/dominio/` — cero imports externos)
- `src/backend/nucleo/dominio/errores.ts`: `ErrorDominio` para expresar rechazos de invariantes del negocio sin acoplarse a códigos HTTP.
- `src/backend/nucleo/dominio/localidad.ts`: entidad `Localidad` (`id`, `nombre`, `aforo`, `precioCOP`) con validación de `nombre` no vacío (`trim`), `aforo` entero `> 0` y `precioCOP` entero `> 0`.
- `src/backend/nucleo/dominio/evento.ts`: entidad `Evento` y tipo `EstadoEvento` (`'borrador' | 'publicado' | 'cancelado'`), con creación en estado `'borrador'` validando campos obligatorios (`nombre`, `fecha` `YYYY-MM-DD` válida, `horaInicio` `HH:mm` válida, `lugar`), al menos 1 localidad (`1..*`), unicidad de nombres de localidad en el mismo evento normalizando `trim().toLowerCase()`, y fecha/hora de inicio en `America/Bogota` (`UTC-5`) estrictamente posterior al instante `ahora: Date` recibido desde el caso de uso (usando `Date.UTC`, sin `new Date()` ni `Date.now()`).

### 2. Núcleo — Puertos (`src/backend/nucleo/puertos/`)
- **Entrada (`nucleo/puertos/entrada/`):**
  - `src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts`: interfaz `PuertoGestionEventos` con el método `registrarEventoEnBorrador( comando: RegistrarEventoEntradaDTO ): Promise<EventoRegistradoSalidaDTO>` y sus DTO explícitos (`RegistrarEventoEntradaDTO`, `LocalidadEntradaDTO`, `EventoRegistradoSalidaDTO`, `LocalidadSalidaDTO`).
- **Salida (`nucleo/puertos/salida/`):**
  - `src/backend/nucleo/puertos/salida/puerto-reloj.ts`: interfaz `PuertoReloj` (`ahora(): Date`).
  - `src/backend/nucleo/puertos/salida/gestor-transacciones.ts`: interfaz `GestorTransacciones` (`ejecutarEnTransaccion<T>(operacion: () => Promise<T>): Promise<T>`).
  - `src/backend/nucleo/puertos/salida/repositorio-eventos.ts`: interfaz `RepositorioEventos` (`guardarEvento(evento: Evento): Promise<Evento>`).

### 3. Núcleo — Caso de uso (`src/backend/nucleo/casos-uso/`)
- `src/backend/nucleo/casos-uso/gestion-eventos.ts`: clase `GestionEventosUseCase` que implementa `PuertoGestionEventos`, inyectando por constructor `RepositorioEventos`, `GestorTransacciones` y `PuertoReloj`. Obtiene el instante actual desde `PuertoReloj.ahora()`, construye las entidades `Localidad` y `Evento` en estado `'borrador'`, persiste el agregado de forma atómica dentro de `GestorTransacciones` y retorna `EventoRegistradoSalidaDTO`.

### 4. Adaptadores de salida (`src/backend/adaptadores/salida/`)
- **Reloj (`adaptadores/salida/reloj/`):**
  - `src/backend/adaptadores/salida/reloj/control-reloj-demo.ts`: interfaz `ControlRelojDemo` (fuera de `nucleo/`, según `03-desarrollo.md` y `S-03`) para consultar el modo del reloj, fijar fecha/hora o adelantar minutos.
  - `src/backend/adaptadores/salida/reloj/adaptador-reloj-sistema.ts`: `AdaptadorRelojSistema` (implementa `PuertoReloj` con la hora real del sistema).
  - `src/backend/adaptadores/salida/reloj/adaptador-reloj-controlable.ts`: `AdaptadorRelojControlable` (implementa `PuertoReloj` y `ControlRelojDemo` en memoria para `EAC-03`).
- **Persistencia PostgreSQL (`adaptadores/salida/persistencia-postgres/`):**
  - `src/backend/adaptadores/salida/persistencia-postgres/gestor-transacciones-postgres.ts`: `GestorTransaccionesPostgres` sobre `pg.Pool` (propaga el `PoolClient` transaccional internamente con `AsyncLocalStorage` de `node:async_hooks` para ejecutar `BEGIN` / `COMMIT` / `ROLLBACK` sin filtrar tipos de `pg` a `nucleo/`).
  - `src/backend/adaptadores/salida/persistencia-postgres/mapeador-evento.ts`: *Data Mapper* explícito entre filas SQL de `eventos`/`localidades` y las entidades `Evento`/`Localidad`.
  - `src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts`: `RepositorioEventosPostgres` (implementa `RepositorioEventos` insertando `Evento` y sus `Localidad` con SQL parametrizado).

### 5. Adaptadores de entrada HTTP y composición (`src/backend/adaptadores/entrada/http/` y `configuracion/`)
- `src/backend/adaptadores/entrada/http/controlador-organizador.ts`: `ControladorHTTPOrganizador` con ruta Fastify `POST /api/organizador/eventos`; invoca `PuertoGestionEventos.registrarEventoEnBorrador`, responde `201 Created` con `EventoRegistradoSalidaDTO` o `400 Bad Request` ante `ErrorDominio` / esquema inválido.
- `src/backend/adaptadores/entrada/http/controlador-reloj-demo.ts`: `ControladorRelojDemo` con `GET /api/demo/reloj` y `POST /api/demo/reloj` (registrado para permitir a la SPA conocer si el reloj es controlable y fijar/adelantar la hora simulada en `MODO_RELOJ=controlable`, `S-03`, `EAC-03`).
- `src/backend/configuracion/contenedor.ts`: `ContenedorComposicion` que lee y valida `.env`, crea el `Pool` de PostgreSQL, selecciona `AdaptadorRelojSistema` o `AdaptadorRelojControlable`, instancia `GestionEventosUseCase` y construye la instancia Fastify con CORS y controladores registrados.
- `src/backend/servidor.ts`: punto de entrada ejecutable que levanta el servidor HTTP construido por `ContenedorComposicion`.

### 6. Frontend SPA (`src/frontend/` — React + Vite + TypeScript)
- `src/frontend/package.json`, `src/frontend/vite.config.ts`, `src/frontend/tsconfig.json`, `src/frontend/index.html`, `src/frontend/src/main.tsx`, `src/frontend/src/App.tsx`: configuración de la SPA y enrutamiento entre `/` y `/organizador`.
- `src/frontend/src/servicios/api.ts`: cliente `fetch` tipado hacia `POST /api/organizador/eventos` y `/api/demo/reloj`.
- `src/frontend/src/componentes/BarraRelojDemo.tsx`: barra superior visible cuando `MODO_RELOJ=controlable` que muestra la hora actual (`America/Bogota`) y permite fijar una fecha/hora o adelantar minutos al instante (`EAC-03`).
- `src/frontend/src/paginas/PaginaOrganizador.tsx`: pantalla en `/organizador` con el formulario para registrar en un solo paso un evento (`nombre`, `fecha`, `horaInicio`, `lugar`) y gestionar su lista de `1..*` localidades (`nombre`, `aforo`, `precioCOP`), mostrando el resumen del borrador recién creado (identificador, estado `borrador` y localidades) o el mensaje de error devuelto por el backend.
- `src/frontend/src/paginas/PaginaCartelera.tsx`: vista inicial en `/` para el comprador que en esta etapa confirma que los eventos en estado `borrador` no se exponen públicamente (se completará con el listado de publicados en `CU-03`).

## Flujo

Según `docs/drivers.md` (sección 7), `CU-01` no requiere diagrama `.puml` dedicado en `docs/diagramas/secuencias/` por ser una operación de registro transaccional sin proveedores externos. El flujo paso a paso entre componentes es:

1. **Captura en SPA (`/organizador`):** el Organizador diligencia en `PaginaOrganizador.tsx` los datos del evento (`nombre`, `fecha`, `horaInicio` en `America/Bogota`, `lugar`) y una o más localidades (`nombre`, `aforo`, `precioCOP`), y envía el formulario en un solo paso mediante `api.ts` (`POST /api/organizador/eventos`).
2. **Adaptador HTTP primario (`ControladorHTTPOrganizador`):** Fastify recibe el cuerpo JSON, verifica la estructura básica de tipos y traduce la petición a `RegistrarEventoEntradaDTO`, invocando `PuertoGestionEventos.registrarEventoEnBorrador(...)`.
3. **Consulta de tiempo por puerto (`GestionEventosUseCase` → `PuertoReloj`):** el caso de uso solicita `reloj.ahora()` (entregado por `AdaptadorRelojSistema` o por `AdaptadorRelojControlable` si `MODO_RELOJ=controlable`, reflejando sin espera cualquier ajuste previo hecho desde `BarraRelojDemo.tsx` → `ControladorRelojDemo`).
4. **Validación de invariantes en el dominio (`Localidad` y `Evento`):**
   - Se construye cada `Localidad` verificando `nombre.trim()` no vacío, `aforo` entero `> 0` y `precioCOP` entero `> 0`.
   - Se construye `Evento.crearBorrador(...)` verificando `nombre`, `fecha`, `horaInicio` y `lugar` obligatorios, al menos 1 localidad, ausencia de nombres de localidad duplicados dentro del mismo evento al comparar `nombre.trim().toLowerCase()`, e instante de inicio en `America/Bogota` (`UTC-5`) estrictamente posterior a `ahora`.
   - Si cualquier regla falla, se lanza `ErrorDominio` antes de escribir en base de datos; `ControladorHTTPOrganizador` responde `400 Bad Request` con el mensaje claro y no se persiste nada.
5. **Persistencia transaccional en PostgreSQL (`GestorTransaccionesPostgres` + `RepositorioEventosPostgres`):**
   - `GestionEventosUseCase` abre un bloque en `GestorTransacciones.ejecutarEnTransaccion(...)`.
   - `RepositorioEventosPostgres` ejecuta `INSERT` parametrizado en `eventos` (con `estado = 'borrador'`) seguido de los `INSERT` parametrizados en `localidades` asociados al `evento_id` generado. Si ocurre un fallo SQL, `GestorTransaccionesPostgres` ejecuta `ROLLBACK` garantizando atomicidad del paso único (`S-06`).
   - `mapeador-evento.ts` reconstruye la entidad `Evento` persistida con sus identificadores asignados.
6. **Respuesta a la interfaz web:** `GestionEventosUseCase` devuelve `EventoRegistradoSalidaDTO` (`estado: 'borrador'`); `ControladorHTTPOrganizador` responde `201 Created` y `PaginaOrganizador.tsx` presenta al organizador la confirmación con el identificador único y las localidades registradas, permaneciendo invisible en `/` (`PaginaCartelera.tsx`).

## Fuera de alcance

- Edición o borrado posterior de eventos creados en estado `borrador` (`S-06`, `DT-01`).
- Autenticación, inicio de sesión o control de acceso multi-organizador en `/organizador` (`S-04`, `DT-02`).
- Publicación de eventos (`CU-02`), consulta pública de eventos publicados en cartelera (`CU-03`), listado administrativo de todos los eventos con cupos y reservas (`CU-08`) y cancelación de eventos con reembolsos (`CU-09`).
- Reserva de boletas, consulta SIA, cobros por pasarela, webhooks de confirmación tardía, generación de códigos/QR y mensajería (`CU-04` a `CU-07`), junto con sus tablas (`compradores`, `reservas`, `pagos`, `boletas`) y adaptadores secundarios correspondientes.
- Localidades gratuitas (`precioCOP = 0`) o asientos numerados (`vision.md` sección 3).
- Suite de pruebas automatizadas (`RT-08`, `DT-04`); la verificación se ejecutará escenario por escenario en `specs/001-registrar-evento/validacion.md` durante la Fase 5.
