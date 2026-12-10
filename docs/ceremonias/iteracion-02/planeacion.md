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
| :--- | :--- | :--- | :--- |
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
| :--- | :--- | ---: | ---: | ---: |
| Camilo Niño | Gerente de planeación | 12.0 h | 2.0 h | **10.0 h** |
| Jacobo Arroyave | Gerente de calidad y proceso | 12.0 h | 2.0 h | **10.0 h** |
| Manuel Portilla | Gerente de soporte | 11.0 h | 2.0 h | **9.0 h** |
| Daniel Cardona | Líder de equipo | 10.0 h | 2.0 h | **8.0 h** |
| Manuel Hurtado | Gerente de desarrollo | 10.0 h | 2.0 h | **8.0 h** |
| **Total equipo** | | **55.0 h** | **10.0 h** | **45.0 h** |

*(La asignación se recalculó por bloques a partir de las estimaciones de `tasks.md`: 42.5 h de trabajo frente a 45.0 h de capacidad neta.)*

---

## 4. Selección de ítems del Backlog para la Iteración 2 (`v1.0`)

### 4.1 Casos de uso seleccionados (4 restantes del catálogo de `drivers.md`)

| Orden sugerido | ID | Issue Padre | Caso de uso | ¿Primario? | Prioridad en matriz | Carpeta SDD destino | Sub-issues (`T-xx`) | Horas estimadas | Tiempo real |
| ---: | :--- | :--- | :--- | :--- | :--- | :--- | ---: | ---: | ---: |
| 1 | **CU-06** | `#99` | Procesar confirmación asíncrona de pago | Sí | Atender primero | `specs/006-confirmar-pago-asincrono/` | 14 | 11.5 h | **11.6 h** |
| 2 | **CU-07** | `#114` | Consultar reserva y boletas | Sí | Hacer ya | `specs/007-consultar-reserva-boletas/` | 14 | 9.5 h | **5.1 h** |
| 3 | **CU-09** | `#140` | Cancelar un evento | No | Hacer ya | `specs/009-cancelar-evento/` | 13 | 9.5 h | **8.8 h** |
| 4 | **CU-08** | `#129` | Consultar eventos, cupo y reservas | No | Si sobra tiempo | `specs/008-consultar-eventos-admin/` | 10 | 7.5 h | **6.9 h** |

### 4.2 Entregables transversales de cierre (`v1.0`) y mejoras de retrospectiva

| Ítem | Tipo | Descripción | Responsable principal | Estimación preliminar | Tiempo real |
| :--- | :--- | :--- | :--- | ---: | ---: |
| `SOP-01` (`#154`) | Soporte (`RT-08`) | Script reproducible de datos semilla (`npm run db:seed`: eventos, localidades, compradores y SIA) | Manuel Portilla | 2.0 h | **1.9 h** |
| `SOP-02` (`#155`) | Documentación (`RT-08`) | `README.md` desde cero (requisitos PostgreSQL/Node, `.env`, `db:setup`, `db:seed`, ejecución y demo) | Manuel Portilla | 1.5 h | **1.5 h** |
| `SOP-03` (`#156`) | Transparencia IA | Completar `docs/USO_IA.md` con agentes empleados, fases y correcciones humanas del equipo | Daniel Cardona | 1.0 h | **1.0 h** |
| `MEJ-01` (`#157`) | Etiqueta `mejora` | Revisión cruzada previa de `spec.md`, `plan.md` y `tasks.md` de `CU-06`..`CU-09` antes de abrir implementación | Jacobo Arroyave / Manuel Hurtado | *(compuerta TSPi)* | — |

---

## 5. Desglose de tareas estimadas (`<= 4 horas` por sub-issue)

> Las asignaciones se distribuyen en bloques consecutivos de tareas dentro de cada caso de uso. Los subtotales se recalcularon sumando las estimaciones de cada T-xx; la compuerta `MEJ-01` no tiene horas estimadas y no se suma a la capacidad.

