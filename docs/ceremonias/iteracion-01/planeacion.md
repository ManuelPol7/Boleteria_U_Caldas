# Acta de planeación — Iteración 1 (`v0.1`)

**Equipo:** CS·Code Solutions  
**Proyecto:** Sistema de boletería para los eventos culturales de la Universidad de Caldas  
**Iteración:** Iteración 1 (sábado 28 de noviembre al viernes 4 de diciembre de 2026)  
**Plazo interno de cierre de tareas:** miércoles 2 de diciembre de 2026 (2 días antes de la revisión, según [normas.md](../../equipo/normas.md#6-entregas-internas))  
**Fecha de la sesión:** 28/11/2026 · **Modalidad:** Presencial / Videollamada de arranque  
**Convoca y registra:** Daniel Cardona (Líder de equipo)  
**Conduce capacidad y selección:** Camilo Niño (Gerente de planeación)

---

## 1. Asistentes y roles TSPi

| Integrante | Rol TSPi | Responsabilidad clave en la iteración | Asistencia |
|---|---|---|---|
| Carlos Daniel Cardona Acosta | Líder de equipo | Convoca ceremonias, registra actas de planeación y revisión, coordina bloqueos | Sí |
| Manuel Alejandro Hurtado González | Gerente de desarrollo | Custodia `docs/`, revisa y aprueba cada `plan.md` frente a la arquitectura | Sí |
| Camilo Niño Gálvez | Gerente de planeación | Administra GitHub Projects, capacidad, sub-issues (`<= 4 h`) y seguimiento | Sí |
| Jacobo Arroyave Ortiz | Gerente de calidad y proceso | Vigila regla de dependencia (`RT-02`) en PRs y aprueba cada `validacion.md` | Sí |
| Manuel Alejandro Portilla López | Gerente de soporte | Administra ramas, protección de `main`, `.env` / `.env.example`, `db:setup` / `db:seed` y `README.md` | Sí |

---

## 2. Objetivo de la Iteración 1 (`v0.1`)

Construir y validar de extremo a extremo (`PostgreSQL local + API Fastify Hexagonal + SPA React/Vite`) el andamiaje fundacional del sistema y los primeros cinco casos de uso del flujo principal: registro de eventos en borrador (`CU-01`), publicación en cartelera (`CU-02`), consulta pública con cupo vigente (`CU-03`), reserva temporal con consulta al SIA y control de concurrencia `SELECT ... FOR UPDATE` (`CU-04`), y pago de reserva intercambiable por `.env` entre dos pasarelas simuladas con emisión de boletas QR y mensajería (`CU-05`), demostrando además el vencimiento sin espera mediante el reloj controlable (`RT-05`, `EAC-03`).

---

## 3. Capacidad del equipo en la Iteración 1

Se descuenta el tiempo fijo destinado a gestión del rol TSPi, ceremonias semanales/diarias y revisiones cruzadas de Pull Requests (máximo 1 día hábil por PR):

| Integrante | Rol TSPi | Horas totales disponibles | Gestión TSPi, ceremonias y revisión de PRs | Capacidad neta para tareas SDD (`T-xx`) |
|---|---|---:|---:|---:|
| Camilo Niño | Gerente de planeación | 15.0 h | 2.0 h | **13.0 h** |
| Jacobo Arroyave | Gerente de calidad y proceso | 12.0 h | 2.0 h | **10.0 h** |
| Daniel Cardona | Líder de equipo | 10.0 h | 2.0 h | **8.0 h** |
| Manuel Hurtado | Gerente de desarrollo | 10.0 h | 2.0 h | **8.0 h** |
| Manuel Portilla | Gerente de soporte | 10.0 h | 1.5 h | **8.5 h** |
| **Total equipo** | | **57.0 h** | **9.5 h** | **47.5 h** |

---

## 4. Selección de ítems del Backlog

Todos los casos de uso (`CU-01` a `CU-09`) de [drivers.md](../../drivers.md#1-catálogo-de-casos-de-uso) se registran como issues padre en el tablero de GitHub Projects. La distribución por iteración acordada según la matriz de priorización es:

### 4.1 Seleccionados para la Iteración 1 (`v0.1`)

| ID | Caso de uso | Prioridad en matriz | Carpeta SDD | Estado de descomposición | Horas estimadas |
|---|---|---|---|---|---:|
| **CU-01** | Registrar evento en borrador *(incluye andamiaje base del proyecto)* | Hacer ya | [specs/001-registrar-evento/](../../../specs/001-registrar-evento/) | Completado (`T-01` a `T-14`) | **18.0 h** |
| **CU-02** | Publicar evento | Hacer ya | `specs/002-publicar-evento/` | *(pendiente)* | *(pendiente)* |
| **CU-03** | Consultar cartelera | Hacer ya | `specs/003-consultar-cartelera/` | *(pendiente)* | *(pendiente)* |
| **CU-04** | Reservar boletas | Atender primero | `specs/004-reservar-boletas/` | *(pendiente)* | *(pendiente)* |
| **CU-05** | Pagar una reserva | Atender primero | `specs/005-pagar-reserva/` | *(pendiente)* | *(pendiente)* |

### 4.2 Diferidos en Backlog para la Iteración 2 (`v1.0`)

| ID | Caso de uso | Prioridad en matriz | Motivo para programar en Iteración 2 |
|---|---|---|---|
| **CU-06** | Procesar confirmación asíncrona de pago / pago tardío | Atender primero | Requiere primero los puertos y tablas de reservas, pagos y pasarelas construidos en `CU-04` y `CU-05`. |
| **CU-07** | Consultar reserva y boletas | Hacer ya | Complementa la consulta web post-compra sobre las entidades creadas en `CU-04` y `CU-05`. |
| **CU-09** | Cancelar un evento | Hacer ya | Reutiliza los puertos de reembolso y mensajería que quedan listos al cerrar `CU-05` y `CU-06`. |
| **CU-08** | Consultar eventos, cupo y reservas | Si sobra tiempo | Consulta administrativa detallada secundaria; se aborda tras asegurar los flujos transaccionales. |

---

## 5. Desglose de tareas estimadas (sub-issues `<= 4 horas`)

Cada tarea corresponde 1 a 1 con un sub-issue en GitHub Projects y termina en un commit individual (`T-XX ... (CU-NN)`). Ninguna tarea individual supera el límite máximo de **4.0 horas**.

### 5.1 `CU-01` — Registrar evento en borrador ([tasks.md](../../../specs/001-registrar-evento/tasks.md))

| Sub-issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---:|
| `T-01` | Configuración inicial del backend Node.js y TypeScript estricto (`.env.example`) | Soporte / Base | Manuel Portilla | 1.0 h |
| `T-02` | `ErrorDominio` y entidad `Localidad` con invariantes de aforo y precio en COP | Dominio | Jacobo Arroyave | 1.0 h |
| `T-03` | Entidad `Evento` y reglas de creación en estado `borrador` (`America/Bogota`) | Dominio | Jacobo Arroyave | 1.5 h |
| `T-04` | Puertos secundarios `PuertoReloj`, `GestorTransacciones` y `RepositorioEventos` | Puertos salida | Camilo Niño | 1.0 h |
| `T-05` | Puerto primario `PuertoGestionEventos` y DTOs de entrada/salida | Puertos entrada | Camilo Niño | 1.0 h |
| `T-06` | Caso de uso `GestionEventosUseCase` para registrar evento en borrador | Caso de uso | Manuel Hurtado | 1.5 h |
| `T-07` | `AdaptadorRelojSistema`, `AdaptadorRelojControlable` e interfaz `ControlRelojDemo` | Adaptador salida | Manuel Portilla | 1.0 h |
| `T-08` | `esquema.sql` (`eventos`/`localidades`), `setup-db.ts` y `GestorTransaccionesPostgres` | Adaptador PostgreSQL | Manuel Portilla | 1.5 h |
| `T-09` | Mapeador explícito y `RepositorioEventosPostgres` con SQL parametrizado | Adaptador PostgreSQL | Manuel Portilla | 1.0 h |
| `T-10` | Controladores HTTP Fastify de organizador y reloj de demostración | Adaptador HTTP | Manuel Hurtado | 1.5 h |
| `T-11` | Raíz de composición `ContenedorComposicion` (`.env`) y `servidor.ts` | Composición | Camilo Niño | 1.0 h |
| `T-12` | Base SPA React + Vite, cliente API, `BarraRelojDemo` y `PaginaCartelera` base | Frontend SPA | Daniel Cardona | 2.5 h |
| `T-13` | Pantalla `/organizador` con formulario de evento y localidades dinámicas en un paso | Frontend SPA | Daniel Cardona | 1.5 h |
| `T-14` | Validación extremo a extremo escenario por escenario (`validacion.md` spec 001) | Validación SDD | Jacobo Arroyave | 1.0 h |
| **Subtotal `CU-01`** | | | | **18.0 h** |

### 5.2 `CU-02` — Publicar evento
- *(pendiente — se completará al generar `specs/002-publicar-evento/tasks.md`)*

### 5.3 `CU-03` — Consultar cartelera
- *(pendiente — se completará al generar `specs/003-consultar-cartelera/tasks.md`)*

### 5.4 `CU-04` — Reservar boletas
- *(pendiente — se completará al generar `specs/004-reservar-boletas/tasks.md`)*

### 5.5 `CU-05` — Pagar una reserva
- *(pendiente — se completará al generar `specs/005-pagar-reserva/tasks.md`)*

---

## 6. Balance parcial de capacidad por integrante

| Integrante | Capacidad neta (`T-xx`) | Asignado en `CU-01` | Disponible para `CU-02`..`CU-05` |
|---|---:|---:|---:|
| Camilo Niño | 13.0 h | 3.0 h | **10.0 h** |
| Jacobo Arroyave | 10.0 h | 3.5 h | **6.5 h** |
| Daniel Cardona | 8.0 h | 4.0 h | **4.0 h** |
| Manuel Hurtado | 8.0 h | 3.0 h | **5.0 h** |
| Manuel Portilla | 8.5 h | 4.5 h | **4.0 h** |
| **Total equipo** | **47.5 h** | **18.0 h** | **29.5 h** |

---

## 7. Riesgos de la iteración y acuerdos de proceso

1. **Bloqueo por andamiaje inicial (`CU-01`):** `T-01` a `T-05` son prerrequisito del resto de capas; se prioriza su ejecución y merge en las primeras 24 horas de la iteración.
2. **Regla de dependencia y calidad en PR (`RT-02`, `RN-03`):** todo PR debe referenciar su sub-issue con `Closes #<id>`, ser aprobado por un integrante distinto del autor en máximo 1 día hábil y fusionarse con **Create a merge commit** o **Rebase and merge** (prohibido *Squash and merge*, según [convenciones-git-sdd-calidad.md](../../equipo/convenciones-git-sdd-calidad.md#23-regla-crítica-de-merge-en-github-no-usar-squash-and-merge)).
3. **Criterio de terminado (`Definition of Done` para etiqueta `v0.1`):** cada caso de uso incluido cuenta con sus 4 artefactos en `specs/NNN-nombre/` (`spec.md`, `plan.md` aprobado por Gerente de desarrollo, `tasks.md` con `[x]` y `validacion.md` revisado por Gerente de calidad), persistencia real en PostgreSQL y pantallas operativas en React.

## 8. Firmas de conformidad

| Integrante | Rol TSPi | Conforme |
|---|---|---|
| Daniel Cardona | Líder de equipo | Sí |
| Manuel Hurtado | Gerente de desarrollo | Sí |
| Camilo Niño | Gerente de planeación | Sí |
| Jacobo Arroyave | Gerente de calidad y proceso | Sí |
| Manuel Portilla | Gerente de soporte | Sí |
