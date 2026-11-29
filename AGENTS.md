# AGENTS.md: Sistema de boletería para eventos culturales (Universidad de Caldas)

Reglas permanentes del proyecto. Se entregan manualmente al agente al inicio de cada sesión junto con `docs/arquitectura.md` usando `prompts/0-arranque.md`. Es corto a propósito: enlaza a `docs/` en lugar de copiar su contenido.

## Fuentes de verdad

- `docs/arquitectura.md`: mapa de visión, drivers, ADR, vistas 4+1, riesgos/deuda técnica y glosario.
- `docs/drivers.md` (sección 1): catálogo de casos de uso (`CU-01` a `CU-09`) con la columna `Se especifica en`.
- `docs/vistas/03-desarrollo.md`: componentes, rutas en `src/` y regla de dependencia hexagonal.
- `docs/equipo/convenciones-git-sdd-calidad.md`: convenciones de ramas, commits `T-xx`, Pull Requests y lista de verificación de calidad.
- `specs/`: una carpeta por caso de uso (`CU-NN` → `specs/0NN-nombre/`), con `spec.md`, `plan.md`, `tasks.md` y `validacion.md`.
- Regla *spec-anchored*: si el código contradice `spec.md`, gana `spec.md`. Si `spec.md` parece incorrecto o incompleto, detenerse y preguntar (no suponer).
- Los ADR en `docs/adr/` no se editan retroactivamente: si una decisión cambia, se escribe un ADR nuevo.

## Arquitectura

- Todo el código vive en `src/`: backend en `src/backend/` y frontend SPA en `src/frontend/`.
- Estilo del backend: Arquitectura Hexagonal (Puertos y Adaptadores, `ADR-001`) sobre Node.js LTS + TypeScript estricto + Fastify (`ADR-002`).
- Regla de dependencia (`RT-02`): `src/backend/nucleo/` (`dominio/`, `puertos/`, `casos-uso/`) no importa nada de `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode` ni `node:fs`. `nucleo/dominio/` no importa nada externo al lenguaje.
- Puertos como `interface` de TypeScript segregados por ISP en `src/backend/nucleo/puertos/entrada/` y `src/backend/nucleo/puertos/salida/`.
- Persistencia **real** en PostgreSQL local nativo (sin Docker) mediante `pg`, SQL parametrizado, *Data Mappers* explícitos y bloqueos cortos `SELECT ... FOR UPDATE` en orden canónico `evento → localidades → reservas` (`ADR-004`, `ADR-005`). **No usar repositorios en memoria como sustituto de PostgreSQL.**
- El tiempo es un puerto (`PuertoReloj`, `RT-05`, `ADR-005`): prohibido invocar `new Date()` o `Date.now()` dentro de `src/backend/nucleo/`.
- Proveedores externos simulados e intercambiables por `.env` (`RT-03`, `ADR-006`): `AdaptadorPasarelaA` / `AdaptadorPasarelaB`, `AdaptadorMensajeriaConsola` / `AdaptadorMensajeriaArchivo`, `AdaptadorSIASimulado`, `AdaptadorRelojSistema` / `AdaptadorRelojControlable` y `AdaptadorGeneradorBoletaQR`. Todo el ensamblaje ocurre exclusivamente en `src/backend/configuracion/contenedor.ts`.
- Frontend **real** en `src/frontend/` (SPA React + Vite + TypeScript, `ADR-003`, `RT-06`) con rutas `/` (comprador), `/organizador` y controles de demostración (reloj controlable y simulador de webhook tardío).
- No se usa ninguna tecnología, librería o componente que no esté aprobado en un ADR y declarado en `docs/vistas/03-desarrollo.md`.

## Convenciones de código

- TypeScript estricto (`strict: true`); Clean Code y SOLID (`RT-08`); un archivo cohesivo por entidad, puerto, caso de uso o adaptador.
- DTO explícitos en la entrada y en la salida de los puertos primarios (`nucleo/puertos/entrada/`).
- Nombres de entidades, estados, puertos y atributos según el Glosario (sección 10 de `docs/arquitectura.md`).
- Sin suite de pruebas automatizadas (`RT-08`): la validación se realiza escenario por escenario con evidencia real en `validacion.md`.

## Forma de trabajar

- Una fase o una sola tarea `T-xx` de `tasks.md` por sesión nueva.
- Ejecutar solo lo que pide el prompt de la fase indicada; no adelantar fases ni inventar requisitos (marcar `# [NECESITA ACLARACIÓN: pregunta concreta]` en `spec.md` o preguntar).
- En `plan.md` y `tasks.md` incluir siempre el corte vertical completo (dominio, puertos, casos de uso, adaptador PostgreSQL, controlador Fastify y pantalla React en `src/frontend/`).
- Al terminar una tarea `T-xx`: listar los archivos creados o cambiados, marcar `[x]` en `tasks.md`, proponer el mensaje de commit con el ID (`T-XX ... (CU-NN)`) y detenerse.
- No modificar archivos de `docs/` salvo indicación explícita (o actualización de la columna `Se especifica en` de `docs/drivers.md`).