### 5.1 `CU-06` — Procesar confirmación asíncrona de pago ([tasks.md](../../../specs/006-confirmar-pago-asincrono/tasks.md) · Padre `#99`)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación | Tiempo real |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| `T-01` | `#100` | `ErrorPagoNoEncontrado` y transiciones asíncronas/reembolso en `Pago` | Dominio | Camilo Niño | 1.0 h | 0.9 h |
| `T-02` | `#101` | Vencimiento, cancelación y reactivación tardía en `Reserva` | Dominio | Camilo Niño | 1.0 h | 0.8 h |
| `T-03` | `#102` | Puerto primario `PuertoConfirmarPagoAsincrono` y DTO entrada/salida | Puertos entrada | Camilo Niño | 0.5 h | 1.0 h |
| `T-04` | `#103` | Contratos de reembolso por `pasarelaId` y aviso en `PuertoMensajeria` | Puertos salida | Camilo Niño | 0.5 h | 0.4 h |
| `T-05` | `#104` | Ampliación de `RepositorioPagosYBoletas` y `RepositorioReservas` para bloqueo canónico | Puertos salida | Camilo Niño | 0.5 h | 0.5 h |
| `T-06` | `#105` | Caso de uso `ConfirmarPagoAsincronoUseCase` con idempotencia, QR y reembolso | Caso de uso | Camilo Niño | 2.0 h | 1.6 h |
| `T-07` | `#106` | Índice único referencia externa por pasarela en `esquema.sql` y mapeador | Adaptador PostgreSQL | Camilo Niño | 0.5 h | 0.6 h |
| `T-08` | `#107` | Consultas y bloqueo `SELECT ... FOR UPDATE` para confirmación asíncrona | Adaptador PostgreSQL | Camilo Niño | 1.0 h | 1.0 h |
| `T-09` | `#108` | Reembolso simulado en pasarelas y `CatalogoPasarelas` por `pasarelaId` | Adaptador salida | Camilo Niño | 0.5 h | 0.5 h |
| `T-10` | `#109` | Notificación de reembolso automático en adaptadores de mensajería | Adaptador salida | Camilo Niño | 0.5 h | 0.5 h |
| `T-11` | `#110` | `ControladorWebhookPasarela` (`POST /api/webhooks/pagos/:pasarelaId`) | Adaptador HTTP | Camilo Niño | 1.0 h | 1.0 h |
| `T-12` | `#111` | Ensamblaje de `CatalogoPasarelas` y `ConfirmarPagoAsincronoUseCase` en contenedor | Composición | Manuel Portilla | 0.5 h | 0.6 h |
| `T-13` | `#112` | Simulador web de confirmación asíncrona en React | Frontend SPA | Manuel Portilla | 1.0 h | 1.0 h |
| `T-14` | `#113` | Validación funcional y arquitectónica e-a-e de spec 006 | Validación SDD | Manuel Portilla | 1.0 h | 1.2 h |
| **Subtotal `CU-06`** | | *(Camilo Niño: `9.0 h`; Manuel Portilla: `2.5 h`)* | | | **11.5 h** | **11.6 h** |

### 5.2 `CU-07` — Consultar reserva y boletas ([tasks.md](../../../specs/007-consultar-reserva-boletas/tasks.md) · Padre `#114`)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación | Tiempo real |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| `T-01` | `#115` | Estado efectivo y habilitación de pago en `Reserva` | Dominio | Manuel Hurtado | 0.5 h | 0.3 h |
| `T-02` | `#116` | Normalización de criterios de consulta y correo enmascarado en `Comprador` | Dominio | Manuel Hurtado | 0.5 h | 0.3 h |
| `T-03` | `#117` | Operación `consultarReservasComprador` y DTO en `PuertoConsultaBoleteria` | Puertos entrada | Manuel Hurtado | 0.5 h | 0.3 h |
| `T-04` | `#118` | Búsquedas por documento + código / correo en `RepositorioReservas` | Puertos salida | Manuel Hurtado | 0.5 h | 0.2 h |
| `T-05` | `#119` | Listado de pagos y boletas por reservas en `RepositorioPagosYBoletas` | Puertos salida | Manuel Hurtado | 0.5 h | 0.2 h |
| `T-06` | `#120` | Caso de uso `consultarReservasComprador` en `ConsultarBoleteriaUseCase` | Caso de uso | Manuel Hurtado | 1.5 h | 0.3 h |
| `T-07` | `#121` | Consultas SQL de búsqueda por titular en `RepositorioReservasPostgres` | Adaptador PostgreSQL | Manuel Hurtado | 0.5 h | 0.4 h |
| `T-08` | `#122` | Lectura de pagos y boletas por reservas en PostgreSQL con mapeador | Adaptador PostgreSQL | Manuel Hurtado | 0.5 h | 0.2 h |
| `T-09` | `#123` | Endpoint `POST /api/reservas/consulta` con mapeo 200/400/404 | Adaptador HTTP | Manuel Hurtado | 0.5 h | 0.3 h |
| `T-10` | `#124` | Ensamblaje de dependencias de consulta en `ContenedorComposicion` | Composición | Manuel Hurtado | 0.5 h | 0.3 h |
| `T-11` | `#125` | Cliente `consultarReservas` en servicio API del frontend | Frontend SPA | Manuel Hurtado | 0.5 h | 0.3 h |
| `T-12` | `#126` | Pantalla `PaginaConsultaReserva` con boletas, QR, avisos y reintento de pago | Frontend SPA | Manuel Hurtado | 1.5 h | 0.5 h |
| `T-13` | `#127` | Navegación a consulta y refresco tras cambiar reloj demo en `App` | Frontend SPA | Manuel Portilla | 0.5 h | 0.5 h |
| `T-14` | `#128` | Validación funcional y arquitectónica e-a-e de spec 007 | Validación SDD | Jacobo Arroyave | 1.0 h | 1.0 h |
| **Subtotal `CU-07`** | | *(Manuel Hurtado: `8.0 h`; Manuel Portilla: `0.5 h`; Jacobo Arroyave: `1.0 h`)* | | | **9.5 h** | **5.1 h** |

