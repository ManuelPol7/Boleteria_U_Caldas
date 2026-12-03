# Sistema de boletería — Universidad de Caldas

Aplicación para publicar eventos culturales y consultar su cartelera. El objetivo del proyecto es cubrir el recorrido de compra de boletas y la gestión del organizador; la arquitectura y las reglas de negocio están documentadas antes de completar toda su implementación.

## Estado actual

En `src/` están implementadas las funciones de registro y publicación de eventos, la cartelera pública y controles de demostración para el reloj. El frontend contiene las rutas `/` y `/organizador`. Aunque existen especificaciones para reservas y pagos, sus casos de uso y endpoints todavía no están implementados en el código presente. Consulta el estado y alcance por caso de uso en [docs/drivers.md](docs/drivers.md) y [specs/](specs/).

## Arquitectura

El backend usa Node.js, TypeScript estricto y Fastify, organizado según Arquitectura Hexagonal. El núcleo (`dominio/`, `puertos/` y `casos-uso/`) no debe depender de adaptadores ni de infraestructura. PostgreSQL local nativo es la persistencia prevista; el ensamblaje de dependencias se realiza en `configuracion/contenedor.ts`. El frontend es una SPA de React, Vite y TypeScript.

```text
src/
├── backend/
│   ├── nucleo/
│   │   ├── dominio/
│   │   ├── puertos/entrada/
│   │   ├── puertos/salida/
│   │   └── casos-uso/
│   ├── adaptadores/
│   │   ├── entrada/http/
│   │   ├── salida/persistencia-postgres/
│   │   └── salida/reloj/
│   ├── configuracion/
│   └── servidor.ts
└── frontend/
    ├── package.json
    └── src/
        ├── componentes/
        ├── paginas/
        └── servicios/
```

La estructura anterior representa las carpetas que existen actualmente. La vista arquitectónica describe otros adaptadores planeados; no todos están creados todavía. Para las reglas de dependencia y los componentes aprobados, prevalecen [docs/arquitectura.md](docs/arquitectura.md) y [docs/vistas/03-desarrollo.md](docs/vistas/03-desarrollo.md).

## Requisitos y configuración local

- Node.js LTS compatible con la opción `--env-file-if-exists` usada por los scripts del backend, y npm.
- PostgreSQL local (la arquitectura especifica PostgreSQL 15 o posterior). No se usa Docker.
- La base `boleteria_db` debe existir antes de inicializar el esquema. `db:setup` crea las tablas, pero no crea la base de datos.

### Backend

Desde la raíz del repositorio:

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Copia `.env.example` como `.env` y ajusta `DATABASE_URL` a la instancia y credenciales locales de PostgreSQL. No subas `.env` al repositorio.
3. Con PostgreSQL iniciado y la base de datos ya creada, aplica el esquema:

   ```bash
   npm run db:setup
   ```

4. Inicia el servidor:

   ```bash
   npm run dev
   ```

El backend informa en consola la URL local al arrancar. Por defecto utiliza el puerto `3000`.

### Variables de entorno del backend

Los valores de ejemplo están en [.env.example](.env.example). El contenedor también valida las opciones al iniciar.

| Variable | Uso y valores |
|---|---|
| `DATABASE_URL` | Obligatoria; cadena de conexión PostgreSQL. El ejemplo apunta a `localhost:5432/boleteria_db` y debe ajustarse a la instalación local. |
| `PORT` | Puerto HTTP; opcional, por defecto `3000`. |
| `MODO_RELOJ` | `sistema` o `controlable`; por defecto `sistema` en el código. `controlable` habilita los controles de demostración. |
| `PASARELA_ACTIVA` | Acepta `pasarela_a` o `pasarela_b`; por defecto `pasarela_a`. La selección está prevista para adaptadores simulados. |
| `MENSAJERIA_ACTIVA` | Acepta `consola` o `archivo`; por defecto `consola`. |
| `RUTA_ARCHIVO_MENSAJERIA` | Ruta local del log cuando la mensajería es `archivo`; el código usa `./mensajeria.log` por defecto. |

