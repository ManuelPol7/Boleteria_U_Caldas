# Revisión de la iteración 2 (`v1.0`)

**Fecha:** domingo 6 de diciembre de 2026 *(revisión interna de cierre técnico y auditoría de calidad previa al congelamiento de `v1.0` y a la sustentación presencial con el docente)*  
**Equipo:** CS·Code Solutions · **Asistentes:** Carlos Daniel Cardona Acosta, Manuel Alejandro Hurtado González, Camilo Niño Gálvez, Jacobo Arroyave Ortiz, Manuel Alejandro Portilla López  
**Modera y audita calidad:** Jacobo Arroyave Ortiz (Gerente de calidad y proceso) · **Registro de iteración:** Carlos Daniel Cardona Acosta / Jacobo Arroyave Ortiz

---

## 1. Objetivo de la iteración

Completar el ciclo SDD completo (`spec.md` → `plan.md` → `tasks.md` → código en `src/` → `validacion.md`) de los cuatro casos de uso restantes del catálogo (`CU-06`, `CU-07`, `CU-08` y `CU-09`), junto con los entregables transversales de cierre (`SOP-01`, `SOP-02`, `SOP-03`) y la acción de mejora de proceso (`MEJ-01`, issue `#157`), dejando el sistema verificable de principio a fin desde cero sobre PostgreSQL local nativo para etiquetar `v1.0`.

---

## 2. Resultado por ítem comprometido

| ID | Issue padre | PR(s) en `main` | Ítem | Esfuerzo planeado | Estado | Cumple criterios de aceptación / DoD |
|---|---|---|---|---:|---|---|
| **Planeación** | — | [`#158`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/158) | Acta de planeación de Iteración 2 y tablero en GitHub Projects | — | Terminado | Sí: 51 sub-issues (`T-xx`), 3 `SOP` y `MEJ-01` creados con balance `42.5 h / 45.0 h` |
| **Empalme `CU-05`** | — | [`#159`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/159), [`#160`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/160) | Corrección de arranque `.env` y estandarización `pasarela_a` / `pasarela_b` | — | Terminado | Sí: `PASARELAS_VALIDAS`, adaptadores y `.env.example` unificados |
| **CU-06** | `#99` | [`#161`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/161), [`#164`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/164) | Procesar confirmación asíncrona de pago (`T-01`..`T-14`) | 11.5 h | Terminado | Sí: 16/16 escenarios validados en [`validacion.md`](../../../specs/006-confirmar-pago-asincrono/validacion.md) con aprobación de calidad |
| **CU-07** | `#114` | [`#165`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/165), [`#169`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/169) | Consultar reserva y boletas (`T-01`..`T-14`) | 9.5 h | Terminado | Sí: 15/15 escenarios validados en [`validacion.md`](../../../specs/007-consultar-reserva-boletas/validacion.md) con aprobación de calidad |
| **CU-08** | `#129` | [`#163`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/163), [`#166`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/166) | Consultar eventos, cupo y reservas (`T-01`..`T-10`) | 7.5 h | Terminado | Sí tras corrección SDD en `spec.md` (Esc. 2 ajustado a `4+4+2` según `RN-02`) y revalidación en `main` ([`validacion.md`](../../../specs/008-consultar-eventos-admin/validacion.md)) |
| **CU-09** | `#140` | [`#167`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/167), [`#168`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/168) | Cancelar un evento (`T-01`..`T-13`) | 9.5 h | Terminado | Sí: 12/12 escenarios validados contra PostgreSQL en [`validacion.md`](../../../specs/009-cancelar-evento/validacion.md) (ver nota visual de `/organizador`) |
| **SOP-01** | `#154` | [`#170`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/170) | Script reproducible `npm run db:seed` (`RT-08`) | 2.0 h | Terminado | Sí: 8 eventos, 6 compradores y 10 reservas sembradas idempotente e íntegramente |
| **SOP-02** | `#155` | [`#171`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/171) | `README.md` paso a paso desde cero (`RT-08`) | 1.5 h | Terminado | Sí: requisitos, `.env`, `db:setup`, `db:seed`, ejecución y escenarios de demo |
| **SOP-03** | `#156` | [`#162`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/162) | Registro de transparencia [`docs/USO_IA.md`](../../USO_IA.md) | 1.0 h | Terminado | Sí: documenta agente, fases y correcciones humanas verificables |
| **MEJ-01** | `#157` | [`#172`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/172) | Revisión cruzada `CU-06`..`CU-09` y auditoría de calidad de cierre | *(compuerta)* | Terminado | Sí: dictámenes técnicos en GitHub, corrección SDD `CU-08`, aprobación `validacion.md` (`CU-04`..`CU-09`), trazabilidad en `drivers.md`/`arquitectura.md` y actas |

