# Retrospectiva de la iteración 2 (`v1.0`)

**Fecha:** domingo 6 de diciembre de 2026 *(cierre de auditoría interna previa a la etiqueta `v1.0`)*  
**Equipo:** CS·Code Solutions

**Asistentes:**
- Carlos Daniel Cardona Acosta — Líder de equipo
- Manuel Alejandro Hurtado González — Gerente de desarrollo
- Camilo Niño Gálvez — Gerente de planeación
- Jacobo Arroyave Ortiz — Gerente de calidad y proceso
- Manuel Alejandro Portilla López — Gerente de soporte

**Modera:** Jacobo Arroyave Ortiz (Gerente de calidad y proceso, según [`roles.md`](../../equipo/roles.md))  
**Formato:** Datos de la iteración · Qué salió bien · Qué se puede mejorar · Seguimiento de `MEJ-01` (`#157`) · Acciones

---

## 1. Datos de la iteración

| Dato | Valor |
|---|---|
| Horas planeadas (`T-xx` + `SOP`) | `42.5 h` sobre `45.0 h` de capacidad neta del equipo (`38.0 h` en `CU-06`..`CU-09` + `4.5 h` en `SOP-01`..`SOP-03`; `MEJ-01` como compuerta sin horas) |
| Ítems terminados | `4/4` casos de uso (`CU-06`..`CU-09`, 51 sub-issues `T-xx`), `3/3` entregables `SOP` (`db:seed`, `README.md`, `USO_IA.md`) y auditoría `MEJ-01` (`#157`) |
| Pull requests fusionados en `main` | 14 PRs integrados ([`#158`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/158) a [`#171`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/171)) más [`#172`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/172) de auditoría de calidad y cierre `#157` |
| Violaciones `RT-02` / `RT-05` en `main` | `0` imports prohibidos en `src/backend/nucleo/`; `0` llamadas directas a `new Date()` o `Date.now()` en el núcleo |
| Estado de compilación y BD al cierre | Backend (`typecheck` + `build`), Frontend (`typecheck` + `build`), `db:setup` y `db:seed` pasando con código `0` |

---

## 2. Qué salió bien

- **Cumplimiento sostenido de la regla de dependencia (`RT-02`) y puerto de tiempo (`RT-05`):** los cuatro casos de uso nuevos (`CU-06`..`CU-09`) respetaron la frontera hexagonal con `0` fugas de `pg`, `fastify`, `qrcode` o `node:fs` dentro de `src/backend/nucleo/` y manteniendo las llamadas a pasarelas/mensajería fuera del `SELECT ... FOR UPDATE`.
- **Resolución rápida y definitiva de `.env` (`pasarela_a` / `pasarela_b`):** la incoherencia detectada entre `spec.md` y `.env.example` al cerrar `CU-05` y validar `CU-06` se corrigió en los PRs `#159` y `#160`, dejando coherente el arranque con `ContenedorComposicion` y `CatalogoPasarelas`.
- **Reproducibilidad desde cero (`SOP-01` y `SOP-02`):** el sembrador [`seed-db.ts`](../../../src/backend/adaptadores/salida/persistencia-postgres/seed-db.ts) y el `README.md` (`#170`, `#171`) permiten levantar toda la demostración (`8 eventos, 6 compradores, 10 reservas`) con un comando idempotente.
- **Trazabilidad transparente de uso de IA (`SOP-03`):** [`docs/USO_IA.md`](../../USO_IA.md) registró con ejemplos reales (commits y PRs) lo que el equipo corrigió manualmente respecto al agente de IA.

---

## 3. Qué se puede mejorar (hallazgos reales de la auditoría)

