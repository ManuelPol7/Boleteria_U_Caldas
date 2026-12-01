# Retrospectiva de la iteración 1

Fecha: lunes 30 de noviembre de 2026, inmediatamente después de la revisión

> **Actualización (30/11/2026, en la tarde):** ver la nota equivalente en [`revision.md`](revision.md) — el cierre formal de la Iteración 1 se pospuso al miércoles 2 de diciembre de 2026 (se extendió para incluir la construcción completa de los 5 CU, en vez de abrir una Iteración 2 separada); no hubo contacto con el docente hoy, fue una decisión interna del equipo.

Asistentes:
- Carlos Daniel Cardona Acosta — Líder de equipo
- Manuel Alejandro Hurtado González — Gerente de desarrollo
- Camilo Niño Gálvez — Gerente de planeación
- Jacobo Arroyave Ortiz — Gerente de calidad y proceso
- Manuel Alejandro Portilla López — Gerente de soporte

*(marcar aquí quién asistió realmente si alguien falta)*

Modera: Jacobo Arroyave Ortiz (gerente de calidad y proceso, según [roles.md](../../equipo/roles.md))

Convoca y registra el acta: Carlos Daniel Cardona Acosta (líder de equipo)

Formato: Bien, mejorar, acciones

## Datos de la iteración

| Dato | Valor |
|---|---|
| Horas planeadas | No se estimó aparte para esta fase: las 47.5 h calculadas en [planeacion.md](planeacion.md#3-capacidad-del-equipo-en-la-iteración-1) corresponden a la implementación (Iteración 2), no a Especificar/Planear/Descomponer |
| Horas reales | *(autoreportar por integrante en la ceremonia)* |
| Ítems terminados | 5 de 5 especificaciones (CU-01 a CU-05: spec+plan+tasks completos), más visión, drivers, 6 ADR y vistas 4+1 |
| Pull requests revisados en un día hábil | 12 de 12 fusionadas — todas revisadas y fusionadas el mismo día de su última actualización (según el historial de Git) |

## Qué salió bien

- Las 12 pull requests del fin de semana se revisaron y fusionaron el mismo día de su última actualización, muy por debajo del máximo de 1 día hábil acordado en `normas.md`.
- Visión, drivers, los 6 ADR y las 4+1 vistas quedaron completos y corregidos (hay commits explícitos de corrección de orden y contenido) antes de empezar a especificar los casos de uso — buena disciplina de secuenciación.
- Los 5 casos de uso priorizados completaron sus 3 artefactos SDD (`spec.md`, `plan.md`, `tasks.md`) en el mismo fin de semana, con trazabilidad completa a drivers y ADR en cada uno.

## Qué se puede mejorar

- Hubo que corregir tareas repetidas en los `tasks.md` de CU-04 y CU-05 el mismo domingo poco antes de cerrar — la descomposición final se hizo con algo de prisa cerca del límite del fin de semana.
- Varios commits de corrección (visión, drivers, CU-01) sugieren que el primer borrador de cada documento necesitó una segunda pasada — vale la pena una revisión cruzada antes de dar un documento por cerrado, no después.
- Toda la especificación de 5 casos de uso (57 sub-issues de implementación incluidos) se concentró en un único fin de semana muy intenso, sin dejar margen para empezar siquiera el andamiaje de código — la Iteración 2 arranca con el 100 % de la implementación por construir.

## Acciones

| Acción | Responsable | Verificación | Issue |
|---|---|---|---|
| *(propuesta a confirmar)* Revisar en pareja cada documento de Semana 0 y cada `spec.md`/`plan.md` antes de darlo por cerrado, no solo antes de la fusión del PR | Jacobo Arroyave | Ningún commit de "corrección" sobre un documento ya cerrado en la Iteración 2 | *(por crear)* |
| *(propuesta a confirmar)* Empezar la implementación de `CU-01` (andamiaje base) el primer día de la Iteración 2, sin esperar a tener el resto de specs repasados | Daniel Cardona | Primer commit de código fuente dentro de las primeras 24 h de la Iteración 2 | *(por crear)* |
| *(por definir en la ceremonia, según lo que el equipo discuta)* | | | |

*(Actualización: la acción anterior quedó superada por los hechos — `CU-01` se implementó y validó por completo el mismo 30/11, dentro de la Iteración 1 extendida, no "el primer día de la Iteración 2".)*

Cada acción se registra como issue con la etiqueta "mejora" y entra a la iteración 2.

## Seguimiento de acciones anteriores

No aplica: es la primera retrospectiva.
