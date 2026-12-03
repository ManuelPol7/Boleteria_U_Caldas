# Validación — CU-01 Registrar evento en borrador

**Fecha de validación:** 30 de noviembre de 2026
**Validado por:** Carlos Daniel Cardona Acosta (líder de equipo)
**Spec validada:** [`spec.md`](./spec.md) · **Tareas cubiertas:** T-01 a T-14 (`tasks.md`)
**Revisión humana de calidad:** Aprobado por Jacobo Arroyave Ortiz (Gerente de calidad y proceso) — 2 de diciembre de 2026 ([PR #85](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/85#issuecomment-7363365594))

## 1. Entorno de ejecución

- **Backend:** `npm run dev` (Fastify) escuchando en `http://localhost:3000`, `MODO_RELOJ=controlable`.
- **Base de datos:** PostgreSQL 17 local nativo (sin Docker), base `boleteria_db` creada e inicializada con `npm run db:setup` (tablas `eventos` y `localidades`, `ADR-004`).
- **Frontend:** `npm run dev` (Vite) en `src/frontend/`, servido en `http://localhost:5173`.
- Ambos procesos corriendo simultáneamente, en la máquina del líder de equipo, sin mocks: cada solicitud HTTP atraviesa el stack completo (`ControladorHTTPOrganizador` → `GestionEventosUseCase` → `RepositorioEventosPostgres` → PostgreSQL real).

## 2. Metodología

Se verificaron los 10 escenarios Gherkin de `spec.md` por dos vías complementarias:

1. **Automatizada (`ps1/validar-cu01.ps1`):** script auxiliar de PowerShell de ejecución manual (no constituye una suite automatizada de pruebas, conforme a `RT-08`/`DT-04`) que ejecuta cada escenario contra la API real vía `Invoke-WebRequest`, fija/adelanta el reloj controlable cuando el escenario lo requiere, y verifica código HTTP y cuerpo de respuesta.
2. **Manual, extremo a extremo por la interfaz web (`/organizador`):** registro real de un evento desde `PaginaOrganizador.tsx`, y manipulación del reloj controlable desde `BarraRelojDemo.tsx` para confirmar visualmente el escenario `EAC-03` (T-12/T-13).

## 3. Resultado por escenario

| # | Escenario (`spec.md`) | Resultado | Evidencia |
|---|---|---|---|
| 1 | Varias localidades válidas en un solo paso | ✅ Pasa | Script: `201 Created`, estado `borrador`, 2 localidades conservadas (Platea/General) |
| 2 | Una única localidad válida | ✅ Pasa | Script: `201 Created`, 1 localidad conservada |
| 3 | Evento duplicado en nombre/fecha/hora/lugar permitido | ✅ Pasa | Script: dos registros `201 Created` con IDs distintos, cada uno con su propia localidad "General" |
| 4 | Rechazo por datos obligatorios faltantes (nombre vacío) | ✅ Pasa | Script: `400 Bad Request` |
| 5 | Rechazo por 0 localidades | ✅ Pasa | Script: `400 Bad Request` |
| 6 | Rechazo por aforo no positivo | ✅ Pasa | Script: `400 Bad Request` |
| 7 | Rechazo por precio COP igual a 0 y negativo (dos intentos) | ✅ Pasa | Script: ambos intentos `400 Bad Request` |
| 8 | Rechazo por nombres de localidad duplicados (mayúsculas/espacios) | ✅ Pasa | Script: `400 Bad Request` |
| 9 | Rechazo por fecha/hora no posterior a la actual (misma hora y hora pasada) | ✅ Pasa | Script: ambos intentos `400 Bad Request` |
| 10 | `EAC-03` — rechazo inmediato tras adelantar el reloj controlable, sin espera real | ✅ Pasa | Script: reloj fijado en `17:00`, adelantado a `18:05`, evento con hora `18:00` rechazado con `400` en la misma ejecución (0 s de espera real). **Confirmado además manualmente en la UI**: desde `/organizador`, al usar el botón "+1 día" de `BarraRelojDemo.tsx` el reloj avanzó a `2026-12-11`, y un evento con fecha `02/12/2026` (ya pasada respecto al reloj) fue rechazado de inmediato por la interfaz con el mismo mensaje de `ControladorHTTPOrganizador` |

**16 de 16 aserciones automatizadas pasaron** (ejecución del 30/11/2026, 0 fallos). Salida completa archivada en el historial de conversación del líder con el equipo de soporte técnico (Claude).

## 4. Registro real extremo a extremo (evidencia de T-12/T-13)

Durante la validación manual se registró el evento real **"Evento Ejemplo"** desde `/organizador` (fecha `08/12/2026`, localidad "Ejemplo1": aforo 34, precio $2.300 COP), quedando persistido en PostgreSQL con **id autogenerado (`#5`)**, estado `borrador`, y confirmando:
- La `BarraRelojDemo.tsx` se muestra correctamente porque `MODO_RELOJ=controlable`.
- El formulario de `PaginaOrganizador.tsx` envía el payload exacto esperado por `POST /api/organizador/eventos`.
- La respuesta `201` se traduce en el resumen visual (id, estado, localidades) tal como describe `plan.md` sección "Flujo", paso 6.
- El evento no aparece en `/` (`PaginaCartelera.tsx`), confirmando que los borradores no se exponen públicamente.

## 5. Verificación arquitectónica

| Regla | Resultado | Método |
|---|---|---|
| `RT-02` — ningún archivo de `src/backend/nucleo/` importa `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode`, `node:fs` ni `node:crypto` | ✅ Cumple | `grep` recursivo sobre `src/backend/nucleo/`, sin coincidencias |
| `RT-05` — sin `new Date()` ni `Date.now()` dentro de `src/backend/nucleo/` | ✅ Cumple | `grep` recursivo sobre `src/backend/nucleo/`, sin coincidencias |
| Separación frontend/backend (`ADR-003`) | ✅ Cumple | `src/frontend/` no importa ningún módulo de `src/backend/` (confirmado por `grep`; las únicas menciones son comentarios que documentan el origen de los tipos replicados en `servicios/api.ts`) |
| Atomicidad transaccional (`ADR-005`) | ✅ Cumple (por código) | `GestionEventosUseCase.registrarEventoEnBorrador` construye y valida `Evento`/`Localidad` (lanzando `ErrorDominio`) **antes** de invocar `GestorTransacciones.ejecutarEnTransaccion`; ningún escenario de rechazo (4-10) llega a tocar `RepositorioEventosPostgres` |
| `tasks.md` sincronizado | ✅ Cumple | T-01 a T-14 marcados `[x]` |

## 6. Conclusión

**CU-01 — Registrar evento en borrador queda completamente validado**, extremo a extremo, contra una base de datos PostgreSQL real y sin mocks: los 10 escenarios de `spec.md` se comportan tal como se especificaron, las reglas arquitectónicas `RT-02`/`RT-05` se cumplen, y la interfaz web (`/organizador`) completa el flujo descrito en `plan.md` desde la captura hasta la confirmación visual del borrador persistido.

No se encontraron defectos. No quedan pendientes para CU-01.
