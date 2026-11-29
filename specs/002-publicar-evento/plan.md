# Plan: 002 Publicar evento

## Decisiones que aplican

- **ADR-001 — Arquitectura Hexagonal (`RT-01`, `RT-02`, `PA-01`):** las reglas de transición de estado (`borrador → publicado`) y la inmutabilidad de localidades residen en `src/backend/nucleo/` sin depender de frameworks, base de datos ni adaptadores.
- **ADR-002 — Backend Node.js LTS + TypeScript estricto + Fastify (`RT-02`, `RT-07`, `RT-08`):** comunicación con el núcleo mediante puertos (`interface`) y DTO explícitos; Fastify se limita al adaptador HTTP de entrada.
- **ADR-003 — Frontend SPA en React + Vite + TypeScript (`RT-06`, `OB-06`, `EAC-03`, `S-03`, `S-04`, `S-06`):** acción de publicación desde `/organizador`, visualización del estado `publicado` con sus localidades en solo lectura e integración con la barra del reloj controlable.
- **ADR-004 — Persistencia en PostgreSQL local nativo (`RT-04`, `RT-08`, `PA-02`):** consulta y actualización de estado sobre PostgreSQL mediante `pg`, consultas parametrizadas y mapeadores explícitos, sin modificar las localidades registradas.
- **ADR-005 — Concurrencia y tiempo como puerto `PuertoReloj` (`RT-05`, `EAC-03`, `PA-04`, `PA-06`):** validación de vigencia temporal del evento frente a `PuertoReloj` (sin usar el reloj directo del lenguaje en `nucleo/`) y actualización transaccional con bloqueo por fila (`FOR UPDATE`) sobre el evento.
- **ADR-006 — Composición guiada por `.env` (`RT-03`, `PA-05`):** ensamblaje de repositorios, reloj, caso de uso y controladores centralizado en `configuracion/contenedor.ts`.
- **Vistas arquitectónicas:** [01-logica.md](../../docs/vistas/01-logica.md) (ciclo de vida de `Evento` e inmutabilidad de `Localidad`), [02-procesos.md](../../docs/vistas/02-procesos.md), [03-desarrollo.md](../../docs/vistas/03-desarrollo.md) y [04-fisica.md](../../docs/vistas/04-fisica.md).

## Componentes

Recorrido vertical completo sobre los componentes definidos en `docs/vistas/03-desarrollo.md`:

### 1. Núcleo — Dominio (`src/backend/nucleo/dominio/`)
- `src/backend/nucleo/dominio/errores.ts`: errores de dominio para distinguir evento inexistente frente a rechazos por regla de negocio (estado inválido o fecha/hora vencida).
- `src/backend/nucleo/dominio/localidad.ts`: entidad `Localidad` inmutable una vez creada.
- `src/backend/nucleo/dominio/evento.ts`: entidad `Evento` con la regla de publicación que exige estado actual `borrador`, verifica que la fecha y hora de inicio (`America/Bogota`) sean posteriores a la hora actual entregada por el reloj, cambia el estado a `publicado` e impide cualquier modificación de sus localidades.

### 2. Núcleo — Puertos (`src/backend/nucleo/puertos/`)
- `src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts`: contrato de entrada `PuertoGestionEventos` y DTO de solicitud/respuesta para publicar un evento a partir de su identificador.
- `src/backend/nucleo/puertos/salida/repositorio-eventos.ts`: contrato `RepositorioEventos` con operaciones para recuperar un evento por identificador bajo bloqueo transaccional y persistir su cambio de estado.
- `src/backend/nucleo/puertos/salida/gestor-transacciones.ts`: contrato `GestorTransacciones` para ejecutar la lectura y actualización de forma atómica.
- `src/backend/nucleo/puertos/salida/puerto-reloj.ts`: contrato `PuertoReloj` para obtener la fecha y hora actual.

### 3. Núcleo — Caso de uso (`src/backend/nucleo/casos-uso/`)
- `src/backend/nucleo/casos-uso/gestion-eventos.ts`: `GestionEventosUseCase`, que coordina la consulta de la hora en `PuertoReloj`, la búsqueda del evento dentro de `GestorTransacciones`, la transición de estado en la entidad `Evento` y la actualización en `RepositorioEventos`.

