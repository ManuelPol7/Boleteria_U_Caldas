# Uso de Inteligencia Artificial

**Equipo:** CS·Code Solutions · **Proyecto:** Sistema de boletería para los eventos culturales de la Universidad de Caldas
**Responsable del registro:** Daniel Cardona (`SOP-03`, Iteración 2) · **Revisa:** Jacobo Arroyave Ortiz (gerente de calidad y proceso)

> Este documento responde al punto 5 de los entregables exigidos en [`docs/enunciado_del_proyecto_final.md`](enunciado_del_proyecto_final.md#evaluación) y desarrolla la política fijada en la sección "Uso de inteligencia artificial" de ese mismo enunciado y en [`docs/equipo/convenciones-git-sdd-calidad.md`](equipo/convenciones-git-sdd-calidad.md#54-uso-de-inteligencia-artificial-y-sustentación) (`RN-03`).

## 1. Agentes utilizados

El flujo documentado en este registro -el arranque manual de [`AGENTS.md`](../AGENTS.md) y los seis prompts de `prompts/` (`0-arranque.md` a `5-validar.md`), las fases de la tabla de la sección 2 y los ejemplos de la sección 3- se ejecutó con **Claude (Claude Code / Cowork, Anthropic)**, que es el agente con el que se generó y revisó la evidencia citada en este documento (commits, `validacion.md`, actas de ceremonias). Cada integrante abrió sesiones independientes del agente para su propio bloque de trabajo (ver [`roles.md`](equipo/roles.md) y el balance de carga en `docs/ceremonias/*/planeacion.md`); no se compartió una única sesión entre integrantes.

**Aclaración (06/12/2026, previa a la sustentación):** al preguntar en el equipo qué herramientas de IA usa cada integrante para el proyecto, se confirmó que, además de Claude, algunos compañeros también usan **Antigravity (con un modelo Gemini)** y **GitHub Copilot** en su flujo de trabajo individual. Esa asociación por persona debe quedar clara antes de la sustentación, dado que cada integrante responde en vivo por el código a su nombre (`R-06`, ver sección 4). La evidencia citada en las secciones 2 y 3 de este documento corresponde específicamente a sesiones de Claude; no se afirma que todo el código del repositorio se haya generado exclusivamente con esta herramienta.

**Respuestas del equipo (en curso de recolección):**

- **Jacobo Arroyave Ortiz:** Antigravity, y según la tarea también herramientas que describió como «Neón» y «un orquestador» (nombres tal como los reportó el 06/12/2026 por chat del equipo; pendiente de precisar a qué producto exacto se refiere cada una).
- Resto del equipo (Manuel Hurtado, Camilo Niño, Manuel Portilla): respuesta pendiente al momento de escribir esto.

## 2. Fases en que se empleó

| Fase | Qué se generó con ayuda del agente | Ejemplo verificable en el repositorio |
|---|---|---|
| Semana 0 (arranque) | Borrador inicial de `vision.md`, `drivers.md`, las 6 ADR y las vistas 4+1 | Commits iniciales del proyecto, previos a `caso-01` |
| 1. Especificar | `spec.md` (escenarios Gherkin) de los 9 casos de uso | `specs/00N-*/spec.md` |
| 2. Planear | `plan.md` (componentes y ADR aplicadas) de los 9 casos de uso | `specs/00N-*/plan.md` |
| 3. Descomponer | `tasks.md` (sub-issues `T-xx` ≤ 4 h) de los 9 casos de uso | `specs/00N-*/tasks.md` |
| 4. Implementar | Código de producción en `src/backend/` y `src/frontend/`, una tarea `T-xx` por commit | 71 commits con formato `T-XX ... (CU-NN)` sobre 181 commits totales en el historial |
| 5. Validar | `validacion.md` de `CU-01` a `CU-09` completados y auditados con aprobación de calidad | `specs/00N-*/validacion.md` |
| Proceso y ceremonias | Borradores de actas de planeación, revisión y retrospectiva de ambas iteraciones, soporte de arranque y auditoría de cierre (`MEJ-01`) | `docs/ceremonias/iteracion-01/` y `docs/ceremonias/iteracion-02/` |

Las decisiones de arquitectura (elección entre alternativas en cada ADR, el estilo hexagonal, el reparto de bloques verticales por integrante) fueron discutidas y aprobadas por el equipo en las ceremonias de planeación; el agente no decidió por su cuenta cuál alternativa elegir.

## 3. Qué corrigió el equipo a mano

Todo lo generado se revisó antes de cada commit, como exige `RN-03`. Estos son casos concretos y verificables en el historial de Git, no una afirmación genérica:

- **Segunda pasada sobre documentos de Semana 0.** `vision.md`, `drivers.md` y la especificación de `CU-01` necesitaron una corrección posterior a su primer borrador (ver "Qué se puede mejorar" en [`retrospectiva.md`](ceremonias/iteracion-01/retrospectiva.md) de la Iteración 1). A partir de esto el equipo acordó la acción `MEJ-01`: revisión cruzada humana de cada documento *antes* de darlo por cerrado, no solo antes de fusionar el Pull Request.
- **Tareas duplicadas en la descomposición.** Los commits `36ff7d8` ("corrección tareas repetidas en 004") y `ee1b94b` ("corrección tareas repetidas en 005") corrigieron a mano sub-issues que el agente había descompuesto por duplicado en `tasks.md` de `CU-04` y `CU-05`.
- **Principios SOLID reforzados en el dominio.** Los commits `20e9792` ("aplicar principio OCP en políticas de descuento de dominio") y `921ccd7` ("reforzar principios SOLID (SRP, OCP, LSP, ISP y DIP) en CU-04") son correcciones manuales sobre código que el agente había generado funcionalmente correcto pero con un diseño que no cumplía Clean Code/SOLID según el checklist de revisión (`docs/equipo/convenciones-git-sdd-calidad.md`, sección 6.C).
- **Error de sintaxis real detenía el arranque.** El commit `74fd1cb` ("cerrar llave faltante en `PagarReservaUseCase`") corrigió una llave de cierre faltante que impedía compilar; se detectó al ejecutar el backend, no durante la generación de código.
- **Inconsistencia de nomenclatura entre especificación y configuración.** Los `spec.md` (lenguaje Gherkin, orientado al negocio) nombran las pasarelas como `pasarela_a` / `pasarela_b`, mientras una versión intermedia de `.env.example` usó `pasarela-a` / `pasarela-b`. Esto rompía el arranque del backend con el error `Configuración inválida en .env`. El equipo lo corrigió en dos pasadas (`dcadeb4`, PR `#159`, y `c2851a3`, PR `#160`), estandarizando el código (`PASARELAS_VALIDAS`, `obtenerPasarelaId()` en `AdaptadorPasarelaA`/`AdaptadorPasarelaB`, `.env.example`) al guion bajo `pasarela_a` / `pasarela_b` en todo el repositorio. Es el ejemplo más claro de que **el equipo depura y no delega la coherencia del sistema al agente**: el error se detectó al correr el proyecto localmente, no durante una revisión de código en pantalla.
- **Regla de dependencia (`RT-02`) verificada manualmente en cada Pull Request.** Antes de aprobar, el revisor ejecuta `grep -r` sobre `src/backend/nucleo/` buscando imports prohibidos (`fastify`, `pg`, `qrcode`, `node:fs`, rutas a `adaptadores/`); ningún PR se fusionó sin esa verificación humana.
- **Auditoría cruzada SDD y verificación de inconsistencias al cierre de Iteración 2 (`MEJ-01`, `#157`).** Al auditar manualmente `main` antes de etiquetar `v1.0`, el Gerente de calidad detectó y corrigió defectos concretos no detectados en entregas previas: (a) en `specs/008-consultar-eventos-admin/spec.md:21`, el Escenario 2 pedía una reserva de `6` boletas que violaba `RN-02` (`1..4`) y la restricción SQL `CHECK (cantidad_boletas BETWEEN 1 AND 4)`, dejando `validacion.md` en `No cumple`, por lo que se sincronizó a `4 + 4 + 2` boletas y se revalidó contra PostgreSQL real; (b) en `docs/arquitectura.md` §8 había nombres de carpetas erróneos (`006-confirmar-pago-tardio`, `007-consultar-reserva-y-boletas`) y `docs/drivers.md` mantenía a `CU-09` como `*(pendiente)*`; (c) se identificó la coexistencia redundante de `solicitarReembolso` (`CU-06`) y `reembolsar` (`CU-09`) en `PuertoPasarelaPago`; y (d) al redactar las actas de `iteracion-02` se descartaron referencias inexistentes sugeridas inicialmente fuera del catálogo real (`CON-01..CON-05`) conservando únicamente identificadores verificados en `vision.md` y `drivers.md`.
- **Diagramas de secuencia sobrantes o mal etiquetados.** Los commits `e2dd653` y `24a9bd7` corrigieron diagramas PlantUML generados de más o con una nota de estilo incorrecta.
- **Auditoría independiente del líder de equipo previa a la sustentación (06/12/2026).** Carlos Daniel Cardona Acosta pidió al agente una revisión escenario por escenario de `CU-06` a `CU-09` contra el código real, no solo contra sus `validacion.md`. El agente encontró que `obtenerReservasActivasPorEvento` (`CU-09`) no aplicaba el mismo criterio de vencimiento perezoso que ya usan `CU-04` y `CU-06`, permitiendo cancelar y notificar una reserva `vigente` ya vencida sin tocar. El líder de equipo decidió corregirlo de inmediato, documentarlo en `specs/009-cancelar-evento/` (nuevo escenario 13, tarea `T-14`) y en las ceremonias de Iteración 2, y dejó explícitamente registrado que la corrección inicialmente solo se verificó por compilación y revisión de código (el agente no tenía acceso directo al entorno Windows del equipo con PostgreSQL local). Ese mismo 06/12/2026, el líder de equipo confirmó en vivo el escenario 13 desde su propia máquina (PostgreSQL 17.12 local, backend real), con el agente guiando los comandos paso a paso, cerrando la acción `A-04` en `retrospectiva.md` con evidencia HTTP/PostgreSQL real antes de la sustentación.

## 4. Lo que el agente no decidió

Conforme a la política del enunciado y de `convenciones-git-sdd-calidad.md` sección 5.4:

- Ninguna de las 6 ADR fue aceptada automáticamente: cada una pasó por aprobación humana del gerente de desarrollo (Manuel Hurtado) antes de avanzar a la fase de Descomponer.
- El reparto del trabajo en bloques verticales continuos (una persona, un caso de uso completo) fue una decisión tomada en la ceremonia de planeación de la Iteración 1, no una sugerencia del agente.
- Cada integrante puede explicar y modificar en vivo el código que aparece a su nombre en el historial de Git (condición de sustentación, `R-06`); el equipo responde por cada línea del repositorio sin importar quién o qué la escribió.

## 5. Estado de este registro

Completado inicialmente el 04/12/2026 (`SOP-03`, issue `#156`), actualizado el 06/12/2026 durante la auditoría de calidad y cierre de `MEJ-01` (`#157`), nuevamente el 06/12/2026 tras la auditoría independiente del líder de equipo sobre `CU-09` (T-14), y una tercera vez el 06/12/2026 para aclarar que no todo el equipo usó exclusivamente Claude, antes de etiquetar `v1.0` y de la sustentación del 09/12/2026.
