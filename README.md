# Sistema de boletería — Universidad de Caldas

Aplicación web para publicar los eventos culturales de la Universidad de Caldas y vender sus boletas en línea: cartelera pública, reserva con descuento verificado en el SIA, pago con pasarela simulada, emisión de boletas con QR, consulta de reservas y gestión del organizador (registro, publicación, consulta de cupo y cancelación con reembolso automático).

## Estado actual (Iteración 2)

Los nueve casos de uso del catálogo están implementados de extremo a extremo (dominio, puertos, caso de uso, adaptador PostgreSQL, controlador Fastify y pantalla React):

| Caso de uso | Implementación | Especificación |
|---|---|---|
| `CU-01` Registrar evento en borrador | `POST /api/organizador/eventos` · pantalla `/organizador` | [specs/001-registrar-evento/](specs/001-registrar-evento/) |
| `CU-02` Publicar evento | `POST /api/organizador/eventos/:id/publicar` · `/organizador` | [specs/002-publicar-evento/](specs/002-publicar-evento/) |
| `CU-03` Consultar cartelera | `GET /api/cartelera` · `/` | [specs/003-consultar-cartelera/](specs/003-consultar-cartelera/) |
| `CU-04` Reservar boletas | `POST /api/reservas` · `/reservar` | [specs/004-reservar-boletas/](specs/004-reservar-boletas/) |
| `CU-05` Pagar una reserva | `GET /api/reservas/:codigo/resumen-pago`, `POST /api/reservas/:codigo/pagos` · `/pagar`, `/pagar/:codigo` | [specs/005-pagar-reserva/](specs/005-pagar-reserva/) |
| `CU-06` Confirmación asíncrona de pago | `POST /api/webhooks/pagos/:pasarelaId` · simulador de webhook (todas las pantallas) | [specs/006-confirmar-pago-asincrono/](specs/006-confirmar-pago-asincrono/) |
| `CU-07` Consultar reserva y boletas | `POST /api/reservas/consulta` · `/consultar` | [specs/007-consultar-reserva-boletas/](specs/007-consultar-reserva-boletas/) |
| `CU-08` Consultar eventos, cupo y reservas | `GET /api/organizador/eventos` · `/organizador` | [specs/008-consultar-eventos-admin/](specs/008-consultar-eventos-admin/) |
| `CU-09` Cancelar un evento | `POST /api/organizador/eventos/:eventoId/cancelar` · `/organizador` | [specs/009-cancelar-evento/](specs/009-cancelar-evento/) |

Proveedores externos simulados e intercambiables por `.env` (`ADR-006`): pasarelas `pasarela_a` / `pasarela_b`, mensajería por consola o archivo, SIA simulado, reloj del sistema o controlable y generador de código/QR de boleta. La evidencia de validación de cada caso está en el `validacion.md` de su carpeta en [specs/](specs/). El catálogo y la priorización están en [docs/drivers.md](docs/drivers.md).

## Arquitectura

El backend usa Node.js, TypeScript estricto y Fastify (`ADR-002`), organizado según Arquitectura Hexagonal (`ADR-001`). El núcleo (`dominio/`, `puertos/` y `casos-uso/`) no depende de adaptadores ni de infraestructura, y el tiempo se obtiene siempre del puerto `PuertoReloj`. La persistencia es PostgreSQL local nativo con `pg`, SQL parametrizado y bloqueos `SELECT ... FOR UPDATE` (`ADR-004`, `ADR-005`). Todo el ensamblaje ocurre en `configuracion/contenedor.ts`. El frontend es una SPA de React, Vite y TypeScript (`ADR-003`).

