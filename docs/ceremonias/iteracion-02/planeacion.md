# Acta de planeación — Iteración 2 (`v1.0`)

**Equipo:** CS·Code Solutions  
**Proyecto:** Sistema de boletería para los eventos culturales de la Universidad de Caldas  
**Iteración:** Iteración 2 (jueves 3 de diciembre al jueves 10 de diciembre de 2026 — cierre etiqueta `v1.0`)  
**Plazo interno de cierre de tareas:** 2 días antes de la revisión final y al menos 1 día antes de la sustentación oficial ([normas.md](../../equipo/normas.md#6-entregas-internas), [convenciones §2.4](../../equipo/convenciones-git-sdd-calidad.md#24-etiquetas-oficiales-tags-sobre-main))  
**Fecha de la sesión:** 02/12/2026 · **Modalidad:** Presencial / Videollamada  
**Convoca y registra:** Daniel Cardona (Líder de equipo)  
**Conduce capacidad y selección:** Camilo Niño (Gerente de planeación)

---

## 1. Asistentes y roles TSPi

| Integrante | Rol TSPi | Responsabilidad clave en la iteración | Asistencia |
|---|---|---|---|
| Carlos Daniel Cardona Acosta | Líder de equipo | Convoca ceremonias, registra actas de planeación y revisión, coordina bloqueos | Sí |
| Manuel Alejandro Hurtado González | Gerente de desarrollo | Custodia `docs/`, revisa y aprueba cada `plan.md` frente a la arquitectura (`03-desarrollo.md`) | Sí |
| Camilo Niño Gálvez | Gerente de planeación | Administra GitHub Projects, capacidad, sub-issues (`<= 4 h`) y balance planeado vs. real | Sí |
| Jacobo Arroyave Ortiz | Gerente de calidad y proceso | Vigila regla de dependencia (`RT-02`), verifica acciones de `mejora` y aprueba cada `validacion.md` | Sí |
| Manuel Alejandro Portilla López | Gerente de soporte | Completa `db:seed`, `README.md` desde cero, `docs/USO_IA.md` y etiqueta `v1.0` en `main` | Sí |

---

## 2. Objetivo de la Iteración 2 (`v1.0`)

Completar el ciclo SDD completo (`spec.md` → `plan.md` → `tasks.md` → código en `src/` → `validacion.md`) de los **cuatro casos de uso restantes del catálogo** (`CU-06`, `CU-07`, `CU-08` y `CU-09`), asegurando:
1. Confirmación asíncrona y pago tardío por webhook con reembolso automático sobre el mismo `pasarelaId` cuando no hay cupo o el evento ya inició (`CU-06`, `OB-05`, `S-09`, `EAC-01`, `EAC-02`, `EAC-03`).
2. Consulta web protegida sin contraseña (`documento` + código de reserva o correo, `S-08`, `RN-04`) con reintento de pago rechazado dentro de vigencia y visualización determinista de boletas QR (`CU-07`, `EAC-04`).
3. Panel administrativo del organizador con listado de eventos (`borrador`, `publicado`, `cancelado`) y consolidado por localidad de aforo, boletas pagadas y reservas vigentes (`CU-08`, `OB-06`).
4. Cancelación transaccional de eventos en orden canónico de bloqueo (`evento → localidades → reservas`, `R-08`, `ADR-005`), anulación de reservas/boletas, reembolsos por el medio original (`S-09`) y notificaciones a compradores (`CU-09`).
5. Entregables transversales de cierre `v1.0`: script reproducible `npm run db:seed` (`RT-08`), `README.md` paso a paso desde cero, registro `docs/USO_IA.md` y verificación de las acciones con etiqueta `mejora` acordadas en la [retrospectiva de la Iteración 1](../iteracion-01/retrospectiva.md).

*(Nota de empalme con Iteración 1: si al corte de inicio aún resta fusionar el PR de implementación de `CU-05`, su cierre tiene prioridad cero antes de integrar las tareas de implementación de `CU-06`, `CU-07` y `CU-09` que reutilizan `Pago`, `Boleta`, `PuertoPasarelaPago` y `PuertoMensajeria`).*

---

## 3. Capacidad del equipo en la Iteración 2

Se descuenta el tiempo fijo destinado a gestión del rol TSPi, seguimiento diario, revisiones cruzadas de Pull Requests y preparación de la sustentación final:

| Integrante | Rol TSPi | Horas totales disponibles | Gestión TSPi, ceremonias y revisión de PRs | Capacidad neta para tareas SDD (`T-xx`) |
|---|---|---:|---:|---:|
| Camilo Niño | Gerente de planeación | 12.0 h | 2.0 h | **10.0 h** |
| Jacobo Arroyave | Gerente de calidad y proceso | 12.0 h | 2.0 h | **10.0 h** |
| Manuel Portilla | Gerente de soporte | 11.0 h | 2.0 h | **9.0 h** |
| Daniel Cardona | Líder de equipo | 10.0 h | 2.0 h | **8.0 h** |
| Manuel Hurtado | Gerente de desarrollo | 10.0 h | 2.0 h | **8.0 h** |
| **Total equipo** | | **55.0 h** | **10.0 h** | **45.0 h** |

*(Las horas definitivas por integrante se ajustarán al cerrar la Fase 3 — `tasks.md` — de `CU-06` a `CU-09` para cuadrar el saldo exacto en bloques continuos).*

---

## 4. Selección de ítems del Backlog para la Iteración 2 (`v1.0`)

### 4.1 Casos de uso seleccionados (4 restantes del catálogo de `drivers.md`)

| Orden sugerido | ID | Issue Padre | Caso de uso | ¿Primario? | Prioridad en matriz | Carpeta SDD destino | Sub-issues (`T-xx`) | Horas estimadas |
|---:|---|---|---|---|---|---|---:|---:|
| 1 | **CU-06** | *(por vincular)* | Procesar confirmación asíncrona de pago | Sí | Atender primero | `specs/006-confirmar-pago-asincrono/` | 14 | 10.5 h |
| 2 | **CU-07** | *(por vincular)* | Consultar reserva y boletas | Sí | Hacer ya | `specs/007-consultar-reserva-boletas/` | 14 | 10.0 h |
| 3 | **CU-09** | *(por vincular)* | Cancelar un evento | No | Hacer ya | `specs/009-cancelar-evento/` | 13 | 10.0 h |
| 4 | **CU-08** | *(por vincular)* | Consultar eventos, cupo y reservas | No | Si sobra tiempo | `specs/008-consultar-eventos-admin/` | 10 | 7.5 h |

### 4.2 Entregables transversales de cierre (`v1.0`) y mejoras de retrospectiva

| Ítem | Tipo | Descripción | Responsable principal | Estimación preliminar |
|---|---|---|---|---:|
| `SOP-01` | Soporte (`RT-08`) | Script reproducible de datos semilla (`npm run db:seed`: eventos, localidades, compradores y SIA) | Manuel Portilla | 2.0 h |
| `SOP-02` | Documentación (`RT-08`) | `README.md` desde cero (requisitos PostgreSQL/Node, `.env`, `db:setup`, `db:seed`, ejecución y demo) | Manuel Portilla | 1.5 h |
| `SOP-03` | Transparencia IA | Completar `docs/USO_IA.md` con agentes empleados, fases y correcciones humanas del equipo | Daniel Cardona / Equipo | 1.0 h |
| `MEJ-01` | Etiqueta `mejora` | Revisión cruzada previa de `spec.md`, `plan.md` y `tasks.md` de `CU-06`..`CU-09` antes de abrir implementación | Jacobo Arroyave / Manuel Hurtado | *(compuerta TSPi)* |

---

## 5. Desglose de tareas estimadas (`<= 4 horas` por sub-issue)

> Esta sección se completará con las tablas detalladas `5.1` (`CU-06`), `5.2` (`CU-07`), `5.3` (`CU-08`) y `5.4` (`CU-09`) inmediatamente después de ejecutar las Fases 1, 2 y 3 (`spec.md` → `plan.md` → `tasks.md`) de los cuatro casos de uso y asignar los bloques continuos por integrante.

### 5.1 `CU-06` — Procesar confirmación asíncrona de pago ([tasks.md](../../../specs/006-confirmar-pago-asincrono/tasks.md) · Padre *(por vincular)*)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---|---:|
| `T-01` | *(por crear)* | `ErrorPagoNoEncontrado` y transiciones asíncronas/reembolso en `Pago` | Dominio | Camilo Niño | 1.0 h |
| `T-02` | *(por crear)* | Vencimiento, cancelación y reactivación tardía en `Reserva` | Dominio | Camilo Niño | 1.0 h |
| `T-03` | *(por crear)* | Puerto primario `PuertoConfirmarPagoAsincrono` y DTO entrada/salida | Puertos entrada | Camilo Niño | 0.5 h |
| `T-04` | *(por crear)* | Contratos de reembolso por `pasarelaId` y aviso en `PuertoMensajeria` | Puertos salida | Camilo Niño | 0.5 h |
| `T-05` | *(por crear)* | Ampliación de `RepositorioPagosYBoletas` y `RepositorioReservas` para bloqueo canónico | Puertos salida | Camilo Niño | 0.5 h |
| `T-06` | *(por crear)* | Caso de uso `ConfirmarPagoAsincronoUseCase` con idempotencia, QR y reembolso | Caso de uso | Camilo Niño | 2.0 h |
| `T-07` | *(por crear)* | Índice único referencia externa por pasarela en `esquema.sql` y mapeador | Adaptador PostgreSQL | Camilo Niño | 0.5 h |
| `T-08` | *(por crear)* | Consultas y bloqueo `SELECT ... FOR UPDATE` para confirmación asíncrona | Adaptador PostgreSQL | Camilo Niño | 1.0 h |
| `T-09` | *(por crear)* | Reembolso simulado en pasarelas y `CatalogoPasarelas` por `pasarelaId` | Adaptador salida | Camilo Niño | 0.5 h |
| `T-10` | *(por crear)* | Notificación de reembolso automático en adaptadores de mensajería | Adaptador salida | Camilo Niño | 0.5 h |
| `T-11` | *(por crear)* | `ControladorWebhookPasarela` (`POST /api/webhooks/pagos/:pasarelaId`) | Adaptador HTTP | Camilo Niño | 1.0 h |
| `T-12` | *(por crear)* | Ensamblaje de `CatalogoPasarelas` y `ConfirmarPagoAsincronoUseCase` en contenedor | Composición | Camilo Niño | 0.5 h |
| `T-13` | *(por crear)* | Simulador web de confirmación asíncrona en React | Frontend SPA | Camilo Niño | 1.0 h |
| `T-14` | *(por crear)* | Validación funcional y arquitectónica e-a-e de spec 006 | Validación SDD | Camilo Niño | 1.0 h |
| **Subtotal `CU-06`** | | *(Bloque continuo: Camilo Niño `10.5 h`)* | | | **10.5 h** |

### 5.2 `CU-07` — Consultar reserva y boletas ([tasks.md](../../../specs/007-consultar-reserva-boletas/tasks.md) · Padre *(por vincular)*)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---|---:|
| `T-01` | *(por crear)* | Estado efectivo y habilitación de pago en `Reserva` | Dominio | Manuel Hurtado | 0.5 h |
| `T-02` | *(por crear)* | Normalización de criterios de consulta y correo enmascarado en `Comprador` | Dominio | Manuel Hurtado | 0.5 h |
| `T-03` | *(por crear)* | Operación `consultarReservasComprador` y DTO en `PuertoConsultaBoleteria` | Puertos entrada | Manuel Hurtado | 0.5 h |
| `T-04` | *(por crear)* | Búsquedas por documento + código / correo en `RepositorioReservas` | Puertos salida | Manuel Hurtado | 0.5 h |
| `T-05` | *(por crear)* | Listado de pagos y boletas por reservas en `RepositorioPagosYBoletas` | Puertos salida | Manuel Hurtado | 0.5 h |
| `T-06` | *(por crear)* | Caso de uso `consultarReservasComprador` en `ConsultarBoleteriaUseCase` | Caso de uso | Manuel Hurtado | 1.5 h |
| `T-07` | *(por crear)* | Consultas SQL de búsqueda por titular en `RepositorioReservasPostgres` | Adaptador PostgreSQL | Manuel Hurtado | 0.5 h |
| `T-08` | *(por crear)* | Lectura de pagos y boletas por reservas en PostgreSQL con mapeador | Adaptador PostgreSQL | Manuel Hurtado | 0.5 h |
| `T-09` | *(por crear)* | Endpoint `POST /api/reservas/consulta` con mapeo 200/400/404 | Adaptador HTTP | Manuel Hurtado | 0.5 h |
| `T-10` | *(por crear)* | Ensamblaje de dependencias de consulta en `ContenedorComposicion` | Composición | Manuel Hurtado | 0.5 h |
| `T-11` | *(por crear)* | Cliente `consultarReservas` en servicio API del frontend | Frontend SPA | Manuel Hurtado | 0.5 h |
| `T-12` | *(por crear)* | Pantalla `PaginaConsultaReserva` con boletas, QR, avisos y reintento de pago | Frontend SPA | Manuel Hurtado | 1.5 h |
| `T-13` | *(por crear)* | Navegación a consulta y refresco tras cambiar reloj demo en `App` | Frontend SPA | Manuel Hurtado | 0.5 h |
| `T-14` | *(por crear)* | Validación funcional y arquitectónica e-a-e de spec 007 | Validación SDD | Manuel Hurtado | 1.0 h |
| **Subtotal `CU-07`** | | *(Bloque continuo: Manuel Hurtado `10.0 h`)* | | | **10.0 h** |

### 5.3 `CU-08` — Consultar eventos, cupo y reservas ([tasks.md](../../../specs/008-consultar-eventos-admin/tasks.md) · Padre *(por vincular)*)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---|---:|
| `T-01` | *(por crear)* | Puertos secundarios: listado de eventos y desglose por localidad | Puertos salida | Daniel Cardona | 0.5 h |
| `T-02` | *(por crear)* | Puerto primario `consultarEventosAdministracion` y DTO sin datos personales | Puertos entrada | Daniel Cardona | 0.5 h |
| `T-03` | *(por crear)* | Caso de uso `consultarEventosAdministracion` con orden cronológico y desglose | Caso de uso | Daniel Cardona | 1.5 h |
| `T-04` | *(por crear)* | Listado de eventos en `RepositorioEventosPostgres` con orden de localidades | Adaptador PostgreSQL | Daniel Cardona | 0.5 h |
| `T-05` | *(por crear)* | Desglose agregado de reservas por localidad con SQL en `RepositorioReservasPostgres` | Adaptador PostgreSQL | Daniel Cardona | 1.0 h |
| `T-06` | *(por crear)* | Endpoint `GET /api/organizador/eventos` en `ControladorHTTPOrganizador` | Adaptador HTTP | Daniel Cardona | 0.5 h |
| `T-07` | *(por crear)* | Ensamblaje de `RepositorioReservas` en `GestionEventosUseCase` | Composición | Daniel Cardona | 0.5 h |
| `T-08` | *(por crear)* | Cliente API `obtenerEventosAdministracion` y DTO en frontend | Frontend SPA | Daniel Cardona | 0.5 h |
| `T-09` | *(por crear)* | Sección «Eventos registrados» en `/organizador` con recarga y reloj demo | Frontend SPA | Daniel Cardona | 1.0 h |
| `T-10` | *(por crear)* | Validación funcional y arquitectónica e-a-e de spec 008 | Validación SDD | Daniel Cardona | 1.0 h |
| **Subtotal `CU-08`** | | *(Bloque continuo: Daniel Cardona `7.5 h`)* | | | **7.5 h** |

### 5.4 `CU-09` — Cancelar un evento ([tasks.md](../../../specs/009-cancelar-evento/tasks.md) · Padre *(por vincular)*)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---|---:|
| `T-01` | *(por crear)* | Método `cancelar()` en `Evento` con transición `publicado → cancelado` | Dominio | Jacobo Arroyave | 0.5 h |
| `T-02` | *(por crear)* | Método `cancelar()` en `Reserva` (idempotente) | Dominio | Jacobo Arroyave | 0.5 h |
| `T-03` | *(por crear)* | Método `anular()` en `Boleta` y `marcarComoReembolsado()` en `Pago` | Dominio | Jacobo Arroyave | 0.5 h |
| `T-04` | *(por crear)* | Interfaces ISP para cancelación masiva en repositorios | Puertos salida | Jacobo Arroyave | 0.5 h |
| `T-05` | *(por crear)* | `cancelarEvento` en `PuertoGestionEventos` con DTOs | Puertos entrada | Jacobo Arroyave | 0.5 h |
| `T-06` | *(por crear)* | Puertos `reembolsar` y `enviarNotificacionCancelacionEvento` | Puertos salida | Jacobo Arroyave | 0.5 h |
| `T-07` | *(por crear)* | Caso de uso `cancelarEvento` transaccional en `GestionEventosUseCase` | Caso de uso | Jacobo Arroyave | 2.0 h |
| `T-08` | *(por crear)* | Queries de cancelación masiva en repositorios Postgres | Adaptador PostgreSQL | Jacobo Arroyave | 1.0 h |
| `T-09` | *(por crear)* | Adaptadores pasarela (`reembolsar`) y mensajería (notificación cancelación) | Adaptador salida | Jacobo Arroyave | 0.5 h |
| `T-10` | *(por crear)* | Inyectar dependencias de cancelación en contenedor | Composición | Jacobo Arroyave | 0.5 h |
| `T-11` | *(por crear)* | Endpoint `POST /api/organizador/eventos/:eventoId/cancelar` | Adaptador HTTP | Jacobo Arroyave | 0.5 h |
| `T-12` | *(por crear)* | Botón «Cancelar evento» en `PaginaOrganizador` con confirmación | Frontend SPA | Jacobo Arroyave | 1.0 h |
| `T-13` | *(por crear)* | Validación manual escenario por escenario (`validacion.md`) | Validación SDD | Jacobo Arroyave | 1.0 h |
| **Subtotal `CU-09`** | | *(Bloque continuo: Jacobo Arroyave `10.0 h`)* | | | **10.0 h** |

---

## 6. Balance de carga por integrante

| Integrante | Capacidad neta (`T-xx`) | `CU-06` | `CU-07` | `CU-08` | `CU-09` | `SOP/MEJ` | Total asignado | Saldo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Camilo Niño | 10.0 h | 10.5 h | 0.0 h | 0.0 h | 0.0 h | 0.0 h | **10.5 h** | −0.5 h |
| Manuel Hurtado | 8.0 h | 0.0 h | 10.0 h | 0.0 h | 0.0 h | 0.0 h | **10.0 h** | −2.0 h |
| Daniel Cardona | 8.0 h | 0.0 h | 0.0 h | 7.5 h | 0.0 h | 1.0 h | **8.5 h** | −0.5 h |
| Jacobo Arroyave | 10.0 h | 0.0 h | 0.0 h | 0.0 h | 10.0 h | 0.0 h | **10.0 h** | 0.0 h |
| Manuel Portilla | 9.0 h | 0.0 h | 0.0 h | 0.0 h | 0.0 h | 4.5 h | **4.5 h** | 4.5 h |
| **Total equipo** | **45.0 h** | **10.5 h** | **10.0 h** | **7.5 h** | **10.0 h** | **5.5 h** | **43.5 h** | **1.5 h** |

*(Manuel Portilla dispone de 4.5 h de saldo neto — destinadas a soporte durante la implementación: depuración de `db:seed` con datos de los 9 CUs, revisión cruzada de PRs pendientes y apoyo puntual si algún bloque se bloquea. Camilo y Manuel Hurtado exceden marginalmente su capacidad neta; el equipo lo compensa con la holgura del saldo global.)*

---

## 7. Riesgos de la iteración y acuerdos de proceso

1. **Dependencia con `CU-05`:** `CU-06`, `CU-07` y `CU-09` dependen de las tablas `pagos` y `boletas` y de los puertos `PuertoPasarelaPago`, `PuertoMensajeria` y `PuertoGeneradorQR` definidos en `CU-05`. Al redactar `plan.md` y `tasks.md` de `CU-06`..`CU-09` no se deben duplicar tareas que ya pertenecen a `specs/005-pagar-reserva/tasks.md`.
2. **Orden canónico de bloqueo (`R-08`, `ADR-005`):** en `CU-06` y especialmente en `CU-09` (cancelación masiva), todo bloqueo `SELECT ... FOR UPDATE` debe respetar estrictamente el orden `evento → localidades → reservas` y mantener fuera de la transacción de base de datos las llamadas a pasarelas y mensajería.
3. **Enrutamiento de reembolsos al medio original (`S-09`, `ADR-006`):** tanto el reembolso automático por pago tardío sin cupo/evento iniciado (`CU-06`) como la cancelación de evento (`CU-09`) deben reembolsar usando el `pasarelaId` almacenado en cada `Pago`, aun cuando `PASARELA_ACTIVA` en `.env` haya cambiado.
4. **Cierre congelado en etiqueta `v1.0`:** todo el código, validaciones, `README.md` y actas deben quedar integrados en `main` mediante Pull Request revisado (con *Create a merge commit*, nunca *Squash*) y etiquetados con `v1.0` al menos **1 día antes** de la sustentación.

## 8. Firmas de conformidad

| Integrante | Rol TSPi | Conforme |
|---|---|---|
| Daniel Cardona | Líder de equipo | Pendiente |
| Manuel Hurtado | Gerente de desarrollo | Pendiente |
| Camilo Niño | Gerente de planeación | Sí |
| Jacobo Arroyave | Gerente de calidad y proceso | Pendiente |
| Manuel Portilla | Gerente de soporte | Pendiente |