### 5.3 `CU-08` — Consultar eventos, cupo y reservas ([tasks.md](../../../specs/008-consultar-eventos-admin/tasks.md) · Padre `#129`)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación | Tiempo real |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| `T-01` | `#130` | Puertos secundarios: listado de eventos y desglose por localidad | Puertos salida | Daniel Cardona | 0.5 h | 0.6 h |
| `T-02` | `#131` | Puerto primario `consultarEventosAdministracion` y DTO sin datos personales | Puertos entrada | Daniel Cardona | 0.5 h | 0.5 h |
| `T-03` | `#132` | Caso de uso `consultarEventosAdministracion` con orden cronológico y desglose | Caso de uso | Daniel Cardona | 1.5 h | 1.2 h |
| `T-04` | `#133` | Listado de eventos en `RepositorioEventosPostgres` con orden de localidades | Adaptador PostgreSQL | Daniel Cardona | 0.5 h | 0.5 h |
| `T-05` | `#134` | Desglose agregado de reservas por localidad con SQL en `RepositorioReservasPostgres` | Adaptador PostgreSQL | Daniel Cardona | 1.0 h | 0.9 h |
| `T-06` | `#135` | Endpoint `GET /api/organizador/eventos` en `ControladorHTTPOrganizador` | Adaptador HTTP | Daniel Cardona | 0.5 h | 0.4 h |
| `T-07` | `#136` | Ensamblaje de `RepositorioReservas` en `GestionEventosUseCase` | Composición | Daniel Cardona | 0.5 h | 0.4 h |
| `T-08` | `#137` | Cliente API `obtenerEventosAdministracion` y DTO en frontend | Frontend SPA | Daniel Cardona | 0.5 h | 0.5 h |
| `T-09` | `#138` | Sección «Eventos registrados» en `/organizador` con recarga y reloj demo | Frontend SPA | Daniel Cardona | 1.0 h | 0.9 h |
| `T-10` | `#139` | Validación funcional y arquitectónica e-a-e de spec 008 | Validación SDD | Jacobo Arroyave | 1.0 h | 1.0 h |
| **Subtotal `CU-08`** | | *(Daniel Cardona: `6.5 h`; Jacobo Arroyave: `1.0 h`)* | | | **7.5 h** | **6.9 h** |

### 5.4 `CU-09` — Cancelar un evento ([tasks.md](../../../specs/009-cancelar-evento/tasks.md) · Padre `#140`)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación | Tiempo real |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| `T-01` | `#141` | Método `cancelar()` en `Evento` con transición `publicado → cancelado` | Dominio | Jacobo Arroyave | 0.5 h | 0.6 h |
| `T-02` | `#142` | Método `cancelar()` en `Reserva` (idempotente) | Dominio | Jacobo Arroyave | 0.5 h | 0.5 h |
| `T-03` | `#143` | Método `anular()` en `Boleta` y `marcarComoReembolsado()` en `Pago` | Dominio | Jacobo Arroyave | 0.5 h | 0.5 h |
| `T-04` | `#144` | Interfaces ISP para cancelación masiva en repositorios | Puertos salida | Jacobo Arroyave | 0.5 h | 0.4 h |
| `T-05` | `#145` | `cancelarEvento` en `PuertoGestionEventos` con DTOs | Puertos entrada | Jacobo Arroyave | 0.5 h | 0.5 h |
| `T-06` | `#146` | Puertos `reembolsar` y `enviarNotificacionCancelacionEvento` | Puertos salida | Jacobo Arroyave | 0.5 h | 0.5 h |
| `T-07` | `#147` | Caso de uso `cancelarEvento` transaccional en `GestionEventosUseCase` | Caso de uso | Jacobo Arroyave | 2.0 h | 1.8 h |
| `T-08` | `#148` | Queries de cancelación masiva en repositorios Postgres | Adaptador PostgreSQL | Jacobo Arroyave | 1.0 h | 0.1 h |
| `T-09` | `#149` | Adaptadores pasarela (`reembolsar`) y mensajería (notificación cancelación) | Adaptador salida | Jacobo Arroyave | 0.5 h | 0.5 h |
| `T-10` | `#150` | Inyectar dependencias de cancelación en contenedor | Composición | Jacobo Arroyave | 0.5 h | 0.6 h |
| `T-11` | `#151` | Endpoint `POST /api/organizador/eventos/:eventoId/cancelar` | Adaptador HTTP | Daniel Cardona | 0.5 h | 0.5 h |
| `T-12` | `#152` | Botón «Cancelar evento» en `PaginaOrganizador` con confirmación | Frontend SPA | Manuel Portilla | 1.0 h | 1.2 h |
| `T-13` | `#153` | Validación manual escenario por escenario (`validacion.md`) | Validación SDD | Manuel Portilla | 1.0 h | 1.1 h |
| **Subtotal `CU-09`** | | *(Jacobo Arroyave: `7.0 h`; Daniel Cardona: `0.5 h`; Manuel Portilla: `2.0 h`)* | | | **9.5 h** | **8.8 h** |