```text
src/
├── backend/
│   ├── servidor.ts                        # Punto de entrada: arranca Fastify con el contenedor
│   ├── configuracion/
│   │   └── contenedor.ts                  # Raíz de composición: lee .env y cablea todo
│   ├── nucleo/
│   │   ├── dominio/                       # evento, localidad, comprador, reserva, pago, boleta,
│   │   │                                  # politica-descuento, errores
│   │   ├── puertos/
│   │   │   ├── entrada/                   # puerto-gestion-eventos, puerto-consulta-boleteria,
│   │   │   │                              # puerto-reservar-boletas, puerto-pagar-reserva,
│   │   │   │                              # puerto-confirmar-pago-asincrono
│   │   │   └── salida/                    # repositorio-eventos, repositorio-reservas,
│   │   │                                  # repositorio-pagos-y-boletas, gestor-transacciones,
│   │   │                                  # puerto-pasarela-pago, puerto-mensajeria, puerto-sia,
│   │   │                                  # puerto-reloj, puerto-generador-qr
│   │   └── casos-uso/                     # gestion-eventos (CU-01, 02, 08, 09),
│   │                                      # consultar-boleteria (CU-03, 07), reservar-boletas (CU-04),
│   │                                      # pagar-reserva (CU-05), confirmar-pago-asincrono (CU-06)
│   └── adaptadores/
│       ├── entrada/http/                  # controlador-organizador, controlador-comprador,
│       │                                  # controlador-webhook, controlador-reloj-demo,
│       │                                  # traductor-errores-http
│       └── salida/
│           ├── persistencia-postgres/     # esquema.sql, setup-db, seed-db, repositorios,
│           │                              # mapeadores (Data Mappers) y gestor de transacciones
│           ├── pasarelas/                 # adaptador-pasarela-a, adaptador-pasarela-b,
│           │                              # catalogo-pasarelas (reembolso por el mismo medio)
│           ├── mensajeria/                # adaptador-mensajeria-consola, adaptador-mensajeria-archivo
│           ├── sia/                       # adaptador-sia-simulado, datos-semilla-sia
│           ├── reloj/                     # adaptador-reloj-sistema, adaptador-reloj-controlable,
│           │                              # control-reloj-demo
│           └── qr/                        # adaptador-generador-boleta-qr
└── frontend/
    ├── index.html, vite.config.ts, package.json
    └── src/
        ├── App.tsx, main.tsx, estilos.css
        ├── paginas/                       # PaginaCartelera, PaginaReserva, PagarReserva,
        │                                  # PaginaConsultaReserva, PaginaOrganizador
        ├── componentes/                   # FormularioReserva, BarraRelojDemo, SimuladorWebhookDemo
        └── servicios/api.ts               # Cliente HTTP (usa VITE_API_BASE_URL)
```

Las reglas de dependencia y los componentes aprobados se definen en [docs/arquitectura.md](docs/arquitectura.md) y [docs/vistas/03-desarrollo.md](docs/vistas/03-desarrollo.md); si este resumen y esos documentos difieren, prevalecen ellos.

### Rutas HTTP del backend

| Método y ruta | Caso de uso | Respuesta esperada |
|---|---|---|
| `GET /api/cartelera` | `CU-03` | `200` con los eventos `publicado`, sus localidades, precio y cupo disponible según el reloj. |
| `POST /api/reservas` | `CU-04` | `201` con la reserva `vigente` (código `RES-XXXXXXXXXXXX`, descuento y `expiraEn` en UTC); `409` si la venta está cerrada. |
| `GET /api/reservas/:codigo/resumen-pago` | `CU-05` | `200` con el resumen a pagar. |
| `POST /api/reservas/:codigo/pagos` | `CU-05` | Cuerpo opcional `{"opcionSimulada": "aprobado" \| "rechazado" \| "pendiente"}` (por defecto `aprobado`). `200` aprobado, `402` rechazado, `202` pendiente; `409` si hay un pago pendiente o la reserva venció. |
| `POST /api/reservas/consulta` | `CU-07` | Cuerpo `{"documento", "codigoReserva"}` o `{"documento", "correo"}`. `200` con `reservas[]` (boletas con `qrDataUrl`); `404` genérico si no hay coincidencias. |
| `POST /api/webhooks/pagos/:pasarelaId` | `CU-06` | Cuerpo `{"referenciaExterna", "estado": "aprobado" \| "rechazado"}`. |
| `GET /api/organizador/eventos` | `CU-08` | `200` con todos los eventos y, por localidad, aforo, boletas pagadas y reservas vigentes. |
| `POST /api/organizador/eventos` | `CU-01` | `201` con el evento en `borrador`. |
| `POST /api/organizador/eventos/:id/publicar` | `CU-02` | `200` con el evento `publicado`. |
| `POST /api/organizador/eventos/:eventoId/cancelar` | `CU-09` | `200` con `reservasCanceladas`, `reembolsosEjecutados` y `notificacionesEnviadas`. |
| `GET /api/demo/reloj` · `POST /api/demo/reloj` | Demostración (`EAC-03`) | Solo con `MODO_RELOJ=controlable`. Cuerpo `{"fechaHora": "2026-12-09 10:00"}` (hora de Bogotá) o `{"adelantarMinutos": 11}`. |

### Rutas del frontend

| Ruta | Pantalla |
|---|---|
| `/` | Cartelera pública (`CU-03`), con acceso a reservar. |
| `/reservar` | Formulario de reserva sin contraseña con consentimiento Ley 1581 (`CU-04`). |
| `/pagar`, `/pagar/:codigo` | Resumen y pago de una reserva con resultado simulado de pasarela (`CU-05`). |
| `/consultar` | Consulta de reservas y boletas con QR; reintento de pago rechazado (`CU-07`). |
| `/organizador` | Registro, publicación, consulta de cupo y cancelación de eventos (`CU-01`, `CU-02`, `CU-08`, `CU-09`). |

En todas las pantallas aparecen dos controles de demostración: la **barra del reloj controlable**, visible solo si el backend corre con `MODO_RELOJ=controlable`, y el **simulador de webhook de pasarela** (`CU-06`).

