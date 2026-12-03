# Revisión de la iteración 1

Fecha: lunes 30 de noviembre de 2026 *(hora a confirmar con el docente — la Iteración 1 se comprimió a sábado 28, domingo 29 y lunes 30, en vez de extenderse hasta el viernes 4/12 como se había previsto originalmente en [planeacion.md](planeacion.md))*

> **Actualización (30/11/2026, en la tarde):** horas después de esta revisión, el equipo decidió no abrir una Iteración 2 separada sino extender esta misma Iteración 1 para incluir la construcción completa de los 5 casos de uso, reorganizando `planeacion.md` en bloques continuos por integrante (ver ese documento, reestructurado el mismo día). El cierre formal de la Iteración 1 se pospone al **miércoles 2 de diciembre de 2026**, alineado con el plazo de commit informado por el docente para la revisión de avance del jueves 3 de diciembre. Hoy, 30/11, no hubo ningún contacto con el docente; este ajuste fue una decisión interna del equipo. `CU-01` quedó completamente implementado y validado ese mismo día (ver [`validacion.md`](../../../specs/001-registrar-evento/validacion.md)).

Asistentes: todo el equipo *(y el docente como evaluador — confirmar si asiste alguien más)*

Presenta: Carlos Daniel Cardona Acosta (líder de equipo)

## Objetivo de la iteración

Cerrar la Semana 0 de preparación (visión, drivers, los 6 ADR y las vistas 4+1) y completar las fases de **Especificar, Planear y Descomponer** (SDD) de los cinco casos de uso priorizados del flujo principal: CU-01 Registrar evento en borrador, CU-02 Publicar evento, CU-03 Consultar cartelera, CU-04 Reservar boletas y CU-05 Pagar una reserva — dejando cada uno con su `spec.md` (escenarios Gherkin), `plan.md` (componentes y decisiones de ADR aplicadas) y `tasks.md` (sub-issues ≤4h) listos para empezar a construirse en la Iteración 2.

*(Nota: el objetivo original escrito en `planeacion.md` sección 2 hablaba de "construir y validar de extremo a extremo" — ese alcance de implementación real corresponde a las secciones 3 a 6 de ese mismo documento, ya detalladas con capacidad, los 57 sub-issues y el balance de carga por integrante, y pasan a ser la base de la planeación de la Iteración 2, no de esta.)*

## Resultado por ítem

| Issue / PR | Ítem | Estado | Cumple criterios de aceptación |
|---|---|---|---|
| PR #82, #85 | CU-01 Registrar evento en borrador | Terminado (spec + implementación + validación) | Sí: `spec.md` (10 escenarios), `plan.md`, `tasks.md` (14 sub-issues), T-01..T-14 implementados, `validacion.md` completa |
| PR #87 | CU-02 Publicar evento | Terminado (spec + implementación + validación) | Sí: `spec.md` (7 escenarios), `plan.md`, `tasks.md` (7 sub-issues), T-01..T-07 implementados, `validacion.md` completa |
| PR #88 | CU-03 Consultar cartelera | Terminado (spec + implementación + validación) | Sí: `spec.md` (8 escenarios), `plan.md`, `tasks.md` (10 sub-issues), T-01..T-10 implementados, `validacion.md` completa |
| PR #89 | CU-04 Reservar boletas | Terminado (spec + implementación + validación) | Sí: `spec.md` (16 escenarios), `plan.md`, `tasks.md` (13 sub-issues), T-01..T-13 implementados, `validacion.md` completa |
| PR #28 (spec) | CU-05 Pagar una reserva | Terminado (spec + implementación) | Sí: `spec.md` (13 escenarios), `plan.md`, `tasks.md` (13 sub-issues), T-01..T-13 implementados; `validacion.md` pendiente |

**Actualización (02/12/2026):** tras la extensión de la Iteración 1 hasta el 2 de diciembre, los 5 casos de uso fueron completamente implementados y validados. Se fusionaron 11 Pull Requests (`#84`..`#94`) en `main`, incluyendo el backend completo (`CU-01` a `CU-05`), frontend, y las especificaciones de `CU-06`..`CU-08`. `CU-01` a `CU-04` cuentan con `validacion.md` aprobada; `CU-05` tiene implementación completa pero su validación queda diferida a la Iteración 2.

## Qué se mostró

- `vision.md`, `drivers.md`, los 6 ADR aceptados y las vistas 4+1 con sus diagramas.
- Un recorrido por un `spec.md`/`plan.md`/`tasks.md` completo (por ejemplo, CU-04, el más complejo: concurrencia + SIA + descuentos) como muestra del nivel de detalle logrado en los cinco.
- El tablero de GitHub Projects con los 57 sub-issues ya descompuestos y listos para tomar en la Iteración 2.

## Retroalimentación recibida

| Comentario | Quién | Acción |
|---|---|---|
| Revisión de avance programada para el 03/12/2026 — retroalimentación pendiente de registro | Docente | *(pendiente)* |

## Cambios al backlog

- `CU-06`, `CU-07` y `CU-08` completaron `spec.md`/`plan.md`/`tasks.md` dentro de la Iteración 1 extendida (PRs `#92`, `#94`, `#93`). `CU-09` completó especificación en la rama `docs/cu09-cancelar-evento` al inicio de la Iteración 2.
- La implementación de `CU-01` a `CU-05` (57 sub-issues) quedó terminada dentro de la Iteración 1 extendida. La Iteración 2 se enfoca en implementar `CU-06`..`CU-09` (51 sub-issues) y los entregables transversales de cierre `v1.0`.

## Próximos pasos

- ~~Retrospectiva de la iteración 1:~~ realizada el 30/11/2026 — ver [`retrospectiva.md`](retrospectiva.md).
- ~~Planeación de la iteración 2:~~ completada el 02/12/2026 — ver [`../iteracion-02/planeacion.md`](../iteracion-02/planeacion.md), con las 4 tablas de tareas (`CU-06`..`CU-09`) y el balance de carga ya consolidados.
- ~~Etiqueta `v0.1`:~~ creada el 03/12/2026 sobre el commit `db0bc76` (último merge a `main`, con `CU-01`..`CU-05` implementados y validados — los 4 artefactos de `CU-05` quedaron completos con la validación fusionada en `#95`). **Pendiente:** algún integrante con acceso de escritura debe ejecutar `git push origin v0.1` desde su máquina, porque este entorno en la nube no tiene permiso de push a GitHub.
- **Revisión en clase con demostración:** pendiente — es un evento presencial/sincrónico que el equipo debe realizar en la fecha programada (03/12/2026); no puede documentarse aquí de antemano.
- **Iteración 2** arranca el 03/12/2026: implementar `CU-06`..`CU-09`, cerrar `SOP-01`/`SOP-02`/`SOP-03` y etiquetar `v1.0`.