`VITE_API_BASE_URL` se lee en el cliente frontend y, si no está definida, la API se consulta en `http://localhost:3000`. Esta variable no aparece en `.env.example`; la configuración de Vite debe hacerse en el entorno del frontend si se necesita cambiar esa URL.

### Frontend

En otra terminal, desde la raíz:

```bash
cd src/frontend
npm install
npm run dev
```

Vite muestra en la terminal la dirección local de la aplicación.

### Scripts disponibles

Desde la raíz, los scripts del backend definidos en `package.json` son:

| Comando | Propósito |
|---|---|
| `npm run dev` | Ejecutar el backend en modo desarrollo. |
| `npm run typecheck` | Verificar tipos del backend. |
| `npm run build` | Compilar el backend a `dist/`. |
| `npm start` | Ejecutar el backend compilado. |
| `npm run db:setup` | Aplicar el esquema PostgreSQL a la base existente. |

El manifiesto también declara `npm run db:seed`, pero su archivo destino `src/backend/adaptadores/salida/persistencia-postgres/seed-db.ts` no existe actualmente; por tanto, el sembrado de datos no está implementado y ese comando no puede ejecutarse correctamente.

Desde `src/frontend/`, `npm run dev` inicia Vite; `npm run typecheck` verifica tipos y `npm run build` verifica tipos y genera el frontend de producción. No hay una suite automatizada de pruebas configurada. Los scripts `ps1/validar-cu01.ps1` y `ps1/validar-cu02.ps1` son validaciones manuales de esos casos; requieren el backend y PostgreSQL preparados.

## Flujo de Git, SDD y Pull Requests

- Se usa GitHub Flow: partir de `main` actualizado, trabajar en una rama corta y proponer los cambios mediante Pull Request. No se hacen push directos a `main`; se requiere al menos una aprobación de otra persona.
- Nombres de rama en minúsculas, sin espacios ni tildes, con prefijo `docs/`, `chore/`, `feat/` o `fix/`. Para cambios generales de documentación como este README, la convención indica `chore/<tema>`.
- En implementación, una tarea `T-xx` corresponde a una sesión y un commit. Incluir el identificador de tarea y el caso de uso en el mensaje (`T-XX ... (CU-NN)`) y marcar `[x]` en su `tasks.md`. Las fases SDD tienen formatos propios documentados en [convenciones-git-sdd-calidad.md](docs/equipo/convenciones-git-sdd-calidad.md).
- Mantener `spec.md` sincronizada con el comportamiento; si hay contradicción con el código, la especificación es la fuente de verdad. Si la especificación no es clara, detenerse y pedir aclaración.
- El cuerpo del PR debe seguir [.github/pull_request_template.md](.github/pull_request_template.md), incluir `Closes #<número>` para cada issue resuelto y completar su lista de calidad. Usar *Create a merge commit* o *Rebase and merge*; no usar *Squash and merge* cuando se perdería la trazabilidad de varias tareas o fases.

## Guía rápida de documentación

- [docs/arquitectura.md](docs/arquitectura.md): visión arquitectónica, ADR, vistas, riesgos y glosario.
- [docs/drivers.md](docs/drivers.md): catálogo `CU-01` a `CU-09` y enlace de especificación por caso.
- [docs/vistas/](docs/vistas/): vistas lógica, procesos, desarrollo y física.
- [docs/adr/](docs/adr/): decisiones arquitectónicas aceptadas; no se reescriben retroactivamente.
- [docs/equipo/convenciones-git-sdd-calidad.md](docs/equipo/convenciones-git-sdd-calidad.md): ramas, commits, flujo SDD y revisión de PR.
- [specs/](specs/): especificaciones organizadas por caso de uso. Cuando aplique, cada carpeta reúne `spec.md`, `plan.md`, `tasks.md` y `validacion.md`; algunos casos aún no tienen todos esos documentos.
- [prompts/](prompts/): prompts de arranque y fases SDD.

Antes de una fase o tarea, revisar `AGENTS.md`, `docs/arquitectura.md` y el documento de proceso pertinente. No modificar un ADR existente para reflejar una decisión nueva: registrar la nueva decisión en otro ADR.
