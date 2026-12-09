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

Abre `.env` y ajusta como mínimo el usuario y la contraseña de `DATABASE_URL`. `.env` está en `.gitignore`;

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