**Balance de entrega:** `42.5 h` de tareas planeadas completadas (`4/4` casos de uso y `3/3` entregables `SOP`), más la auditoría de calidad `MEJ-01` integrada en `main` ([`#172`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/172)).

---

## 3. Verificación técnica integral al cierre (06/12/2026)

Sobre la rama integrada desde `main` (`deb6d81`) y tras las correcciones SDD de esta auditoría, el Gerente de calidad verificó:

| Verificación | Driver / Regla | Comando o método ejecutado | Resultado observado |
|---|---|---|---|
| Compilación estricta Backend | `ADR-002`, `RT-08` | `npm run typecheck && npm run build` | Pasó (código `0`; sin `TS1005`) |
| Compilación estricta y empaquetado Frontend | `ADR-003`, `RT-06` | `npm --prefix src/frontend run typecheck && npm --prefix src/frontend run build` | Pasó (código `0`; `vite build` 40 módulos en 744 ms) |
| Esquema y semilla PostgreSQL real | `ADR-004`, `RT-04`, `RT-08` | `npm run db:setup && npm run db:seed` | Pasó (`8 eventos, 6 compradores, 10 reservas`) |
| Regla de dependencia en `nucleo/` | `RT-02`, `ADR-001` | `grep -rnE "adaptadores/\|configuracion/\|from ['\"](fastify\|pg\|qrcode\|node:)" src/backend/nucleo/` | `0` coincidencias |
| Tiempo exclusivamente por `PuertoReloj` | `RT-05`, `ADR-005` | `grep -rnE "new Date\(\|Date\.now\(" src/backend/nucleo/` | `0` coincidencias |
| Coherencia `CU-08` / `CU-03` tras ajuste `4+4+2` | `OB-02`, `RN-02`, `EAC-03` | `POST /api/demo/reloj` (`2026-12-01 10:15`), `GET /api/organizador/eventos` y `GET /api/cartelera`; luego `18:50` → `19:00` en `Muestra Escenica` | Platea Concierto (`id=2`): `aforo=100`, `boletasPagadas=10`, `reservasVigentes=1`, `boletasEnReservasVigentes=4`, `cupoDisponible=86`. `EAC-03`: de `1/4` a `0/0` en 0 s reales |

### Trazabilidad de drivers y documentos de arquitectura

