# Fase 5: Validar

Entrada: `AGENTS.md`, `docs/arquitectura.md`, `spec.md`, `plan.md`, `tasks.md` y el código de `src/`.

Produce `validacion.md` con:

```text
## Validación funcional
| Escenario | Resultado (Cumple o No cumple) | Evidencia |

## Validación arquitectónica
- Regla de dependencia: ningún import desde `src/backend/nucleo/` hacia `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode` o `node:fs`.
- Tiempo como puerto: sin llamadas a `new Date()` ni `Date.now()` en `src/backend/nucleo/` (uso exclusivo de `PuertoReloj`).
- Cada ADR citado en el plan se ve en el código (PostgreSQL real con `pg`, React + Vite, composición en `configuracion/contenedor.ts`).
- Se cumplen las convenciones de `AGENTS.md` y el Glosario de `docs/arquitectura.md`.
```

Reglas:
- Un resultado por cada escenario de `spec.md`, con evidencia concreta (salida de ejecución, archivo y línea, o captura/respuesta verificada).
- No dar un escenario por cumplido sin evidencia.
- Si algo no coincide, informarlo; no corregirlo en esta fase.
- Al terminar, detenerse: la persona (y el Gerente de calidad y proceso) verifica la evidencia.