---

## 6. Balance de carga por integrante

| Integrante | Capacidad neta (`T-xx`) | `CU-06` | `CU-07` | `CU-08` | `CU-09` | `SOP` | Total asignado | Saldo |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Camilo Niño | 10.0 h | 9.0 h | 0.0 h | 0.0 h | 0.0 h | 0.0 h | **9.0 h** | 1.0 h |
| Manuel Hurtado | 8.0 h | 0.0 h | 8.0 h | 0.0 h | 0.0 h | 0.0 h | **8.0 h** | 0.0 h |
| Daniel Cardona | 8.0 h | 0.0 h | 0.0 h | 6.5 h | 0.5 h | 1.0 h | **8.0 h** | 0.0 h |
| Jacobo Arroyave | 10.0 h | 0.0 h | 1.0 h | 1.0 h | 7.0 h | 0.0 h | **9.0 h** | 1.0 h |
| Manuel Portilla | 9.0 h | 2.5 h | 0.5 h | 0.0 h | 2.0 h | 3.5 h | **8.5 h** | 0.5 h |
| **Total equipo** | **45.0 h** | **11.5 h** | **9.5 h** | **7.5 h** | **9.5 h** | **4.5 h** | **42.5 h** | **2.5 h** |

*(La carga se calculó desde cada estimación T-xx. Quedan 2.5 h de holgura total; `MEJ-01` es una compuerta de revisión sin horas estimadas y no se contabiliza como esfuerzo.)*

---

## 7. Riesgos de la iteración y acuerdos de proceso

1. **Dependencia con `CU-05`:** `CU-06`, `CU-07` y `CU-09` dependen de las tablas `pagos` y `boletas` y de los puertos `PuertoPasarelaPago`, `PuertoMensajeria` y `PuertoGeneradorQR` definidos en `CU-05`. Al redactar `plan.md` y `tasks.md` de `CU-06`..`CU-09` no se deben duplicar tareas que ya pertenecen a `specs/005-pagar-reserva/tasks.md`.
2. **Orden canónico de bloqueo (`R-08`, `ADR-005`):** en `CU-06` y especialmente en `CU-09` (cancelación masiva), todo bloqueo `SELECT ... FOR UPDATE` debe respetar estrictamente el orden `evento → localidades → reservas` y mantener fuera de la transacción de base de datos las llamadas a pasarelas y mensajería.
3. **Enrutamiento de reembolsos al medio original (`S-09`, `ADR-006`):** tanto el reembolso automático por pago tardío sin cupo/evento iniciado (`CU-06`) como la cancelación de evento (`CU-09`) deben reembolsar usando el `pasarelaId` almacenado en cada `Pago`, aun cuando `PASARELA_ACTIVA` en `.env` haya cambiado.
4. **Cierre congelado en etiqueta `v1.0`:** todo el código, validaciones, `README.md` y actas deben quedar integrados en `main` mediante Pull Request revisado (con *Create a merge commit*, nunca *Squash*) y etiquetados con `v1.0` al menos **1 día antes** de la sustentación.

## 8. Firmas de conformidad

| Integrante | Rol TSPi | Conforme |
|---|---|---|
| Daniel Cardona | Líder de equipo | Sí |
| Manuel Hurtado | Gerente de desarrollo | Sí |
| Camilo Niño | Gerente de planeación | Sí |
| Jacobo Arroyave | Gerente de calidad y proceso | Sí |
| Manuel Portilla | Gerente de soporte | Sí |

*(Confirmación registrada el 09/12/2026 durante la ceremonia de cierre del equipo por Discord, previa a la sustentación.)*
