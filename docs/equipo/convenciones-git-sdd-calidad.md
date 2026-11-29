# Convenciones de Git, SDD y Lista de Verificación de Calidad

**Equipo:** CS·Code Solutions · **Proyecto:** Sistema de boletería para los eventos culturales de la Universidad de Caldas  
**Custodio:** Jacobo Arroyave Ortiz — Gerente de calidad y proceso  
**Versión:** 1.0 · **Vigencia:** Iteraciones 1 y 2

> Manual operativo obligatorio para todo el equipo. Complementa [normas.md](normas.md) y [roles.md](roles.md), y materializa las reglas de proceso, trazabilidad SDD y revisión de código exigidas en el proyecto.

---

## 1. Propósito y alcance

Este documento elimina cualquier ambigüedad sobre **cómo creamos ramas, cómo nombramos commits, cómo abrimos y revisamos Pull Requests, cómo manejamos el tablero en GitHub Projects y cómo ejecutamos SDD entre los cinco integrantes**. Todo cambio que ingrese al repositorio debe cumplir estas reglas sin excepciones.

---

## 2. Estrategia de ramas (GitHub Flow)

El equipo trabaja con **GitHub Flow**: una sola rama permanente (`main`) y ramas cortas que nacen de `main` y regresan a `main` mediante Pull Request revisado. No se usa `develop` ni ramas por persona de larga duración.

### 2.1 Protección y reglas de `main`

- **`main` siempre debe compilar, arrancar y respetar la arquitectura.**
- **Prohibido hacer `git push` directo a `main`.** Todo cambio entra exclusivamente por Pull Request.
- **Mínimo 1 aprobación obligatoria** de un integrante distinto al autor antes de hacer merge.
- **Borrado automático de ramas:** activar en GitHub la opción *Automatically delete head branches* (o borrar la rama inmediatamente tras el merge) para no acumular ramas obsoletas.

### 2.2 Convención de nombres de ramas

Todas las ramas se escriben en **minúsculas, sin tildes, sin espacios y separadas por guiones (`-`)**, usando uno de estos cuatro prefijos:

| Prefijo | Cuándo se usa | Formato | Ejemplos reales |
|---|---|---|---|
| `docs/` | Documentación en `docs/`, `AGENTS.md`, `prompts/` o fases SDD (`spec.md`, `plan.md`, `tasks.md`, `validacion.md`) | `docs/<tema>` o `docs/cuNN-<fase>` | `docs/sdd-base`, `docs/cu04-spec-plan-tasks` |
| `chore/` | Andamiaje inicial, configuración de TypeScript/Fastify/Vite, esquema SQL (`db:setup`), semillas (`db:seed`), `.env.example`, `README.md`, plantillas GitHub | `chore/<tema>` | `chore/convenciones-pr-template`, `chore/setup-backend-postgres` |
| `feat/` | Implementación de una o más tareas `T-xx` de código de producción (`src/`) | `feat/cuNN-tXX-<resumen>` o `feat/cuNN-<frente>` | `feat/cu04-t01-entidad-reserva`, `feat/cu05-pasarela-b` |
| `fix/` | Corrección de errores detectados en `validacion.md`, en revisión de PR o en pruebas manuales | `fix/cuNN-<resumen>` | `fix/cu04-tope-boletas` |

**Regla de duración:** una rama de `feat/` o `fix/` debe vivir idealmente **menos de 24 a 48 horas** para minimizar conflictos entre compañeros.

### 2.3 Regla crítica de Merge en GitHub (NO usar *Squash and merge*)

En este proyecto la rúbrica exige **trazabilidad de un commit por tarea `T-xx`** (`15 % SDD y trazabilidad`). Por eso:

- **SIEMPRE usar *Create a merge commit* (o *Rebase and merge*)** al aprobar un Pull Request.
- **PROHIBIDO usar *Squash and merge*** cuando el Pull Request contenga más de una tarea `T-xx` o más de una fase SDD, porque *Squash* funde todos los commits en uno solo y destruye la evidencia de *"un commit por tarea"* en el historial de Git.

### 2.4 Etiquetas oficiales (*Tags*) sobre `main`

