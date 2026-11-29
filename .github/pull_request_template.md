## Issue / Sub-issue que resuelve

<!-- Escribe "Closes #" seguido del número del issue o sub-issue (uno por línea). Ejemplo: Closes #14 -->
Closes #

> **Recordatorio de merge:** usar **Create a merge commit** o **Rebase and merge** si el PR contiene más de una tarea `T-xx` (no usar *Squash and merge* para conservar la trazabilidad de un commit por tarea).

## Trazabilidad SDD

- **Caso de uso:** CU-
- **Carpeta spec:** `specs/NNN-nombre/` *(o `N/A` si es configuración/documentación general)*
- **Tarea(s) de `tasks.md`:** T-
- **Resumen del cambio:** 

## Tipo de cambio

- [ ] `feat`: Implementación de tarea(s) en `src/`
- [ ] `fix`: Corrección tras validación o revisión
- [ ] `docs`: Documentación, ADRs, vistas o archivos SDD (`spec.md`, `plan.md`, `tasks.md`, `validacion.md`)
- [ ] `chore`: Configuración, esquema SQL/seed, scripts o herramientas del equipo

## Lista de verificación de calidad y arquitectura

*(Basada en `docs/equipo/convenciones-git-sdd-calidad.md` — debe ser verificada por un integrante distinto del autor).*

### Arquitectura y restricciones técnicas
- [ ] **Regla de dependencia (`RT-02`):** ningún archivo en `src/backend/nucleo/` importa de `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode` ni `node:fs`.
- [ ] **Reloj como puerto (`RT-05`):** no hay llamadas a `new Date()` ni `Date.now()` dentro de `src/backend/nucleo/`.
- [ ] **Sin acoplamiento a proveedores (`RT-03`):** no hay `if/switch` por proveedor dentro de `nucleo/`; el cableado va solo en `configuracion/contenedor.ts`.
- [ ] **Coherencia arquitectónica:** los componentes y rutas coinciden con `docs/vistas/03-desarrollo.md`, los ADR y el glosario de `docs/arquitectura.md`.

### Persistencia, código limpio y reglas de negocio
- [ ] **PostgreSQL y concurrencia (`ADR-004`, `ADR-005`):** consultas parametrizadas; bloqueos `FOR UPDATE` cortos sin llamadas externas dentro del lock y en orden canónico.
- [ ] **Clean Code, SOLID y privacidad (`RT-08`, `RN-04`):** código legible, sin duplicación ni exposición indebida de datos personales.

### Trazabilidad SDD y proceso
- [ ] **Un commit por tarea (`RN-03`):** cada commit lleva el ID de su tarea (`T-XX`) o fase, y su casilla `[x]` quedó marcada en `tasks.md`.
- [ ] **Sincronización *spec-anchored*:** si cambió algún comportamiento esperado, `spec.md` se actualizó en el mismo commit.
- [ ] **Revisión por otro integrante:** aprobado por alguien distinto del autor dentro de 1 día hábil.