## Puesta en marcha desde cero

Los comandos se ejecutan desde la raíz del repositorio. Los bloques sirven igual en PowerShell, Git Bash o una terminal Linux/macOS, salvo donde se indica otra cosa.

### 1. Requisitos

- **Node.js LTS 22.9 o posterior** con npm. Los scripts del backend usan la opción `--env-file-if-exists`, que no existe en versiones anteriores. Verifica con `node --version`.
- **PostgreSQL 15 o posterior** instalado de forma nativa y en ejecución en `localhost:5432` (no se usa Docker). Verifica con `psql --version`.
- Git, para clonar el repositorio.

### 2. Crear la base de datos `boleteria_db`

`npm run db:setup` crea las tablas, pero **no crea la base de datos**. Créala una sola vez con el usuario administrador de PostgreSQL (pide la contraseña definida al instalarlo):

```bash
psql -U postgres -h localhost -c "CREATE DATABASE boleteria_db;"
```

Si `psql` no está en el `PATH` en Windows, usa la ruta completa (por ejemplo `"C:\Program Files\PostgreSQL\17\bin\psql.exe"`) o crea la base desde pgAdmin. Si la base ya existe, el comando muestra un error que puedes ignorar.

### 3. Configurar las variables de entorno

**Backend** (archivo `.env` en la raíz, a partir de [.env.example](.env.example)):

```bash
# Git Bash / Linux / macOS
cp .env.example .env
```

```powershell
# PowerShell
Copy-Item .env.example .env
```

Abre `.env` y ajusta como mínimo el usuario y la contraseña de `DATABASE_URL`. `.env` está en `.gitignore`; no lo subas al repositorio.

| Variable | Valores | Valor en `.env.example` | Uso |
|---|---|---|---|
| `DATABASE_URL` | Cadena de conexión PostgreSQL | `postgresql://postgres:postgres@localhost:5432/boleteria_db` | **Obligatoria**: sin ella el backend no arranca. |
| `PORT` | Entero 1–65535 | `3000` | Puerto HTTP del backend (por defecto `3000`). |
| `MODO_RELOJ` | `sistema` \| `controlable` | `controlable` | `controlable` habilita `/api/demo/reloj` y la barra de reloj del frontend. Si se omite, el código usa `sistema`. |
| `PASARELA_ACTIVA` | `pasarela_a` \| `pasarela_b` | `pasarela_a` | Pasarela que reciben los **nuevos** cobros. Los reembolsos se hacen por la pasarela original de cada pago (`S-09`). |
| `MENSAJERIA_ACTIVA` | `consola` \| `archivo` | `consola` | `consola` escribe las notificaciones en la terminal del backend; `archivo` las añade al archivo indicado abajo. |
| `RUTA_ARCHIVO_MENSAJERIA` | Ruta local | `./mensajeria.log` | Solo se usa con `MENSAJERIA_ACTIVA=archivo`. |

El contenedor valida estos valores al arrancar y detiene el backend con un mensaje claro si alguno es inválido. Los cambios en `.env` exigen reiniciar el backend.

**Frontend** (opcional): el cliente lee `VITE_API_BASE_URL` y, si no está definida, usa `http://localhost:3000`. Solo hace falta configurarla si el backend corre en otra dirección o puerto. En ese caso crea `src/frontend/.env` con una línea como esta:

```dotenv
VITE_API_BASE_URL=http://localhost:3000
```

Este archivo también está ignorado por Git. Vite solo lo lee al arrancar, así que reinicia `npm run dev` del frontend después de cambiarlo.

### 4. Instalar dependencias

```bash
npm install
npm install --prefix src/frontend
```

### 5. Crear el esquema y cargar los datos de demostración

```bash
npm run db:setup
npm run db:seed
```