| Etiqueta | Momento | Qué debe contener |
|---|---|---|
| **`v0.1`** | Cierre de Iteración 1 (viernes 4 de diciembre) | Núcleo hexagonal + primeros casos de uso implementados y validados (sugerido `CU-01` a `CU-05` con pasarelas A y B), vistas y secuencias completas, acta de revisión, retrospectiva y planeación de Iteración 2. |
| **`v1.0`** | **1 día antes** de la fecha pactada para la sustentación final | Sistema completo (`src/`, `docs/`, `specs/`, `README.md`, `docs/USO_IA.md`, actas de ambas iteraciones). **Los commits posteriores a `v1.0` no se evalúan.** |

### 2.5 Rutina diaria en la terminal (5 pasos)

Cada vez que un integrante vaya a trabajar en un issue o sub-issue:

```bash
# 1. Partir siempre desde main actualizado
git checkout main && git pull origin main

# 2. Crear una rama corta para el trabajo asignado
git checkout -b feat/cu04-t01-entidad-reserva

# 3. Ejecutar la tarea en una sesión nueva, revisar el diff y hacer commit con el ID de la tarea
git add src/ specs/004-reservar-boletas/tasks.md
git commit -m "T-01 Entidad Reserva y reglas de vigencia (CU-04)"

# 4. Antes de subir, traer lo último de main para resolver posibles conflictos en local
git fetch origin && git merge origin/main

# 5. Subir la rama y abrir Pull Request con "Closes #<issue>"
git push -u origin feat/cu04-t01-entidad-reserva
```

---

## 3. Convención de commits (trazabilidad 1 a 1 con SDD)

Regla de oro de implementación: **1 tarea `T-xx` de `tasks.md` = 1 sesión nueva con el agente de IA = 1 commit en Git**. Nunca mezclar dos tareas `T-xx` ni dos casos de uso distintos en un mismo commit.

### 3.1 Formatos obligatorios de mensaje de commit

| Tipo de trabajo | Formato obligatorio | Ejemplo concreto |
|---|---|---|
| Fase 1 SDD — Especificar | `NNN Especificar: spec.md de <Nombre CU>` | `004 Especificar: spec.md de Reservar boletas` |
| Fase 2 SDD — Planear | `NNN Planear: plan.md de <Nombre CU>` | `004 Planear: plan.md de Reservar boletas` |
| Fase 3 SDD — Descomponer | `NNN Descomponer: tasks.md de <Nombre CU>` | `004 Descomponer: tasks.md de Reservar boletas` |
| Fase 4 SDD — Implementar tarea | `T-XX <Descripción corta de la tarea> (CU-NN)` | `T-01 Entidad Reserva y reglas de vigencia (CU-04)` |
| Fase 5 SDD — Validar | `T-XX Validación de la spec NNN (CU-NN)` | `T-08 Validación de la spec 004 (CU-04)` |
| Arranque / Docs / Soporte | `<docs\|chore\|fix>: <descripción corta>` | `chore: configurar Fastify, TypeScript y esquema PostgreSQL` |

### 3.2 Regla *spec-anchored* (sincronización código ↔ especificación)

- Si durante la implementación o validación cambia algún comportamiento esperado, **`spec.md` se actualiza en el mismo commit que el código** (o antes en un commit previo explícito). Nunca se corrige solo el código dejando el `spec.md` desactualizado.
- Al terminar una tarea `T-xx`, en el **mismo commit** de esa tarea se marca su casilla `[x]` dentro de `specs/NNN-nombre/tasks.md`.
- **Prohibido editar archivos del núcleo** (`src/backend/nucleo/`) cuando el objetivo sea únicamente agregar o cambiar una pasarela de pago, un adaptador de mensajería o el reloj (`RT-03`, `EAC-01`).

---

## 4. Tablero en GitHub Projects, Issues y Sub-issues

El tablero administra **todo** el trabajo del equipo (`10 % Proceso de equipo` en la evaluación):