1. **Reglas de negocio en escenarios Gherkin (`CU-08` `spec.md` ↔ `RN-02`):** aunque el `spec.md` de `CU-08` se cerró en `#93`, su Escenario 2 (`specs/008-consultar-eventos-admin/spec.md:21`) pedía *«dos reservas en estado "pagada" de 6 y 4 boletas»*, violando `RN-02` (1 a 4 boletas por reserva) y el `CHECK (cantidad_boletas BETWEEN 1 AND 4)` de PostgreSQL. Esto causó que `validacion.md` de `CU-08` reportara inicialmente `No cumple` en ese escenario hasta corregirse en `#157` (`4 + 4 + 2` boletas, total `10`).
2. **Alineación cruzada entre ramas paralelas sobre puertos compartidos:**
   - Durante la validación aislada de `CU-08` (PR `#166`) aparecieron errores de integración (`TS1005` en `src/backend/nucleo/puertos/salida/repositorio-reservas.ts:131` y `TS6133` por import no usado en `src/frontend/src/App.tsx:6`), resueltos posteriormente al converger `CU-07` y `CU-09` en `main`.
   - En [`puerto-pasarela-pago.ts`](../../../src/backend/nucleo/puertos/salida/puerto-pasarela-pago.ts#L30-L35), `CU-06` (`#161`) definió `solicitarReembolso` y `CU-09` (`#167`) definió `reembolsar` sobre el mismo alias de entrada (`SolicitudReembolsoPasarela = SolicitudReembolso`), generando duplicidad innecesaria en el puerto.
3. **Disciplina formal en commits, aprobaciones y tiempos de revisión:**
   - El commit `c6275f6` en `CU-09` omitió la letra `T` del identificador (`-05` en lugar de `T-05`).
   - En los PRs de cierre `#164`, `#166`, `#168` y `#169`, varios `validacion.md` se fusionaron sin la línea de aprobación explícita del Gerente de calidad ni la actualización de [`docs/drivers.md`](../../drivers.md) (`CU-09` seguía `*(pendiente)*`) y [`docs/arquitectura.md`](../../arquitectura.md#8-requisitos-de-calidad) (`Futuras specs/...`).
   - Acatando la observación docente de la Entrega 1 sobre revisiones demasiado rápidas (< 5 min) sin hallazgos documentados, toda revisión de cierre de la Iteración 2 debe dejar dictamen técnico verificable (archivos, líneas, pruebas ejecutadas y hallazgos reales) y respetar una ventana auténtica de revisión por pares antes de fusionar.
4. **Vencimiento perezoso aplicado de forma inconsistente entre casos de uso (`CU-09` vs. `CU-04`/`CU-06`):** `obtenerReservasActivasPorEvento` (`CU-09`) filtraba reservas por `estado IN ('vigente','pagada')` sin comparar `expiraEn` contra el reloj, a diferencia de `vencerReservasExpiradasPorEvento` (`CU-04`) y `contarBoletasOcupadasEnLocalidad`/`evaluarConfirmacionAprobada` (`CU-06`), que sí tratan como inactiva una reserva `vigente` ya vencida. La propia validación original de `CU-09` (05/12/2026) ya había dejado la observación por escrito sin escalarla a corrección. Detectado en una auditoría independiente previa a la sustentación (Carlos Daniel Cardona Acosta, líder de equipo, con asistencia de un agente de IA — `SOP-03`) y corregido el mismo día (06/12/2026) en `gestion-eventos.ts` reutilizando el puerto `vencerReservasExpiradasPorEvento` ya existente, sin cambiar ninguna firma de puerto ni adaptador. Se agregó el escenario 13 a `specs/009-cancelar-evento/spec.md` y la tarea `T-14` a `tasks.md`. Verificado por `npm run typecheck`, `npm run build` y los greps `RT-02`/`RT-05`; **pendiente una ejecución en vivo contra PostgreSQL real** por un integrante con el entorno de desarrollo completo, antes del 09/12/2026.

---

## 4. Seguimiento de acciones anteriores — Verificación de `MEJ-01` (`#157`)

| Acción | Responsable | Criterio de verificación (`#157`) | Resultado observado y estado |
|---|---|---|---|
| **MEJ-01 (`#157`):** Revisión cruzada previa de `spec.md`, `plan.md` y `tasks.md` de `CU-06`..`CU-09` antes de dar documentos por cerrados | Jacobo Arroyave / Manuel Hurtado | Ningún documento cerrado sin revisión cruzada y registro de verificación en revisión y retrospectiva de Iteración 2 | **Verificada con hallazgos corregidos.** En `CU-06`..`CU-09`, los `tasks.md` avanzaron `T-xx` por `T-xx` sin commits de corrección de tareas duplicadas (superando el problema de `004`/`005` en Iteración 1). La auditoría cruzada de cierre detectó y corrigió: (a) violación de `RN-02` en `CU-08` `spec.md:21` y su `validacion.md`; (b) enlace pendiente de `CU-09` en `drivers.md` y enlaces `EAC` en `arquitectura.md` §8 (corrigiendo rutas inexistentes como `006-confirmar-pago-tardio`); (c) aprobación formal en `validacion.md` (`004`..`009`); y (d) deuda técnica de duplicación en `PuertoPasarelaPago`. |

---

## 5. Acciones acordadas (cierre `v1.0` y evolución posterior)

| Acción | Responsable | Verificación | Estado |
|---|---|---|---|
| **A-01:** Cerrar `#157` mediante Pull Request revisado por pares (`CamiloNinoG` / `Cardona1903`), dejando comentarios técnicos de auditoría en `#157` y en los PRs `#164`, `#166`, `#168`, `#169`, sin auto-fusión inmediata | Jacobo Arroyave (`autor`) / Camilo Niño y Daniel Cardona (`revisores`) | PR abierto con `Closes #157`, dictamen técnico en GitHub y merge aprobado por compañero tras revisión real | **Completado:** PR #172 revisado y fusionado a `main` por Carlos Daniel Cardona Acosta, cerrando `#157` (estado `Done` en el tablero del proyecto) |
| **A-02 (post-`v1.0`):** Unificar `solicitarReembolso` y `reembolsar` en `PuertoPasarelaPago` en un único contrato de reembolso para eliminar redundancia sin romper `CU-06` ni `CU-09` | Equipo de desarrollo / Calidad | Un solo método de reembolso en `puerto-pasarela-pago.ts` con `npm run typecheck` y revalidación de `CU-06` y `CU-09` | Registrada como mejora post-`v1.0` |
| **A-03 (pre-sustentación):** Ejecutar ensayo completo en navegador de los flujos críticos (`CU-01`..`CU-09`) tras etiquetar `v1.0` en `main`, cubriendo las pruebas visuales pendientes de `CU-02` y el botón «Cancelar evento» de `CU-09` | Todo el equipo | Checklist de demostración ensayado sin fallos antes de la sustentación oficial | **En curso:** el botón «Cancelar evento» (`CU-09`, 06/12/2026) y los escenarios visuales pendientes de `CU-02` (2, 4, 6 y `EAC-03`, 09/12/2026) ya quedaron verificados en navegador real. Solo resta el ensayo general del equipo sobre el recorrido completo previo a la sustentación |
| **A-04 (completada 06/12/2026):** Levantar el backend sobre PostgreSQL local real, sembrar el caso `RES-2026-0915` del escenario 13 de `CU-09` (reserva `vigente` con `expiraEn` ya cumplido sin tocar) y confirmar en vivo que `POST /api/organizador/eventos/:eventoId/cancelar` la deja en `vencida` sin notificarla, cerrando con evidencia real la corrección T-14 verificada hasta ahora solo por código y compilación | Carlos Daniel Cardona Acosta (líder de equipo), con asistencia de un agente de IA — SOP-03 | Fila 13 de `specs/009-cancelar-evento/validacion.md` actualizada con evidencia HTTP/PostgreSQL real | **Completado:** `POST /api/organizador/eventos/9/cancelar` → `{"reservasCanceladas":1,"notificacionesEnviadas":1}`; `RES-2026-0915` quedó `vencida` (no `cancelada`); el único log de notificación fue para `RES-2026-0916` |
