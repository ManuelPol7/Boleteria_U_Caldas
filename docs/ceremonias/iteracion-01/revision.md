# Revisión de la iteración 1

Fecha: lunes 30 de noviembre de 2026 *(hora a confirmar con el docente — la Iteración 1 se comprimió a sábado 28, domingo 29 y lunes 30, en vez de extenderse hasta el viernes 4/12 como se había previsto originalmente en [planeacion.md](planeacion.md))*

> **Actualización (30/11/2026, en la tarde):** horas después de esta revisión, el equipo decidió no abrir una Iteración 2 separada sino extender esta misma Iteración 1 para incluir la construcción completa de los 5 casos de uso, reorganizando `planeacion.md` en bloques continuos por integrante (ver ese documento, reestructurado el mismo día). El cierre formal de la Iteración 1 se pospone al **miércoles 2 de diciembre de 2026**, alineado con el plazo de commit informado por el docente para la revisión de avance del jueves 3 de diciembre. Hoy, 30/11, no hubo ningún contacto con el docente; este ajuste fue una decisión interna del equipo. `CU-01` quedó completamente implementado y validado ese mismo día (ver [`validacion.md`](../../../specs/001-registrar-evento/validacion.md)).

Asistentes: todo el equipo *(y el docente como evaluador — confirmar si asiste alguien más)*

Presenta: Carlos Daniel Cardona Acosta (líder de equipo)

## Objetivo de la iteración

Cerrar la Semana 0 de preparación (visión, drivers, los 6 ADR y las vistas 4+1) y completar las fases de **Especificar, Planear y Descomponer** (SDD) de los cinco casos de uso priorizados del flujo principal: CU-01 Registrar evento en borrador, CU-02 Publicar evento, CU-03 Consultar cartelera, CU-04 Reservar boletas y CU-05 Pagar una reserva — dejando cada uno con su `spec.md` (escenarios Gherkin), `plan.md` (componentes y decisiones de ADR aplicadas) y `tasks.md` (sub-issues ≤4h) listos para empezar a construirse en la Iteración 2.

*(Nota: el objetivo original escrito en `planeacion.md` sección 2 hablaba de "construir y validar de extremo a extremo" — ese alcance de implementación real corresponde a las secciones 3 a 6 de ese mismo documento, ya detalladas con capacidad, los 57 sub-issues y el balance de carga por integrante, y pasan a ser la base de la planeación de la Iteración 2, no de esta.)*

## Resultado por ítem

| Issue | Ítem | Estado | Cumple criterios de aceptación de esta fase |
|---|---|---|---|
| *(ver GitHub Projects)* | CU-01 Registrar evento en borrador | Terminado (fase de especificación) | Sí: `spec.md` (10 escenarios), `plan.md` y `tasks.md` (14 sub-issues) completos |
| *(ver GitHub Projects)* | CU-02 Publicar evento | Terminado (fase de especificación) | Sí: `spec.md` (7 escenarios), `plan.md` y `tasks.md` (7 sub-issues) completos |
| *(ver GitHub Projects)* | CU-03 Consultar cartelera | Terminado (fase de especificación) | Sí: `spec.md` (8 escenarios), `plan.md` y `tasks.md` (10 sub-issues) completos |
| *(ver GitHub Projects)* | CU-04 Reservar boletas | Terminado (fase de especificación) | Sí: `spec.md` (16 escenarios), `plan.md` y `tasks.md` (13 sub-issues) completos |
| *(ver GitHub Projects)* | CU-05 Pagar una reserva | Terminado (fase de especificación) | Sí: `spec.md` (13 escenarios), `plan.md` y `tasks.md` (13 sub-issues) completos |

**Importante:** ninguno de los 5 casos de uso tiene todavía código implementado (no existe carpeta `src/`, y los 57 sub-issues de sus `tasks.md` siguen sin marcar). Lo "terminado" en esta iteración es la especificación completa que habilita construir en la Iteración 2, no el software funcionando.

## Qué se mostró

- `vision.md`, `drivers.md`, los 6 ADR aceptados y las vistas 4+1 con sus diagramas.
- Un recorrido por un `spec.md`/`plan.md`/`tasks.md` completo (por ejemplo, CU-04, el más complejo: concurrencia + SIA + descuentos) como muestra del nivel de detalle logrado en los cinco.
- El tablero de GitHub Projects con los 57 sub-issues ya descompuestos y listos para tomar en la Iteración 2.

## Retroalimentación recibida

| Comentario | Quién | Acción |
|---|---|---|
| *(registrar durante la reunión)* | | |

## Cambios al backlog

- CU-06, CU-07, CU-08 y CU-09 siguen sin `spec.md`/`plan.md`/`tasks.md` — quedan diferidos, tal como ya preveía `planeacion.md` sección 4.2.
- La implementación completa de CU-01 a CU-05 (57 sub-issues, 47.5 h de capacidad neta ya calculada) pasa íntegra a la Iteración 2.

## Próximos pasos

- Retrospectiva de la iteración 1: hoy, después de esta revisión.
- ~~Planeación de la iteración 2: se recomienda hacerla hoy mismo...~~ **Superado el mismo 30/11:** el equipo decidió extender la Iteración 1 (en vez de abrir una Iteración 2 separada) hasta el **miércoles 2 de diciembre de 2026**, incorporando la construcción completa de los 5 casos de uso. Ver la nota de actualización al inicio de este documento y `planeacion.md`, ya reestructurado en bloques continuos por integrante.