1. **Un issue padre por cada caso de uso del catálogo** de [drivers.md](../drivers.md#1-catálogo-de-casos-de-uso) (`CU-01` a `CU-09`) desde la planeación inicial, incluidos los de Iteración 2 (`CU-06` a `CU-09`) aunque aún estén en *Backlog*.
2. **Criterios de aceptación en el issue padre:** cuando un `CU-NN` entra a iteración y tiene `spec.md` aprobado, el cuerpo de su issue padre debe incluir los escenarios Gherkin de `spec.md` como lista de criterios de aceptación.
3. **Sub-issues por tarea `T-xx` (límite estricto de 4 horas):** cada tarea de `specs/NNN-nombre/tasks.md` se registra como un **sub-issue** vinculado al issue padre del `CU-NN`, con:
   - **Estimación <= 4 horas** (el ítem completo de `CU-NN` puede superar las 4 horas; **ningún sub-issue individual puede superar las 4 horas**).
   - **Responsable asignado** (uno de los 5 integrantes).
   - **Iteración asignada** (`Iteración 1` o `Iteración 2`).
4. **Cierre automático con `Closes #`:** toda descripción de Pull Request debe escribir `Closes #<número>` por cada issue o sub-issue que resuelve (por ejemplo, `Closes #14`). Si un PR resuelve dos sub-issues ligados, escribir uno por línea (`Closes #14` y debajo `Closes #15`). Al integrarse el PR a `main`, GitHub cierra los issues y actualiza el tablero automáticamente.
5. **Issues de mejora de retrospectiva:** todas las acciones acordadas al cierre de la Iteración 1 en [retrospectiva.md](../ceremonias/iteracion-01/retrospectiva.md) se crean como issues con la etiqueta **`mejora`** y su cumplimiento se verifica obligatoriamente en la revisión y retrospectiva de la Iteración 2.

---

## 5. Flujo SDD, compuertas humanas por rol TSPi y regla de verticalidad

### 5.1 Arranque obligatorio de cada sesión con agente de IA

Cada fase o tarea `T-xx` se ejecuta en una **sesión nueva** cargando manualmente al inicio:
1. `AGENTS.md` (reglas permanentes en la raíz del repo).
2. [arquitectura.md](../arquitectura.md) (mapa de arquitectura, ADRs, vistas y glosario).
3. El prompt correspondiente de `prompts/` (`0-arranque.md` + `1-especificar.md` a `5-validar.md`).

### 5.2 Compuertas de revisión humana por rol TSPi

Ninguna fase SDD se da por cerrada sin revisión humana de un integrante distinto al autor:

| Rol TSPi | Responsable | Qué revisa y evidencia que deja |
|---|---|---|
| **Líder de equipo** | Daniel Cardona | Convoca ceremonias; registra [planeacion.md](../ceremonias/iteracion-01/planeacion.md), [revision.md](../ceremonias/iteracion-01/revision.md) y su equivalente de Iteración 2; interlocutor con el docente. |
| **Gerente de desarrollo** | Manuel Hurtado | Custodia `docs/` y [arquitectura.md](../arquitectura.md); **revisa y aprueba cada `plan.md`** verificando que cita ADRs reales y no inventa componentes fuera de [03-desarrollo.md](../vistas/03-desarrollo.md). |
| **Gerente de planeación** | Camilo Niño | Administra GitHub Projects, capacidad por iteración y selección de `CU`; registra estimaciones <= 4 h y compara lo planeado frente a lo real en cada revisión. |
| **Gerente de calidad y proceso** | Jacobo Arroyave | Mantiene este documento y la [plantilla de Pull Request](../../.github/pull_request_template.md); **vigila la regla de dependencia en cada PR**; **revisa y aprueba cada `validacion.md`**; modera las retrospectivas. |
| **Gerente de soporte** | Manuel Portilla | Administra repositorio, protección de `main`, permisos, `README.md`, configuración `.env` / `.env.example` y el script de datos de demostración (`db:seed`). |

### 5.3 Regla anti-corte de cadena (recorrido vertical completo)

Para evitar que queden decisiones documentadas sin código (como ocurrió en el proyecto de ejemplo de certificados), **todo `plan.md` y `tasks.md` de un caso de uso debe contemplar su recorrido vertical completo**, de adentro hacia afuera:

```text
nucleo/dominio/ ─▶ nucleo/puertos/ ─▶ nucleo/casos-uso/ ─▶ adaptadores/salida/ (PostgreSQL real + simuladores)
                                                                     │
                                                                     ▼
src/frontend/ (pantalla React + Vite) ◀── adaptadores/entrada/http/ (Fastify) ◀── configuracion/contenedor.ts
```

1. Ningún caso de uso se da por terminado "solo con backend" o "solo con repositorios en memoria".
2. Cada tarea de `tasks.md` toca idealmente **una clase o archivo** (o un módulo muy acotado <= 4 h) siguiendo el orden de adentro hacia afuera.

### 5.4 Uso de Inteligencia Artificial y sustentación

- Se espera usar agente de IA en las fases SDD, pero **todo lo generado se lee línea por línea antes del commit**; el equipo responde por todo el repositorio.
- Las decisiones arquitectónicas **no se delegan a la IA**. Si el código generado viola la regla de dependencia o contradice un ADR, se corrige el código o se crea un ADR nuevo antes del merge.
- Cada integrante debe poder explicar y modificar en vivo (en máx. 15 min) el código que figura en sus commits.
- Al cierre del proyecto se completa `docs/USO_IA.md` indicando agente usado, fases en que se empleó y qué corrigió el equipo manualmente.

---

## 6. Lista de verificación oficial de revisión de código (Code Review Checklist)

Todo revisor de un Pull Request (máximo **1 día hábil** después de abierto, según [normas.md](normas.md#6-entregas-internas)) debe verificar los siguientes puntos antes de dar *Approve*:

### A. Regla de dependencia y arquitectura hexagonal (**BLOQUEANTE — `RT-02`**)

- [ ] **Cero imports hacia afuera en `nucleo/`:** ningún archivo dentro de `src/backend/nucleo/` importa de `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode`, `node:fs` ni clientes HTTP externos.
- [ ] **Dirección de dependencias:** `nucleo/dominio/` no importa nada de `nucleo/casos-uso/` ni de `nucleo/puertos/`.
- [ ] **Composición única:** el cableado de implementaciones concretas ocurre exclusivamente en `src/backend/configuracion/contenedor.ts` (`ADR-006`), nunca dentro de casos de uso ni controladores de negocio.
- [ ] **Cero invención de componentes:** los archivos creados/modificados corresponden a los componentes de [03-desarrollo.md](../vistas/03-desarrollo.md) y al `plan.md` aprobado.

### B. Restricciones técnicas obligatorias (`RT-03`, `RT-05`, `ADR-004`, `ADR-005`, `ADR-006`)

- [ ] **Tiempo como puerto (`RT-05`):** prohibido llamar `new Date()` o `Date.now()` dentro de `src/backend/nucleo/`; toda consulta de fecha/hora entra por `PuertoReloj.ahora()`.
- [ ] **Proveedores intercambiables (`RT-03`):** no existen condicionales (`if`/`switch`) por nombre de pasarela o mensajería dentro de `nucleo/`.
- [ ] **Concurrencia y bloqueos cortos (`ADR-005`):** en PostgreSQL las transacciones `SELECT ... FOR UPDATE` no mantienen bloqueos abiertos mientras llaman a pasarela, SIA o mensajería, y respetan el orden canónico `evento → localidades → reservas`.
- [ ] **Persistencia segura (`ADR-004`):** todas las consultas SQL con `pg` son parametrizadas (`$1, $2...`) y sin SQL concatenado.
- [ ] **Privacidad y reglas de negocio (`RN-02`, `RN-04`, `RT-09`):** sin contraseñas ni datos personales extra fuera de `documento`, `correo`, `celular` y `consentimientoDatos`; máximo 4 boletas por comprador y evento; descuento (50 % / 30 %) en máximo 1 boleta por comprador y evento; `codigoUnico` criptográfico aleatorio no consecutivo.

### C. Clean Code, SOLID y Glosario (`RT-08`)

- [ ] **Lenguaje ubicuo:** nombres de clases, estados, atributos y métodos coinciden con el [Glosario](../arquitectura.md#10-glosario) (no mezclar sinónimos como *ticket/entrada* por *boleta*).
- [ ] **Legibilidad y SOLID:** funciones pequeñas y cohesivas, nombres claros, sin código duplicado ni comentarios innecesarios, cumpliendo SRP, OCP, LSP, ISP y DIP.
- [ ] **Frontend sin reglas huérfanas (`ADR-003`):** cualquier validación en React es únicamente de usabilidad; las reglas reales se validan siempre en `nucleo/`.

### D. Trazabilidad SDD y Proceso (`RN-03`)

- [ ] **Revisor distinto del autor** y retroalimentación concreta con alternativa de mejora ([normas.md](normas.md#5-respeto-y-manejo-de-desacuerdos)).
- [ ] **1 commit por tarea `T-xx`** con su ID en el mensaje (`T-XX ... (CU-NN)`), y casilla `[x]` marcada en `tasks.md`.
- [ ] **Sincronización `spec.md`:** si el comportamiento cambió, `spec.md` se actualizó en el mismo commit.
- [ ] **`Closes #<issue>`** presente en la descripción del PR y estrategia de merge fijada en *Create a merge commit* o *Rebase and merge*.