`db:setup` es idempotente (`CREATE TABLE IF NOT EXISTS`). `db:seed` **borra** los datos de las tablas de la aplicación y vuelve a cargar el conjunto descrito en [Datos de demostración](#datos-de-demostración-npm-run-dbseed). Al terminar debe mostrar `Datos de demostración sembrados: 8 eventos, 6 compradores, 10 reservas.`

### 6. Arrancar backend y frontend

En una terminal (backend, desde la raíz):

```bash
npm run dev
```

Debe aparecer el registro `API Backend activa en http://localhost:3000 (MODO_RELOJ=controlable)`.

En otra terminal (frontend):

```bash
npm run dev --prefix src/frontend
```

Vite sirve la aplicación en `http://localhost:5173`.

### 7. Verificación rápida

El backend no expone una ruta de salud dedicada. La cartelera sirve como comprobación, porque responde `200` solo si el servidor y la conexión a PostgreSQL funcionan:

```bash
curl http://localhost:3000/api/cartelera          # 200: cinco eventos publicados de la semilla
curl http://localhost:3000/api/organizador/eventos # 200: los ocho eventos (borrador, publicado, cancelado)
curl http://localhost:3000/api/demo/reloj          # 200 con {"modo":"controlable", ...}; 404 si MODO_RELOJ=sistema
```

En PowerShell usa `curl.exe` en lugar de `curl`, o `Invoke-RestMethod http://localhost:3000/api/cartelera`. Abre luego `http://localhost:5173`: la cartelera debe listar los eventos publicados y la barra del reloj debe aparecer arriba.

### Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `DATABASE_URL es obligatoria` | No existe `.env` en la raíz o le falta la variable (paso 3). |
| `password authentication failed` / `database "boleteria_db" does not exist` | Credenciales de `DATABASE_URL` incorrectas o base sin crear (paso 2). |
| `relation "eventos" does not exist` | Falta `npm run db:setup` (paso 5). |
| `bad option: --env-file-if-exists` | Versión de Node.js anterior a la requerida (paso 1). |
| La barra de reloj no aparece | El backend corre con `MODO_RELOJ=sistema`; cambia a `controlable` y reinícialo. |
| El frontend muestra errores de red | El backend no está arrancado o `VITE_API_BASE_URL` apunta a otra dirección. |

## Scripts disponibles

| Comando (desde la raíz) | Propósito |
|---|---|
| `npm run dev` | Ejecutar el backend en modo desarrollo (recarga al guardar). |
| `npm run typecheck` | Verificar tipos del backend. |
| `npm run build` / `npm start` | Compilar el backend a `dist/` y ejecutarlo compilado. |
| `npm run db:setup` | Aplicar el esquema PostgreSQL a la base existente. |
| `npm run db:seed` | Vaciar las tablas y cargar los datos de demostración (idempotente). |
| `npm run db:seed -- --empty` | Dejar las tablas vacías (lista vacía de `CU-03`/`CU-08`). |

Desde `src/frontend/`: `npm run dev` (Vite), `npm run typecheck` y `npm run build` (verifica tipos y genera `dist/`). No hay una suite de pruebas automatizadas (`RT-08`). La validación se hace escenario por escenario en el `validacion.md` de cada caso de uso. Los scripts `ps1/validar-cu01.ps1` y `ps1/validar-cu02.ps1` automatizan validaciones manuales de esos casos y requieren el backend y PostgreSQL en marcha.

## Datos de demostración (`npm run db:seed`)

El sembrador está en `src/backend/adaptadores/salida/persistencia-postgres/seed-db.ts`. Requiere `DATABASE_URL` y el esquema aplicado con `npm run db:setup`.

- **Idempotente:** en una sola transacción ejecuta `TRUNCATE ... RESTART IDENTITY` sobre `boletas`, `pagos`, `reservas`, `compradores`, `localidades` y `eventos`, y vuelve a insertar el mismo conjunto. Puede ejecutarse varias veces seguidas: los identificadores siempre empiezan en `1` y no se duplican filas. **Borra cualquier dato existente** en esas tablas.
- **Modo vacío:** `npm run db:seed -- --empty` solo vacía las tablas.

### Documentos del SIA simulado

El SIA es un adaptador simulado (`src/backend/adaptadores/salida/sia/datos-semilla-sia.ts`) y no se guarda en PostgreSQL. Cualquier documento que no esté en esta tabla se clasifica como `EXTERNO` (0 %). El descuento se aplica a una sola boleta por comprador y evento.

| Documento | Nombre en el SIA | `TipoPublico` | Descuento |
|---|---|---|---|
| `1053789012` | Laura Gómez | `ESTUDIANTE` | 50 % |
| `1053111222` | Mateo Londoño | `ESTUDIANTE` | 50 % |
| `1053654321` | Andrés Salgado | `EGRESADO` | 30 % |
| `1053333444` | Camila Osorio | `EGRESADO` | 30 % |
| `1053999888` | Valentina Ríos | `AMBOS` (doble vínculo) | 50 % |
| `1053555666` | Julián Restrepo | `AMBOS` (doble vínculo) | 50 % |
| Cualquier otro (p. ej. `1098765432`, `79123456`) | — | `EXTERNO` | 0 % |

### Eventos y localidades

Los identificadores son fijos porque la semilla reinicia las secuencias.

| `eventoId` | Evento | Fecha y hora | Lugar | Estado | Localidades (`localidadId`: nombre, aforo, precio COP) |
|---|---|---|---|---|---|
| 1 | Conferencia de Patrimonio Cultural | 2026-12-22 18:00 | Auditorio Tulio Gomez Estrada | `borrador` | 1: General, 120, 10 000 |
| 2 | Concierto Sinfonico U. de Caldas | 2026-12-15 19:00 | Teatro 8 de Junio | `publicado` | 2: Platea, 100, 30 000 · 3: General, 250, 15 000 |
| 3 | Festival de Jazz | 2026-12-18 20:00 | Plaza Principal | `cancelado` | 4: Unica, 300, 20 000 |
| 4 | Recital de Cuerdas | 2026-12-18 19:00 | Sala Carlos Pinzon | `borrador` | 5: General, 40, 10 000 |
| 5 | Recital de Piano | 2026-12-18 19:00 | Sala Carlos Pinzon | `publicado` | 6: General, 40, 10 000 |
| 6 | Recital de Guitarra | 2026-12-19 17:00 | Sala Carlos Pinzon | `publicado` | 7: General, 10, 15 000 |
| 7 | Foro de Literatura | 2026-12-10 18:00 | Auditorio Tulio Gomez Estrada | `publicado` | 8: Unica, 60, 10 000 |
| 8 | Muestra Escenica | 2026-12-18 19:05 | Teatro 8 de Junio | `publicado` | 9: Platea, 50, 25 000 |

### Compradores (todos con consentimiento Ley 1581)

El `tipo_publico` de cada comprador se obtiene del SIA simulado al sembrar, así la base coincide siempre con el adaptador.

| Documento | Correo | Celular | `TipoPublico` |
|---|---|---|---|
| `1053789012` | estudiante@ucaldas.edu.co | 3109876543 | `ESTUDIANTE` |
| `1053654321` | egresado@alumni.ucaldas.edu.co | 3124567890 | `EGRESADO` |
| `1053999888` | doble.vinculo@ucaldas.edu.co | 3156789012 | `AMBOS` |
| `1053111222` | mateo.londono@ucaldas.edu.co | 3001112222 | `ESTUDIANTE` |
| `1098765432` | ana.gomez@correo.com | 3105550101 | `EXTERNO` |
| `79123456` | carlos.mejia@correo.com | 3205550202 | `EXTERNO` |

### Reservas, pagos y boletas

El valor ya incluye el descuento sobre una sola boleta. Cada reserva `pagada` tiene un pago `aprobado` y boletas `emitida` con `codigoUnico` aleatorio, que se regenera en cada ejecución. La reserva del evento cancelado tiene el pago `reembolsado` y las boletas `anulada`. Las referencias de pago usan el prefijo `SEED-` para no chocar con las de las pasarelas simuladas (`sim-pasarela_a-N`, `sim-pasarela_b-N`).

| Código | Evento / localidad | Comprador | Boletas | Valor (descuento) | Estado | Pago |
|---|---|---|---|---|---|---|
| `RES-CU08-PAGADA-4A` | Concierto / Platea | `1098765432` | 4 | 120 000 (0) | `pagada` | `pasarela_a` `SEED-A-0001` `aprobado` |
| `RES-CU08-PAGADA-4B` | Concierto / Platea | `79123456` | 4 | 120 000 (0) | `pagada` | `pasarela_b` `SEED-B-0001` `aprobado` |
| `RES-CU08-PAGADA-2` | Concierto / Platea | `1053789012` | 2 | 45 000 (15 000) | `pagada` | `pasarela_a` `SEED-A-0002` `aprobado` |
| `RES-CU08-CANCELADA-2` | Concierto / Platea | `1098765432` | 2 | 60 000 (0) | `cancelada` | — |
| `RES-CU08-VENCIDA-1` | Concierto / Platea | `79123456` | 1 | 30 000 (0) | `vencida` | — |
| `RES-CU08-EXPIRADA-3` | Concierto / Platea | `1053999888` | 3 | 75 000 (15 000) | `vigente`, expira 2026-12-01 10:10 | — |
| `RES-CU08-VIGENTE-4` | Concierto / Platea | `1053654321` | 4 | 111 000 (9 000) | `vigente`, expira 2026-12-01 10:20 | — |
| `RES-CU08-FORO-PAGADA-4` | Foro / Unica | `1053789012` | 4 | 35 000 (5 000) | `pagada` | `pasarela_b` `SEED-B-0002` `aprobado` |
| `RES-CU08-JAZZ-CANCELADA-4` | Festival de Jazz / Unica | `1098765432` | 4 | 80 000 (0) | `cancelada` | `pasarela_b` `SEED-B-0003` `reembolsado` |
| `RES-CU08-MUESTRA-VIGENTE-4` | Muestra / Platea | `1053111222` | 4 | 87 500 (12 500) | `vigente`, expira 2026-12-18 19:00 | — |

Las reservas `vigente` con `expiraEn` pasado se dejan así a propósito. El sistema evalúa los vencimientos contra `PuertoReloj` al consultar u operar, sin tareas programadas. Relojes sugeridos con `MODO_RELOJ=controlable`:

- `2026-12-01 10:15`: en la Platea del concierto hay 10 boletas pagadas y una reserva vigente de 4; `RES-CU08-EXPIRADA-3` ya no ocupa cupo.
- `2026-12-18 18:50` y luego `2026-12-18 19:00`: la reserva vigente de Muestra Escenica deja de contar al adelantar el reloj (`EAC-03`).

## Guía de demostración guiada

Este recorrido sirve para la sustentación: cubre `CU-01` a `CU-09`, `EAC-03` y el intercambio de pasarela. Usa solo los datos de `npm run db:seed`, así que los resultados son reproducibles.

**Preparación** (antes de cada ensayo):

1. En `.env`: `MODO_RELOJ=controlable`, `PASARELA_ACTIVA=pasarela_a`, `MENSAJERIA_ACTIVA=consola`.
2. Ejecuta `npm run db:seed` y arranca backend y frontend (pasos 6 y 7). Ten visible la terminal del backend: ahí aparecen las notificaciones de mensajería y los reembolsos simulados.
3. Abre `http://localhost:5173`. El reloj controlable arranca con la hora real en cada reinicio del backend. **Fíjalo en `2026-12-09 10:00`** con la barra de reloj. También puedes usar `POST /api/demo/reloj` con `{"fechaHora": "2026-12-09 10:00"}`. Así todos los eventos publicados están a la venta sin importar el día de la sustentación.

### Paso 1. Cartelera pública (`CU-03`)

En `/` se ven solo los cinco eventos `publicado`: Concierto Sinfonico, Recital de Piano, Recital de Guitarra, Foro de Literatura y Muestra Escenica. No aparecen los borradores (Conferencia, Recital de Cuerdas) ni el Festival de Jazz cancelado. El cupo disponible descuenta las boletas pagadas y las reservas vigentes no expiradas. Por ejemplo, Foro / Unica muestra 56 de 60.

### Paso 2. Organizador: consultar, registrar y publicar (`CU-08`, `CU-01`, `CU-02`)

1. En `/organizador` se listan los ocho eventos con su estado. En Concierto / Platea se ven 10 boletas pagadas: `RES-CU08-PAGADA-4A`, `-4B` y `-2`. Con el reloj en 2026-12-09, las reservas `RES-CU08-EXPIRADA-3` y `RES-CU08-VIGENTE-4` ya expiraron y no cuentan como vigentes.
2. Publica **Recital de Cuerdas** (borrador). Vuelve a `/`: ahora aparece en la cartelera.
3. Opcional: registra un evento nuevo con una o varias localidades. Queda en `borrador` y no aparece en la cartelera hasta publicarlo.

### Paso 3. Reserva con descuento SIA (`CU-04`)

Desde la cartelera, elige **Concierto Sinfonico → General** (`eventoId` 2, `localidadId` 3, 15 000 COP) y reserva con:

| Campo | Valor |
|---|---|
| Documento | `1053111222` (Mateo Londoño, `ESTUDIANTE`) |
| Correo | `mateo.londono@ucaldas.edu.co` |
| Celular | `3001112222` |
| Boletas | `2` |
| Consentimiento Ley 1581 | marcado |

Resultado esperado (HTTP 201): la reserva queda `vigente` con `tipoPublico: "ESTUDIANTE"`, `descuentoAplicadoCOP: 7500` (50 % de una sola boleta) y `valorTotalCOP: 22500`. El código tiene la forma `RES-` seguida de 12 caracteres hexadecimales, por ejemplo `RES-F6D9A3FDCE0E`. Anota el código. La API devuelve las fechas en UTC: `expiraEn: "2026-12-09T15:10:00.000Z"` corresponde a las 10:10 en Bogotá, 10 minutos después del reloj.

Para contrastar:

- `1053333444` (Camila Osorio, `EGRESADO`; correo nuevo, por ejemplo `camila.osorio@ucaldas.edu.co`) en **Recital de Piano / General** con 2 boletas: descuento 3 000, total 17 000.
- Un documento externo, como `1098765432` (`ana.gomez@correo.com` / `3105550101`), en la misma localidad con 1 boleta: descuento 0, total 10 000.

### Paso 4. Pago con pasarela A (`CU-05`)

Cada pasarela simulada numera sus referencias desde `1` cada vez que arranca el backend. Si sigues la guía en orden, las referencias coinciden con las indicadas aquí.

1. En `/pagar/<código>` revisa el resumen (22 500 COP) y elige el resultado simulado **rechazado**. Respuesta HTTP 402: `estadoPago: "rechazado"`, referencia `sim-pasarela_a-1`, sin boletas. La reserva sigue `vigente` para reintentar.
2. Reintenta con **aprobado**. Respuesta HTTP 200: `estadoPago: "aprobado"`, `pasarelaId: "pasarela_a"`, referencia `sim-pasarela_a-2` y 2 boletas con `codigoUnico` aleatorio de 32 caracteres hexadecimales y QR (`qrDataUrl`). La terminal del backend muestra la notificación `Boletas emitidas: { "correoComprador": "mateo.londono@ucaldas.edu.co", ... }`.

### Paso 5. Pago pendiente y confirmación asíncrona (`CU-06`)

1. Reserva con `1053654321` / `egresado@alumni.ucaldas.edu.co` / `3124567890` en **Recital de Guitarra / General** (`eventoId` 6, `localidadId` 7), 1 boleta: total 10 500 con 4 500 de descuento. Paga con resultado **pendiente**: HTTP 202, `estadoPago: "pendiente"`, referencia `sim-pasarela_a-3`. Un nuevo intento de pago devuelve HTTP 409 `La reserva tiene un pago pendiente y no admite nuevos intentos.`
2. En el **simulador de webhook** elige `pasarela_a`, referencia `sim-pasarela_a-3` y estado `aprobado`. Respuesta HTTP 200: `estadoPago: "aprobado"`, `estadoReserva: "pagada"`, `reembolsoEjecutado: false` y las boletas emitidas.
3. Variante tardía: con el mismo comprador reserva otra boleta en Recital de Guitarra. Esta vez no hay descuento (total 15 000), porque el beneficio ya se usó en ese evento. Paga con **pendiente** (referencia `sim-pasarela_a-4`) y adelanta el reloj **11 minutos** con la barra (10:11): la reserva vence, y un nuevo intento de pago devuelve HTTP 409 `La reserva venció antes de iniciar el pago.` Envía después el webhook `aprobado` con `sim-pasarela_a-4`. Como aún hay cupo y el evento no ha iniciado, el pago se confirma (`estadoReserva: "pagada"`, `reembolsoEjecutado: false`). Reenviar el mismo webhook responde `idempotente: true` sin emitir boletas nuevas. Si no hubiera cupo o el evento ya hubiera iniciado, el pago se reembolsaría automáticamente por la misma pasarela y se notificaría (`S-09`).

### Paso 6. Intercambio a pasarela B sin tocar el núcleo (`EAC-01`)

1. Detén el backend (`Ctrl+C`), cambia `.env` a `PASARELA_ACTIVA=pasarela_b` y vuelve a arrancarlo con `npm run dev`. Opcionalmente cambia también `MENSAJERIA_ACTIVA=archivo` para que las notificaciones vayan a `./mensajeria.log`. Si no quieres editar `.env`, una variable definida en la terminal tiene prioridad sobre el archivo: `$env:PASARELA_ACTIVA='pasarela_b'; npm run dev` en PowerShell o `PASARELA_ACTIVA=pasarela_b npm run dev` en Bash.
2. El reinicio devuelve el reloj a la hora real: **fíjalo otra vez en `2026-12-09 10:00`**. Las reservas del paso 3 siguen en la base.
3. Reserva y paga con **aprobado** como en los pasos 3 y 4, con `1053999888` / `doble.vinculo@ucaldas.edu.co` / `3156789012` en **Recital de Piano / General**, 1 boleta: `tipoPublico: "AMBOS"`, descuento 5 000, total 5 000. La respuesta muestra `pasarelaId: "pasarela_b"` y referencia `sim-pasarela_b-1`. Los pagos anteriores de `pasarela_a` conservan su `pasarelaId` para reembolsarse por el mismo medio (se ve en el paso 9).

### Paso 7. Consultar reserva y boletas (`CU-07`)

En `/consultar`:

- Documento `1053111222` + el código de la reserva del paso 3: estado `pagada`, último pago `aprobado` por 22 500 y 2 boletas `emitida` con QR.
- Documento `1053789012` + correo `estudiante@ucaldas.edu.co`: lista `RES-CU08-FORO-PAGADA-4` (Foro, 4 boletas) y `RES-CU08-PAGADA-2` (Concierto, 2 boletas), todas con QR.
- Un documento que no coincide con el código, por ejemplo `79123456` con el código del paso 3, devuelve HTTP 404 `No se encontraron reservas asociadas a los datos ingresados.` sin revelar datos de otros compradores (`RN-04`).
- Reintento: paga la reserva de Camila Osorio del paso 3 con **rechazado** (ahora por `sim-pasarela_b-2`) y consúltala con `1053333444` + su código. Sigue `vigente`, su último pago aparece `rechazado` y la pantalla ofrece el botón **Pagar / Reintentar pago** (`puedeIniciarPago: true`).

### Paso 8. Reloj controlable y cierre de venta (`EAC-03`)

1. Fija el reloj en `2026-12-18 18:50`. En la cartelera, **Muestra Escenica / Platea** muestra 46 de 50, porque `RES-CU08-MUESTRA-VIGENTE-4` sigue vigente.
2. Fíjalo en `2026-12-18 19:00`. Esa reserva expira y el cupo vuelve a 50 sin ninguna tarea programada.
3. Adelanta **5 minutos** (19:05). Muestra Escenica alcanza su hora de inicio y su venta queda cerrada (`PA-04`): reservar en ella devuelve HTTP 409 `La venta está cerrada por inicio del evento.` Recital de Piano y Recital de Cuerdas (19:00) ya habían cerrado su venta en el paso anterior.

Los eventos con la venta cerrada siguen en la cartelera, marcados como **Venta cerrada** (`ventaCerrada: true`). En estas fechas también aparecen así el Foro y el Concierto; solo Recital de Guitarra (19 de diciembre) sigue disponible.

### Paso 9. Cancelar un evento (`CU-09`)

1. Vuelve a fijar el reloj en `2026-12-09 10:00`.
2. En `/organizador`, pulsa **Cancelar evento** sobre **Concierto Sinfonico U. de Caldas** y confirma.
3. Resultado esperado: HTTP 200 con `estado: "cancelado"`, `reservasCanceladas: 4`, `reembolsosEjecutados: 4` y `notificacionesEnviadas: 4`, y el Concierto sale de la cartelera. Cada reserva pagada se reembolsa por **su propia pasarela**, aunque la activa sea `pasarela_b`. La terminal del backend lo registra así:

   ```text
   [pasarela_a] Reembolso simulado ejecutado: referencia=SEED-A-0001, montoCOP=120000
   [pasarela_b] Reembolso simulado ejecutado: referencia=SEED-B-0001, montoCOP=120000
   [pasarela_a] Reembolso simulado ejecutado: referencia=SEED-A-0002, montoCOP=45000
   [pasarela_a] Reembolso simulado ejecutado: referencia=sim-pasarela_a-2, montoCOP=22500
   ```

   A continuación aparece una notificación `Cancelación de evento: { "correoComprador": ..., "huboReembolso": true, ... }` para cada comprador: ana.gomez, carlos.mejia, estudiante y mateo.londono. Las reservas `vigente` del concierto cuyo `expiraEn` ya pasó (`RES-CU08-EXPIRADA-3` y `RES-CU08-VIGENTE-4`) no entran en el conteo de canceladas, y al consultarlas aparecen como `vencida`.
4. En `/consultar` con `1053111222` y el código del paso 3, la reserva aparece `cancelada`, el evento `cancelado`, el último pago `reembolsado` y las boletas `anulada`. Cancelar de nuevo el mismo evento devuelve HTTP 409 `El evento ya se encuentra cancelado.`

Para repetir la demostración desde cero: detén el backend, ejecuta `npm run db:seed` y vuelve a la preparación.

## Flujo de Git, SDD y Pull Requests

- Se usa GitHub Flow: partir de `main` actualizado, trabajar en una rama corta y proponer los cambios mediante Pull Request. No se hacen push directos a `main`; se requiere al menos una aprobación de otra persona.
- Nombres de rama en minúsculas, sin espacios ni tildes, con prefijo `docs/`, `chore/`, `feat/` o `fix/`. Los cambios generales de documentación, como este README, usan `chore/<tema>`.
- En implementación, una tarea `T-xx` corresponde a una sesión y un commit. El mensaje incluye el identificador de tarea y el caso de uso (`T-XX ... (CU-NN)`) y se marca `[x]` en su `tasks.md`. Las fases SDD tienen formatos propios documentados en [convenciones-git-sdd-calidad.md](docs/equipo/convenciones-git-sdd-calidad.md).
- `spec.md` debe estar sincronizada con el comportamiento. Si contradice el código, la especificación es la fuente de verdad. Si no es clara, hay que detenerse y pedir aclaración.
- El cuerpo del PR sigue [.github/pull_request_template.md](.github/pull_request_template.md), incluye `Closes #<número>` para cada issue resuelto y completa su lista de calidad. Usar *Create a merge commit* o *Rebase and merge*; no usar *Squash and merge* cuando se perdería la trazabilidad de varias tareas o fases.

## Guía rápida de documentación

- [docs/arquitectura.md](docs/arquitectura.md): visión arquitectónica, ADR, vistas, riesgos y glosario.
- [docs/drivers.md](docs/drivers.md): catálogo `CU-01` a `CU-09`, escenarios de calidad y priorización.
- [docs/vistas/](docs/vistas/): vistas lógica, procesos, desarrollo y física.
- [docs/adr/](docs/adr/): decisiones arquitectónicas aceptadas; no se reescriben retroactivamente.
- [docs/equipo/convenciones-git-sdd-calidad.md](docs/equipo/convenciones-git-sdd-calidad.md): ramas, commits, flujo SDD y revisión de PR.
- [specs/](specs/): una carpeta por caso de uso con `spec.md`, `plan.md`, `tasks.md` y `validacion.md`.
- [prompts/](prompts/): prompts de arranque y fases SDD.

Antes de una fase o tarea, revisa `AGENTS.md`, `docs/arquitectura.md` y el documento de proceso pertinente. No modifiques un ADR existente para reflejar una decisión nueva: regístrala en otro ADR.