- **Casos de uso (`CU-01`..`CU-09`):** los 9 casos de uso en [`docs/drivers.md`](../../drivers.md#1-cat%C3%A1logo-de-casos-de-uso) enlazan a su carpeta `specs/NNN-*/`, y los 9 poseen `spec.md`, `plan.md`, `tasks.md` y `validacion.md` con aprobación de calidad registrada.
- **Matriz de requisitos de calidad (`EAC-01`..`EAC-06`):** actualizada en [`docs/arquitectura.md`](../../arquitectura.md#8-requisitos-de-calidad) con enlaces directos a cada `validacion.md`.
- **Observaciones y deuda técnica menor aceptada para post-`v1.0`:**
  1. **Consolidación de método de reembolso en `PuertoPasarelaPago` (`CU-06` / `CU-09`):** [`puerto-pasarela-pago.ts`](../../../src/backend/nucleo/puertos/salida/puerto-pasarela-pago.ts#L30-L35) declara simultáneamente `solicitarReembolso` (introducido en `CU-06`) y `reembolsar` (introducido en `CU-09`) con el mismo DTO de entrada (`SolicitudReembolsoPasarela = SolicitudReembolso`). Queda documentado en [`retrospectiva.md`](retrospectiva.md) para unificar en un solo método sin duplicación.
  2. **Evidencia visual en navegador de controles secundarios:** tanto `CU-09` (`T-12`, botón «Cancelar evento» en `/organizador` verificado el 06/12/2026 en [`specs/009-cancelar-evento/validacion.md`](../../../specs/009-cancelar-evento/validacion.md#L36)) como los escenarios 2, 4, 6 y `EAC-03` de `CU-02` (verificados en navegador real el 09/12/2026 en [`specs/002-publicar-evento/validacion.md`](../../../specs/002-publicar-evento/validacion.md)) quedaron cerrados con evidencia en interfaz.

---

## 4. Próximos pasos hacia la sustentación (`v1.0`)

1. ~~**Revisión por pares y fusión del PR de `#157`.**~~ Completado: fusionado como PR [`#172`](https://github.com/ManuelPol7/Boleteria_U_Caldas/pull/172), revisado por Camilo Niño y Carlos Daniel Cardona Acosta, cerrando `#157` (ver `retrospectiva.md`, acción `A-01`).
2. ~~**Firmas restantes de conformidad en [`planeacion.md`](planeacion.md#8-firmas-de-conformidad).**~~ Completado el 09/12/2026: Daniel Cardona, Manuel Hurtado y Manuel Portilla confirmaron conformidad final durante la ceremonia de cierre del equipo por Discord.
3. **Etiqueta oficial `v1.0` en `main`:** pendiente. El equipo decidió no etiquetarla todavía la noche del 09/12/2026 (ver ensayo completo en navegador, acción `A-03` de `retrospectiva.md`); el Gerente de soporte la creará y subirá desde su propia máquina cuando el equipo lo confirme (recordar: `v1.0` debe existir al menos 1 día antes de la sustentación, según `enunciado_del_proyecto_final.md`).
4. **Sustentación presencial con el docente:** demostración de principio a fin (`db:setup` + `db:seed` + flujo comprador y organizador + cambio de pasarela/mensajería en `.env` con `0` cambios en `nucleo/` + adelantamiento de reloj controlable) y registro de retroalimentación del docente.

---

## 5. Auditoría adicional del líder de equipo previa a la sustentación (06/12/2026)

Tras el cierre técnico de la sección 3, Carlos Daniel Cardona Acosta (líder de equipo) realizó una revisión independiente, escenario por escenario, de `CU-06` a `CU-09` (incluyendo `spec.md`, `plan.md`, `tasks.md` y `validacion.md` contra el código real), con asistencia de un agente de IA (`SOP-03`). Resultado:

- `CU-06`, `CU-07` y `CU-08`: sin hallazgos nuevos. Se confirmó en código lo ya documentado en sus `validacion.md` (16/16, 15/15 y 11/11 escenarios `Cumple` respectivamente), incluyendo el enrutamiento de reembolsos por `pasarelaId` original y la prueba de concurrencia de `CU-06` (`EAC-02`, 10/10 rondas sin sobreventa).
- `CU-09`: se encontró que `obtenerReservasActivasPorEvento` no aplicaba el mismo criterio de vencimiento perezoso que ya usan `CU-04` (`vencerReservasExpiradasPorEvento`) y `CU-06` (`contarBoletasOcupadasEnLocalidad`, `evaluarConfirmacionAprobada`), por lo que una reserva `vigente` ya vencida sin tocar podía cancelarse y notificarse como si estuviera activa. Se corrigió el mismo día agregando una llamada a `vencerReservasExpiradasPorEvento` (puerto ya existente, sin cambios de firma) antes de leer las reservas activas del evento, se añadió el escenario 13 a `specs/009-cancelar-evento/spec.md` y la tarea `T-14` a `tasks.md`, y se documentó en [`validacion.md`](../../../specs/009-cancelar-evento/validacion.md) (fila 13) y en [`retrospectiva.md`](retrospectiva.md) (hallazgo 4, acción `A-04`).
- **Alcance de esta verificación:** `npm run typecheck`, `npm run build` (backend y frontend) y los greps de `RT-02`/`RT-05` se ejecutaron realmente sobre el código y terminaron en `0`. La corrección de `CU-09` se validó inicialmente por revisión de código y trazado manual de la lógica SQL/dominio, y el 06/12/2026 el propio líder de equipo la confirmó en vivo contra PostgreSQL 17.12 real (escenario 13: ver `validacion.md` fila 13 y `retrospectiva.md` acción `A-04`, ya completada): `POST /api/organizador/eventos/:eventoId/cancelar` dejó la reserva ya vencida sin tocar en `vencida` (nunca `cancelada`) y no generó notificación para ella, mientras que una reserva de control genuinamente activa sí fue cancelada y notificada correctamente. Sin pendientes de esta corrección para la sustentación del 09/12/2026.
