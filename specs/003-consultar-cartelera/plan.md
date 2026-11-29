# Plan: 003 Consultar cartelera

## Decisiones que aplican

- **ADR-001 — Arquitectura Hexagonal (Puertos y Adaptadores) (`RT-01`, `RT-02`, `PA-01`):** toda la lógica de negocio de la cartelera (ordenamiento cronológico con desempate determinista, cálculo de cupo disponible nunca negativo y determinación de `"Venta cerrada"` frente a la hora de inicio) reside en `src/backend/nucleo/` sin importar nada de `adaptadores/`, `configuracion/`, `fastify` ni `pg`.
- **ADR-002 — Backend sobre Node.js LTS con TypeScript estricto y Fastify (`RT-02`, `RT-07`, `RT-08`):** comunicación entre el adaptador HTTP y el núcleo mediante la interfaz `PuertoConsultaBoleteria` y DTO explícitos en TypeScript estricto (`strict: true`); Fastify queda confinado a `adaptadores/entrada/http/`.
- **ADR-003 — Interfaz web SPA en React con Vite y TypeScript (`RT-06`, `OB-01`, `EAC-03`, `RN-04`, `RN-05`, `S-03`):** pantalla pública del comprador en la ruta `/` (`PaginaCartelera.tsx`) sin contraseña ni captura de datos personales para consultar la oferta, mostrando precios transparentes en COP, cupo disponible actualizado (incluyendo `0` cupos / agotado), estado `"Venta cerrada"` cuando corresponde y refresco automático al ajustar la barra del reloj controlable.
- **ADR-004 — Persistencia en PostgreSQL local nativo con `pg` y *Data Mappers* explícitos (`RT-04`, `RT-08`, `OB-02`, `PA-02`):** consultas reales en PostgreSQL (sin repositorios en memoria) con SQL parametrizado (`$1, $2...`) y mapeadores explícitos para leer eventos publicados con sus localidades en orden de registro y contabilizar boletas ocupadas en reservas.
- **ADR-005 — Integridad de cupo por marca `expiraEn` y tiempo como puerto `PuertoReloj` (`RT-05`, `OB-02`, `EAC-03`, `RN-02`, `S-03`, `S-06`, `PA-04`):** prohibición absoluta de `new Date()` y `Date.now()` en `src/backend/nucleo/`. Tanto la liberación inmediata del cupo de reservas cuyos 10 minutos expiraron (`expiraEn <= reloj.ahora()`) como el cierre de venta a partir de la hora de inicio del evento en `America/Bogota` (`UTC-5`, `fechaHoraActual >= horaInicio`) se evalúan en cada consulta contra `PuertoReloj.ahora()`, sin procesos `cron` ni esperas en tiempo real.
- **ADR-006 — Raíz de composición guiada por `.env` (`RT-03`, `PA-05`):** ensamblaje de `RepositorioEventosPostgres`, `RepositorioReservasPostgres`, `PuertoReloj` (`AdaptadorRelojSistema` o `AdaptadorRelojControlable`), `ConsultarBoleteriaUseCase` y `ControladorHTTPComprador` exclusivamente en `src/backend/configuracion/contenedor.ts`.
- **Vistas arquitectónicas de referencia:**
  - [Contexto (`contexto.md`)](../../docs/contexto.md): interacción pública HTTP del actor `Comprador` sin cuenta ni contraseña (`OB-01`, `RN-04`).
  - [Vista lógica (`01-logica.md`)](../../docs/vistas/01-logica.md): entidades `Evento` (`borrador`, `publicado`, `cancelado`), `Localidad` (`nombre`, `aforo`, `precioCOP`) y estados de `Reserva` (`vigente`, `pagada`, `vencida`, `cancelada`), con nombres apegados al [Glosario](../../docs/arquitectura.md#10-glosario).
  - [Vista de procesos (`02-procesos.md`)](../../docs/vistas/02-procesos.md): flujo `SPA React` ↔ `API Backend Fastify` (`HTTP/JSON`) ↔ `PostgreSQL` (`pg`).
  - [Vista de desarrollo (`03-desarrollo.md`)](../../docs/vistas/03-desarrollo.md): responsabilidades y dependencias permitidas de `ControladorHTTPComprador`, `PuertoConsultaBoleteria`, `ConsultarBoleteriaUseCase`, `RepositorioEventos`, `RepositorioReservas` y `PuertoReloj`.
  - [Vista física (`04-fisica.md`)](../../docs/vistas/04-fisica.md): ejecución local nativa sobre Node.js LTS, Vite y servicio PostgreSQL configurados por `.env`.

## Componentes

Recorrido vertical completo respetando estrictamente los componentes y rutas declarados en [03-desarrollo.md](../../docs/vistas/03-desarrollo.md):

### 1. Núcleo — Dominio (`src/backend/nucleo/dominio/` — cero imports externos)
- `src/backend/nucleo/dominio/localidad.ts`: entidad `Localidad` (`id`, `nombre`, `aforo`, `precioCOP`) con cálculo puro de cupo disponible (`Math.max(0, aforo - boletasOcupadas)`) e identificación de localidad agotada (`cupoDisponible === 0`), conservando el orden original de registro dentro del evento.
- `src/backend/nucleo/dominio/evento.ts`: entidad `Evento` con métodos puros para evaluar si la venta está cerrada frente al instante `ahora: Date` en huso `America/Bogota` (`UTC-5`, verdadero cuando `ahora >= instanteInicioBogota`, sin invocar el reloj del lenguaje) y para comparar dos eventos en orden cronológico ascendente por `fecha` y `horaInicio` desempatando determinísticamente por identificador de registro.

### 2. Núcleo — Puertos (`src/backend/nucleo/puertos/`)
- **Entrada (`nucleo/puertos/entrada/`):**
  - `src/backend/nucleo/puertos/entrada/puerto-consulta-boleteria.ts`: interfaz `PuertoConsultaBoleteria` con la operación `consultarCartelera(consulta: ConsultarCarteleraEntradaDTO): Promise<ConsultarCarteleraSalidaDTO>` y sus DTO explícitos (`ConsultarCarteleraEntradaDTO`, `ConsultarCarteleraSalidaDTO`, `EventoCarteleraSalidaDTO`, `LocalidadCarteleraSalidaDTO` con `id`, `nombre`, `precioCOP`, `cupoDisponible` y `agotada`, además de `ventaCerrada` y estado comercial visible `"Venta cerrada"` en el evento cuando aplica).
- **Salida (`nucleo/puertos/salida/`):**
  - `src/backend/nucleo/puertos/salida/repositorio-eventos.ts`: contrato `RepositorioEventos` ampliado con `listarEventosPublicados(): Promise<Evento[]>`, retornando los eventos en estado `'publicado'` con sus localidades en el orden original en que fueron registradas.
  - `src/backend/nucleo/puertos/salida/repositorio-reservas.ts`: interfaz `RepositorioReservas` segregada por ISP con la operación de lectura para obtener la cantidad de boletas ocupadas por localidad frente al instante `ahora: Date` (contabilizando únicamente reservas en estado `'pagada'` y reservas en estado `'vigente'` con `expiraEn > ahora`).
  - `src/backend/nucleo/puertos/salida/puerto-reloj.ts`: interfaz `PuertoReloj` (`ahora(): Date`).

### 3. Núcleo — Caso de uso (`src/backend/nucleo/casos-uso/`)
- `src/backend/nucleo/casos-uso/consultar-boleteria.ts`: clase `ConsultarBoleteriaUseCase` que implementa `PuertoConsultaBoleteria` inyectando por constructor `RepositorioEventos`, `RepositorioReservas` y `PuertoReloj`. Consulta `ahora = reloj.ahora()`, obtiene los eventos en estado `'publicado'`, aplica el orden cronológico ascendente en `America/Bogota` con desempate por identificador de registro, consulta las boletas ocupadas vigentes/pagadas de sus localidades evaluadas contra `ahora`, proyecta para cada localidad su `cupoDisponible` exacto (manteniendo visibles las localidades y eventos en `0` cupos) y marca `ventaCerrada` cuando `ahora >= horaInicio`, devolviendo `ConsultarCarteleraSalidaDTO`.

### 4. Adaptadores de salida (`src/backend/adaptadores/salida/`)
- **Persistencia PostgreSQL (`adaptadores/salida/persistencia-postgres/`):**
  - `src/backend/adaptadores/salida/persistencia-postgres/esquema.sql` y `src/backend/adaptadores/salida/persistencia-postgres/setup-db.ts`: actualización idempotente (`CREATE TABLE IF NOT EXISTS`) para asegurar en PostgreSQL las tablas `compradores` y `reservas` (con columnas de estado y `expira_en` coherentes con `01-logica.md` y `ADR-005`) junto a `eventos` y `localidades`, permitiendo consultar ocupación real en `CU-03`.
  - `src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts` y `src/backend/adaptadores/salida/persistencia-postgres/mapeador-evento.ts`: consulta SQL parametrizada sobre `eventos` (`WHERE estado = $1` con `'publicado'`, excluyendo `'borrador'` y `'cancelado'`) y `localidades` preservando el orden original de inserción de las localidades y el desempate determinista por identificador de registro del evento.
  - `src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts`: clase `RepositorioReservasPostgres` que implementa `RepositorioReservas` mediante SQL parametrizado (`pg`), sumando `cantidad_boletas` agrupada por `localidad_id` únicamente para filas con `estado = 'pagada'` o `(estado = 'vigente' AND expira_en > $2)`, ignorando reservas con `expira_en <= $2` y reservas en estado `'cancelada'`.
- **Reloj (`adaptadores/salida/reloj/`):**
  - `src/backend/adaptadores/salida/reloj/adaptador-reloj-sistema.ts` y `src/backend/adaptadores/salida/reloj/adaptador-reloj-controlable.ts`: implementaciones de `PuertoReloj` para operación normal y demostración (`MODO_RELOJ=controlable`, `EAC-03`).

### 5. Adaptadores de entrada HTTP y composición (`src/backend/adaptadores/entrada/http/` y `configuracion/`)
- `src/backend/adaptadores/entrada/http/controlador-comprador.ts`: clase `ControladorHTTPComprador` con la ruta Fastify `GET /api/cartelera` de acceso público (sin requerir autenticación ni datos personales, `RN-04`), que invoca `PuertoConsultaBoleteria.consultarCartelera({})` y responde `200 OK` con `ConsultarCarteleraSalidaDTO`.
- `src/backend/adaptadores/entrada/http/controlador-reloj-demo.ts`: endpoint `/api/demo/reloj` usado en modo demostración (`MODO_RELOJ=controlable`) para adelantar o fijar el reloj y verificar `EAC-03` sin espera en tiempo real (`S-03`).
- `src/backend/configuracion/contenedor.ts`: `ContenedorComposicion` actualizado para instanciar `RepositorioReservasPostgres`, inyectar `RepositorioEventosPostgres`, `RepositorioReservasPostgres` y el `PuertoReloj` activo en `ConsultarBoleteriaUseCase`, y registrar las rutas de `ControladorHTTPComprador`.

### 6. Frontend SPA (`src/frontend/` — React + Vite + TypeScript)
- `src/frontend/src/servicios/api.ts`: cliente HTTP tipado con la función `obtenerCartelera()` hacia `GET /api/cartelera`.
- `src/frontend/src/paginas/PaginaCartelera.tsx`: pantalla pública del comprador en `/` que consume `obtenerCartelera()` y presenta:
  - Mensaje informativo de cartelera vacía cuando existen `0` eventos publicados.
  - Tarjetas/listado de eventos publicados en el orden entregado por el núcleo (`nombre`, `fecha`, `horaInicio` en `America/Bogota` y `lugar`), manteniendo visibles todos los eventos publicados.
  - Lista de localidades en su orden original de registro con `nombre`, `precioCOP` en pesos colombianos y `cupoDisponible` (mostrando explícitamente `0 cupos disponibles` / `"Agotado"` sin ocultar la localidad ni el evento cuando el cupo llega a `0`).
  - Etiqueta explícita `"Venta cerrada"` y botón/acción de iniciar reserva deshabilitado cuando `ventaCerrada` es verdadero (`fechaHoraActual >= horaInicio`), así como opción deshabilitada en localidades con `0` cupos disponibles y habilitada en eventos vigentes con cupo disponible.
- `src/frontend/src/componentes/BarraRelojDemo.tsx` y `src/frontend/src/App.tsx`: sincronización de refresco para que al fijar o adelantar la hora en `BarraRelojDemo.tsx`, `PaginaCartelera.tsx` vuelva a consultar `GET /api/cartelera` de inmediato y refleje con `0` segundos de espera en tiempo real la liberación de cupo vencido y el cambio a `"Venta cerrada"` (`ADR-003`, `EAC-03`).

## Flujo

Conforme a [drivers.md](../../docs/drivers.md#7-escenarios-1) (sección 7), `CU-03` es una consulta lineal sobre PostgreSQL sin integraciones con proveedores externos ni bloqueos de escritura concurrente, por lo que no requiere un diagrama `.puml` separado en `docs/diagramas/secuencias/`. El flujo paso a paso entre componentes es:

1. **Acceso público en la SPA (`/`):** el Comprador abre `PaginaCartelera.tsx` (o ajusta la hora desde `BarraRelojDemo.tsx` en modo demostración, disparando la recarga automática) sin autenticarse ni ingresar datos personales; `api.ts` ejecuta `GET /api/cartelera`.
2. **Adaptador HTTP primario (`ControladorHTTPComprador`):** Fastify recibe la petición y delega la consulta en `PuertoConsultaBoleteria.consultarCartelera({})`.
3. **Obtención del tiempo por puerto (`ConsultarBoleteriaUseCase` → `PuertoReloj`):** el caso de uso invoca `reloj.ahora()` (resuelto por `AdaptadorRelojSistema` o `AdaptadorRelojControlable` según `.env`), obteniendo el instante de referencia único para toda la consulta.
4. **Recuperación de eventos publicados (`RepositorioEventosPostgres`):** el repositorio ejecuta SQL parametrizado sobre PostgreSQL seleccionando únicamente eventos con `estado = 'publicado'` (omitiendo `'borrador'` y `'cancelado'`) y sus localidades asociadas en el orden original de registro; `mapeador-evento.ts` reconstruye las entidades `Evento` y `Localidad`. Si no hay eventos publicados, `ConsultarBoleteriaUseCase` retorna de inmediato la lista vacía (`[]`).
5. **Conteo de ocupación vigente y pagada (`RepositorioReservasPostgres`):** para los identificadores de localidad de los eventos publicados, el repositorio ejecuta una consulta SQL parametrizada pasando `ahora` (`$2`) y suma `cantidad_boletas` únicamente de las reservas con `estado = 'pagada'` o `(estado = 'vigente' AND expira_en > $2)`, dejando fuera reservas expiradas (`expira_en <= $2`) y reservas `'cancelada'`.
6. **Aplicación de reglas del dominio (`Evento` y `Localidad`):**
   - Los eventos publicados se ordenan en orden cronológico ascendente según su fecha y hora de inicio en `America/Bogota` (`UTC-5`), desempatando por identificador de registro ascendente.
   - Cada `Evento` evalúa `estaVentaCerrada(ahora)` (`ahora >= instanteInicioBogota`).
   - Cada `Localidad` (en su orden original de registro) calcula `calcularCupoDisponible(boletasOcupadas)` garantizando un entero `>= 0` y conservando visibles las localidades y eventos con `0` cupos disponibles.
7. **Respuesta HTTP y renderizado en React:** `ControladorHTTPComprador` devuelve `200 OK` con `ConsultarCarteleraSalidaDTO` y `PaginaCartelera.tsx` muestra los eventos, precios en COP, cupos disponibles (`0` / agotado cuando aplica) o el mensaje de cartelera vacía, habilitando o deshabilitando la opción de iniciar reservas según `ventaCerrada` y `cupoDisponible`.

## Fuera de alcance

- Creación de eventos en borrador (`CU-01`, cubierto en `specs/001-registrar-evento/`) y publicación de eventos (`CU-02`, cubierto en `specs/002-publicar-evento/`).
- Creación de reservas temporales, captura de datos del comprador con consentimiento Ley 1581 y consulta de descuentos académicos en el SIA (`CU-04`, que se integrará desde la acción de reservar habilitada en la cartelera).
- Procesamiento de pagos en pasarela, confirmaciones asíncronas tardías y emisión/envío de boletas con QR (`CU-05`, `CU-06`).
- Consulta privada de reservas y boletas mediante `documento` + código/correo (`CU-07`, que ampliará `PuertoConsultaBoleteria` y `ConsultarBoleteriaUseCase` en su propia especificación).
- Consulta administrativa de eventos en todos los estados con desglose de reservas (`CU-08`) y cancelación de eventos con reembolsos (`CU-09`).
- Filtros de búsqueda, paginación, cuentas de usuario con contraseña o asientos numerados (`vision.md` sección 3).
- Suite de pruebas automatizadas (`RT-08`, `DT-04`); la verificación se realizará escenario por escenario en `specs/003-consultar-cartelera/validacion.md` durante la Fase 5.
