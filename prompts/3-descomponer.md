# Fase 3: Descomponer

Entrada: `AGENTS.md`, `docs/arquitectura.md`, `spec.md` y `plan.md` de la funcionalidad indicada.

Produce `tasks.md` con este formato:

```text
- [ ] T-NN Título corto
      Archivos: rutas que se crean o cambian
      Escenarios: los de spec.md que atiende
      Depende de: T-NN o "ninguna"
```

Reglas:
- Cada tarea es pequeña (estimable en <= 4 horas como sub-issue) y toca una sola clase o archivo (o un módulo muy acotado).
- Orden de adentro hacia afuera: dominio, puertos, casos de uso, adaptadores de salida/PostgreSQL, adaptadores de entrada/HTTP, composición (`configuracion/contenedor.ts`) y pantalla frontend React (`src/frontend/`).
- Cada escenario de `spec.md` aparece en al menos una tarea.
- Incluir una tarea final de validación que produce `validacion.md`.
- No escribir código en esta fase.
- Al terminar, detenerse y esperar revisión.
