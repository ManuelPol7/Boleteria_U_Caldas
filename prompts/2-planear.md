# Fase 2: Planear

Entrada: `AGENTS.md`, `docs/arquitectura.md`, `docs/vistas/03-desarrollo.md` y el `spec.md` de la funcionalidad indicada.

Produce `plan.md` con estas secciones:

```text
# Plan: NNN <nombre>
## Decisiones que aplican   (ADR y vistas, con su ID)
## Componentes              (rutas de archivos según docs/vistas/03-desarrollo.md, cubriendo el recorrido vertical: núcleo, adaptador PostgreSQL/externos, controlador Fastify y pantalla React en src/frontend/)
## Flujo                    (diagrama de secuencia de docs/diagramas/secuencias/ si existe, o flujo paso a paso entre componentes)
## Fuera de alcance
```

Reglas:
- Si `spec.md` todavía tiene marcas `[NECESITA ACLARACIÓN]`, no planear: avisar y detenerse.
- El plan no rehace la arquitectura: la aterriza en la funcionalidad.
- No inventar componentes que no estén en `docs/vistas/03-desarrollo.md` y en los ADR aprobados.
- Cubrir siempre el recorrido vertical completo (núcleo hexagonal, persistencia real en PostgreSQL, endpoint Fastify y pantalla web en `src/frontend/`).
- Si el plan necesita una decisión que no existe, detenerse: primero se escribe el ADR.
- Al terminar, detenerse y esperar revisión humana del Gerente de desarrollo.
