# Fase 4: Implementar

Entrada: `AGENTS.md`, `docs/arquitectura.md`, `spec.md`, `plan.md`, `tasks.md` y el ID de la tarea indicada (T-NN).

Reglas:
- Implementar solo la tarea T-NN. No tocar archivos que la tarea no menciona.
- Respetar la regla de dependencia hexagonal: `src/backend/nucleo/` no importa de `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode` ni `node:fs`; `nucleo/dominio/` no importa nada externo al lenguaje.
- Usar `PuertoReloj.ahora()` para consultar la hora: prohibido llamar `new Date()` o `Date.now()` dentro de `src/backend/nucleo/`.
- Usar los nombres del Glosario (`docs/arquitectura.md`, sección 10) y no agregar librerías que ningún ADR haya aprobado.
- Si hay una ambigüedad, preguntar; no resolverla por cuenta propia.
- Si el comportamiento esperado cambia, actualizar `spec.md` en el mismo cambio.
- Al terminar: marcar la casilla `[x]` en `tasks.md`, listar los archivos cambiados, proponer el mensaje de commit con el ID (`T-NN ... (CU-NN)`) y detenerse.

La persona lee el cambio completo, confirma con un commit que lleva el ID de la tarea en el mensaje y pide la siguiente.
