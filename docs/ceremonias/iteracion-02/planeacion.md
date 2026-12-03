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
| 1 | **CU-06** | *(por vincular)* | Procesar confirmación asíncrona de pago | Sí | Atender primero | `specs/006-confirmar-pago-asincrono/` | *(pendiente `tasks.md`)* | *(por estimar)* |
| 2 | **CU-07** | *(por vincular)* | Consultar reserva y boletas | Sí | Hacer ya | `specs/007-consultar-reserva-boletas/` | *(pendiente `tasks.md`)* | *(por estimar)* |
| 3 | **CU-09** | *(por vincular)* | Cancelar un evento | No | Hacer ya | `specs/009-cancelar-evento/` | *(pendiente `tasks.md`)* | *(por estimar)* |
| 4 | **CU-08** | *(por vincular)* | Consultar eventos, cupo y reservas | No | Si sobra tiempo | `specs/008-consultar-eventos-aforo/` | *(pendiente `tasks.md`)* | *(por estimar)* |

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

### 5.1 `CU-06` — Procesar confirmación asíncrona de pago (`specs/006-confirmar-pago-asincrono/`)
- *(Pendiente de descomposición en `specs/006-confirmar-pago-asincrono/tasks.md`)*

### 5.2 `CU-07` — Consultar reserva y boletas (`specs/007-consultar-reserva-boletas/`)
- *(Pendiente de descomposición en `specs/007-consultar-reserva-boletas/tasks.md`)*

### 5.3 `CU-08` — Consultar eventos, cupo y reservas (`specs/008-consultar-eventos-aforo/`)
- *(Pendiente de descomposición en `specs/008-consultar-eventos-aforo/tasks.md`)*

### 5.4 `CU-09` — Cancelar un evento (`specs/009-cancelar-evento/`)
- *(Pendiente de descomposición en `specs/009-cancelar-evento/tasks.md`)*

---

## 6. Balance de carga por integrante

*(Pendiente de consolidar en bloques continuos una vez aprobados los `tasks.md` de `CU-06` a `CU-09`).*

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