### 4. Adaptadores de salida (`src/backend/adaptadores/salida/`)
- `src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts`: implementación en PostgreSQL de la búsqueda del evento con sus localidades (bajo bloqueo de fila) y de la actualización de su estado, apoyada en `mapeador-evento.ts` y `gestor-transacciones-postgres.ts`.
- `src/backend/adaptadores/salida/reloj/adaptador-reloj-sistema.ts` y `src/backend/adaptadores/salida/reloj/adaptador-reloj-controlable.ts`: implementaciones de `PuertoReloj` para operación normal y demostración (`EAC-03`).

### 5. Adaptadores de entrada HTTP y composición (`src/backend/adaptadores/entrada/http/` y `configuracion/`)
- `src/backend/adaptadores/entrada/http/controlador-organizador.ts`: `ControladorHTTPOrganizador` con la ruta HTTP para publicar un evento por su identificador y traducir los resultados o errores de dominio a respuestas HTTP (sin exponer rutas de edición de localidades).
- `src/backend/adaptadores/entrada/http/controlador-reloj-demo.ts`: endpoint de demostración para ajustar el reloj controlable (`S-03`, `EAC-03`).
- `src/backend/configuracion/contenedor.ts`: `ContenedorComposicion` que inyecta los adaptadores activos en `GestionEventosUseCase` y registra los controladores HTTP.

### 6. Frontend SPA (`src/frontend/`)
- `src/frontend/src/servicios/api.ts`: cliente HTTP del frontend para invocar el endpoint de publicación de eventos.
- `src/frontend/src/paginas/PaginaOrganizador.tsx`: vista administrativa `/organizador` que permite solicitar la publicación de un evento, refleja el cambio de estado a `publicado`, muestra sus localidades únicamente en modo de solo lectura y presenta los mensajes de rechazo cuando la operación no es válida.
- `src/frontend/src/componentes/BarraRelojDemo.tsx`: control en pantalla para adelantar el reloj controlable durante la validación de `EAC-03`.

## Flujo

1. **Solicitud desde la interfaz web:** en `PaginaOrganizador.tsx` (`/organizador`), el organizador acciona la publicación de un evento y `api.ts` envía la petición HTTP al backend con el identificador del evento.
2. **Recepción en adaptador primario:** `ControladorHTTPOrganizador` recibe la solicitud y delega la operación a `PuertoGestionEventos` (`GestionEventosUseCase`).
3. **Consulta de hora actual:** `GestionEventosUseCase` obtiene el instante actual a través de `PuertoReloj` (reloj del sistema o reloj controlable).
4. **Recuperación transaccional:** dentro de `GestorTransacciones`, `RepositorioEventosPostgres` busca y bloquea el evento junto con sus localidades en PostgreSQL. Si el evento no existe, el caso de uso informa el error y el controlador devuelve respuesta de recurso no encontrado.
5. **Reglas de negocio en el dominio:** la entidad `Evento` valida que su estado sea `borrador` (rechazando si ya está `publicado` o `cancelado`) y que su fecha y hora de inicio en `America/Bogota` sean posteriores a la hora actual. Si cumple, cambia su estado a `publicado` manteniendo sus localidades intactas e inmutables.
6. **Persistencia y respuesta:** `RepositorioEventosPostgres` actualiza el estado en la base de datos, la transacción se confirma y `ControladorHTTPOrganizador` responde a `PaginaOrganizador.tsx`, donde el evento se visualiza como `publicado` con sus localidades en solo lectura.

## Fuera de alcance

- Registro inicial de eventos en borrador (`CU-01`, cubierto en `specs/001-registrar-evento/`).
- Edición de datos del evento o modificación, adición o eliminación de localidades en cualquier estado (`S-06`, `DT-01`).
- Consulta pública de la cartelera con cálculo de cupo disponible (`CU-03`).
- Listado administrativo completo de eventos con cupos y reservas (`CU-08`) y cancelación de eventos (`CU-09`).
- Reserva, pago, confirmación asíncrona y consulta de boletas con QR (`CU-04` a `CU-07`).
- Autenticación de organizador (`S-04`, `DT-02`) y pruebas automatizadas (`RT-08`, `DT-04`).
