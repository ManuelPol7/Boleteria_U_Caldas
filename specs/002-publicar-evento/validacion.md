# Validación — CU-02 Publicar evento

**Fecha de validación:** 1 de diciembre de 2026
**Spec validada:** [`spec.md`](./spec.md) · **Tareas cubiertas:** T-01 a T-06 (`tasks.md`); T-07 es esta validación
**Revisión humana de calidad:** Aprobada en backend y base de datos por Jacobo Arroyave Ortiz (Gerente de calidad y proceso) — 2 de diciembre de 2026 ([PR #87](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/87#issuecomment-7363366164)). Verificación en interfaz (`/organizador`) de los escenarios 2, 4, 6 y `EAC-03` completada el 9 de diciembre de 2026 (ver sección 5 y 6).

## 1. Entorno de ejecución

- **Backend:** Fastify compilado (`npm run build` → `node --env-file-if-exists=.env dist/servidor.js`) en `http://127.0.0.1:3000`, `MODO_RELOJ=controlable`.
- **Base de datos:** PostgreSQL local nativo (sin Docker), base `boleteria_db`, esquema aplicado con `npm run db:setup` (tablas `eventos` y `localidades`, `ADR-004`).
- Cada solicitud HTTP atraviesa el stack completo, sin mocks: `ControladorHTTPOrganizador` → `GestionEventosUseCase` → `RepositorioEventosPostgres` → PostgreSQL real.
- **Script auxiliar:** [`ps1/validar-cu02.ps1`](../../ps1/validar-cu02.ps1), con el mismo estilo que `ps1/validar-cu01.ps1`. No es una suite automatizada (`RT-08`, `DT-04`). Requiere el backend ya levantado y acepta `-BaseUrl`.

## 2. Metodología

El script ejecuta cada escenario contra la API real y, además de verificar código HTTP y mensaje, **consulta PostgreSQL directamente** (`pg`) para comprobar el estado persistido y las localidades. Para el Escenario 4 inserta en BD un evento `Festival de Jazz` en estado `cancelado`, porque ningún endpoint del MVP puede producir ese estado (`CU-09` aún no existe).

## 3. Resultado por escenario

| # | Escenario (`spec.md`) | Resultado | Evidencia (salida real del script) |
|---|---|---|---|
| 1 | Publicar un evento en borrador con fecha y hora vigentes | Cumple | `[OK] 200 OK y cambio de estado a publicado`; la respuesta conserva Platea (100, 30000) y General (250, 15000); en PostgreSQL `estado = publicado` y los mismos ids de localidad |
| 2 | Rechazar la publicación cuando el evento no existe | Cumple | `[OK] 404` con `evt-inexistente-999` y con el id numérico `999999`, mensaje `El evento indicado no existe.`; el evento ya publicado no se alteró |
| 3 | Rechazar la publicación de un evento ya publicado | Cumple | `[OK] 409`, mensaje `Solo se pueden publicar eventos en estado "borrador".`; en BD sigue `publicado` con 2 localidades |
| 4 | Rechazar la publicación de un evento cancelado | Cumple | `[OK] 409`, mensaje `Un evento en estado "cancelado" no puede publicarse.`; en BD sigue `cancelado` (evento sembrado directamente en PostgreSQL) |
| 5 | Las localidades no se modifican tras publicar | Cumple | `[OK]` `PUT .../localidades`, `PATCH .../eventos/:id` y `DELETE .../localidades/:id` responden `404` (esas rutas no existen); en BD las localidades siguen idénticas (Platea 100/30000, General 250/15000) |
| 6 | Rechazar la publicación cuando la hora de inicio ya llegó | Cumple | `[OK] 409` con reloj en `18:00` y evento de `18:00` (igualdad estricta), mensaje `La fecha y hora de inicio del evento (America/Bogota) deben ser estrictamente posteriores a la fecha y hora actual.`; en BD sigue `borrador` |
| 7 | `EAC-03`: reloj controlable adelantado, sin espera real | Cumple | `[OK]` reloj `17:00` → `18:05` (`+65 min`); `[OK] 409 inmediato en 65 ms (0 s de espera en tiempo real)`; en BD sigue `borrador` |

**Total de aserciones automatizadas: 19. Fallos: 0. OK: 19** (ejecución del 01/12/2026, código de salida 0).

## 4. Verificación arquitectónica

| Regla | Resultado | Evidencia |
|---|---|---|
| `RT-02`: `nucleo/` no importa `adaptadores/`, `configuracion/`, `fastify`, `pg`, `qrcode` ni `node:*` | Cumple | Búsqueda recursiva sobre `src/backend/nucleo/`: `nucleo_violaciones=0` |
| `RT-05`: sin `new Date()` ni `Date.now()` en `nucleo/` | Cumple | Misma búsqueda: 0 coincidencias; el instante entra por `PuertoReloj.ahora()` y se pasa a `Evento.publicar(ahora)` |
| `ADR-005`: bloqueo `FOR UPDATE` en orden canónico `evento → localidades` | Cumple | [`repositorio-eventos-postgres.ts` L67 (`eventos`) y L81 (`localidades`)](../../src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts#L53-L83); exige transacción activa (L54-L58) |
| `ADR-004`: SQL parametrizado, sin repositorio en memoria | Cumple | Consultas con `$1`, `$2`; los 19 chequeos corrieron contra PostgreSQL real |
| `ADR-001`: regla de negocio en el dominio | Cumple | `Evento.publicar` en [`evento.ts` L205](../../src/backend/nucleo/dominio/evento.ts#L205) valida estado y vigencia; el controlador solo traduce errores (404 / 409) |
| `ADR-006`: composición solo en `contenedor.ts` | Cumple | `GestionEventosUseCase` se instancia únicamente en `configuracion/contenedor.ts` |
| `ADR-003`: frontend sin importar el backend | Cumple | `frontend_imports_backend=0` |
| Backend compila en modo estricto | Cumple | `npm run typecheck` y `npm run build` sin errores |
| `tasks.md` sincronizado | Cumple | T-01 a T-07 marcados `[x]` |

## 5. Limitaciones y hallazgos (informados, no corregidos en esta fase)

1. **Verificación manual de `/organizador` (T-06), parcial.** El 01/12/2026, con backend (`npm run dev`) y frontend (`npm --prefix src/frontend run dev`) corriendo contra PostgreSQL real, se observó en el navegador (`http://localhost:5173/organizador`):
   - Un evento nuevo (`#9` «prueba1», registrado desde el formulario) pasó a estado `publicado` desde la pantalla, y la lista "Eventos en esta sesión" lo muestra como `publicado`.
   - Al intentar publicar el evento `#1`, que ya estaba `publicado`, la pantalla mostró el rechazo `Solo se pueden publicar eventos en estado "borrador".` (Escenario 3 verificado en la interfaz).
   - Las localidades de ambos eventos se muestran únicamente como texto de lectura (nombre, aforo, precio en COP), sin controles para editarlas, agregarlas o eliminarlas, junto con el aviso "sus localidades son definitivas y no admiten modificaciones" (parte visual del Escenario 5).
   - **Verificación completada en interfaz (09/12/2026, Gerente de calidad sobre `db:seed` en `http://localhost:5173/organizador`):**
     - Escenario 2 (evento inexistente `999999` en `#identificadorPublicar`): `POST .../999999/publicar` → `404` y mensaje en pantalla `El evento indicado no existe.`.
     - Escenario 4 (evento cancelado `#3` *Festival de Jazz* en `#identificadorPublicar`): `POST .../3/publicar` → `409` y mensaje en pantalla `Un evento en estado "cancelado" no puede publicarse.`.
     - `EAC-03` (`BarraRelojDemo`): fijado el reloj en `2026-12-18 19:05 (America/Bogota)` sin espera en tiempo real.
     - Escenario 6 (hora de inicio vencida, evento `#4` *Recital de Cuerdas* en `borrador` con inicio `2026-12-18 19:00`): `POST .../4/publicar` → `409` inmediato y mensaje en pantalla `La fecha y hora de inicio del evento (America/Bogota) deben ser estrictamente posteriores a la fecha y hora actual.`.
2. **Escenario 5 (parte de la interfaz):** confirmado visualmente (ver punto 1) y respaldado por código (`PaginaOrganizador.tsx` solo renderiza `<li>` de lectura) y por la ausencia de rutas de edición en el backend.
3. **`POST .../publicar` sin cuerpo y `Content-Type` por defecto.** `Invoke-WebRequest` envía los POST sin cuerpo como `application/x-www-form-urlencoded` y Fastify responde `415`, lo que produjo 11 falsos fallos en la primera ejecución. Se corrigió en el script (envía `{}` como JSON). El frontend usa `fetch` sin cuerpo y sin `Content-Type`: **se comprobó en el navegador que este caso funciona** (la publicación del evento `#9` respondió con éxito, sin error `415`). Un cliente externo con `Content-Type` incorrecto sí recibiría `415` con el mensaje genérico "Solicitud HTTP mal formada".
4. **Datos de prueba persistentes.** El script crea eventos reales en PostgreSQL en cada ejecución (incluido el evento `cancelado` sembrado) y no los elimina. Hay eventos de ejecuciones previas (la primera fallida incluida) en `boleteria_db`.
5. **Publicación de eventos con identificador no numérico:** `evt-inexistente-999` se resuelve como `404` en el caso de uso sin consultar la BD; es coherente con el `spec.md`, pero no hay un identificador textual real en el modelo (los ids son enteros).

## 6. Conclusión

Los 7 escenarios de `spec.md` se comportan como se especificaron en el backend, en PostgreSQL real y en la interfaz `/organizador` (completando el 09/12/2026 la verificación visual de los escenarios 2, 4, 6 y `EAC-03` con `BarraRelojDemo`), y las reglas arquitectónicas `RT-02`, `RT-05`, `ADR-001`, `ADR-004`, `ADR-005` y `ADR-006` se cumplen.
