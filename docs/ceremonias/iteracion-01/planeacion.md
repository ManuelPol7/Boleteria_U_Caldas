# Acta de planeación — Iteración 1 (`v0.1`)

**Equipo:** CS·Code Solutions  
**Proyecto:** Sistema de boletería para los eventos culturales de la Universidad de Caldas  
**Iteración:** Iteración 1 (sábado 28 al lunes 30 de noviembre de 2026 — comprimida a 3 días; alcance real: cierre de Semana 0 y fases Especificar/Planear/Descomponer de los 5 casos de uso priorizados)  
**Plazo interno de cierre de tareas:** no aplica a esta iteración (no incluyó tareas de implementación); se fijará al planear la Iteración 2  
**Fecha de la sesión:** 28/11/2026 (actualizada con descomposición completa el 29/11/2026, y con esta corrección de alcance el 30/11/2026) · **Modalidad:** Presencial / Videollamada  
**Convoca y registra:** Daniel Cardona (Líder de equipo)  
**Conduce capacidad y selección:** Camilo Niño (Gerente de planeación)

---

## 1. Asistentes y roles TSPi

| Integrante | Rol TSPi | Responsabilidad clave en la iteración | Asistencia |
|---|---|---|---|
| Carlos Daniel Cardona Acosta | Líder de equipo | Convoca ceremonias, registra actas de planeación y revisión, coordina bloqueos | Sí |
| Manuel Alejandro Hurtado González | Gerente de desarrollo | Custodia `docs/`, revisa y aprueba cada `plan.md` frente a la arquitectura | Sí |
| Camilo Niño Gálvez | Gerente de planeación | Administra GitHub Projects, capacidad, sub-issues (`<= 4 h`) y seguimiento | Sí |
| Jacobo Arroyave Ortiz | Gerente de calidad y proceso | Vigila regla de dependencia (`RT-02`) en PRs y aprueba cada `validacion.md` | Sí |
| Manuel Alejandro Portilla López | Gerente de soporte | Administra ramas, protección de `main`, `.env` / `.env.example`, `db:setup` / `db:seed` y `README.md` | Sí |

---

## 2. Objetivo de la Iteración 1 (`v0.1`)

Cerrar la Semana 0 de preparación (visión, drivers, los 6 ADR y las vistas 4+1) y completar las fases de **Especificar, Planear y Descomponer** (SDD) de los cinco casos de uso priorizados del flujo principal: registro de eventos en borrador (`CU-01`), publicación en cartelera (`CU-02`), consulta pública con cupo vigente (`CU-03`), reserva de boletas con consulta al SIA y control de concurrencia (`CU-04`), y pago de reserva intercambiable por `.env` con emisión de boletas QR (`CU-05`) — dejando cada uno con su `spec.md`, `plan.md` y `tasks.md` completos.

**Nota de alcance (corregida el 30/11/2026):** el objetivo más amplio de *construir y validar de extremo a extremo* estos cinco casos de uso —descrito originalmente en este párrafo— corresponde en realidad a la **Iteración 2**. Las secciones 3 a 7 de este documento (capacidad, selección de ítems, desglose de los 57 sub-issues y balance de carga) ya quedan preparadas como el plan preliminar de esa iteración; falta confirmarlas formalmente en su propia planeación.

---

## 3. Capacidad del equipo en la Iteración 1

> **Esta sección y las secciones 4, 5, 6 y 7 son el plan preliminar de la Iteración 2** (ver nota de alcance en la sección 2): describen la implementación completa de los 5 casos de uso, que no se ejecutó dentro de los 3 días reales de la Iteración 1. Quedan calculadas por adelantado para agilizar la planeación formal de la Iteración 2.

Se descuenta el tiempo fijo destinado a gestión del rol TSPi, ceremonias semanales/diarias y revisiones cruzadas de Pull Requests (máximo 1 día hábil por PR):

| Integrante | Rol TSPi | Horas totales disponibles | Gestión TSPi, ceremonias y revisión de PRs | Capacidad neta para tareas SDD (`T-xx`) |
|---|---|---:|---:|---:|
| Camilo Niño | Gerente de planeación | 15.0 h | 2.0 h | **13.0 h** |
| Jacobo Arroyave | Gerente de calidad y proceso | 12.0 h | 2.0 h | **10.0 h** |
| Daniel Cardona | Líder de equipo | 10.0 h | 2.0 h | **8.0 h** |
| Manuel Hurtado | Gerente de desarrollo | 10.0 h | 2.0 h | **8.0 h** |
| Manuel Portilla | Gerente de soporte | 10.0 h | 1.5 h | **8.5 h** |
| **Total equipo** | | **57.0 h** | **9.5 h** | **47.5 h** |

---

## 4. Selección de ítems del Backlog

Todos los casos de uso (`CU-01` a `CU-09`) de [drivers.md](../../drivers.md#1-catálogo-de-casos-de-uso) están registrados como issues padre en GitHub Projects. La distribución por iteración acordada según la matriz de priorización y la capacidad neta (`47.5 h`) es:

### 4.1 Seleccionados para la Iteración 1 (`v0.1`)

| ID | Caso de uso | Prioridad en matriz | Carpeta SDD | Sub-issues | Horas estimadas |
|---|---|---|---|---:|---:|
| **CU-01** | Registrar evento en borrador *(incluye andamiaje base)* | Hacer ya | [specs/001-registrar-evento/](../../../specs/001-registrar-evento/) | 14 (`T-01`..`T-14`) | **18.0 h** |
| **CU-02** | Publicar evento | Hacer ya | [specs/002-publicar-evento/](../../../specs/002-publicar-evento/) | 7 (`T-01`..`T-07`) | **4.0 h** |
| **CU-03** | Consultar cartelera | Hacer ya | [specs/003-consultar-cartelera/](../../../specs/003-consultar-cartelera/) | 10 (`T-01`..`T-10`) | **6.0 h** |
| **CU-04** | Reservar boletas | Atender primero | [specs/004-reservar-boletas/](../../../specs/004-reservar-boletas/) | 13 (`T-01`..`T-13`) | **9.5 h** |
| **CU-05** | Pagar una reserva | Atender primero | [specs/005-pagar-reserva/](../../../specs/005-pagar-reserva/) | 13 (`T-01`..`T-13`) | **10.0 h** |
| **Total Iteración 1** | | | | **57 sub-issues** | **47.5 h** |

### 4.2 Diferidos en Backlog para la Iteración 2 (`v1.0`)

| ID | Caso de uso | Prioridad en matriz | Motivo para programar en Iteración 2 |
|---|---|---|---|
| **CU-06** | Procesar confirmación asíncrona de pago / pago tardío | Atender primero | Requiere primero los puertos y tablas de reservas, pagos y pasarelas construidos en `CU-04` y `CU-05`. |
| **CU-07** | Consultar reserva y boletas | Hacer ya | Complementa la consulta web post-compra sobre las entidades creadas en `CU-04` y `CU-05`. |
| **CU-09** | Cancelar un evento | Hacer ya | Reutiliza los puertos de reembolso y mensajería que quedan listos al cerrar `CU-05` y `CU-06`. |
| **CU-08** | Consultar eventos, cupo y reservas | Si sobra tiempo | Consulta administrativa detallada secundaria; se aborda tras asegurar los flujos transaccionales. |

---

## 5. Desglose completo de tareas estimadas (57 sub-issues `<= 4 horas`)

Cada tarea corresponde 1 a 1 con un sub-issue en GitHub Projects y termina en un commit individual (`T-XX ... (CU-NN)`). Ninguna tarea individual supera las **2.5 horas** (cumpliendo con holgura el tope máximo de **4.0 horas**).

### 5.1 `CU-01` — Registrar evento en borrador ([tasks.md](../../../specs/001-registrar-evento/tasks.md))

| Sub-issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---:|
| `T-01` | Configuración inicial del backend Node.js y TypeScript estricto (`.env.example`) | Soporte / Base | Manuel Portilla | 1.0 h |
| `T-02` | `ErrorDominio` y entidad `Localidad` con invariantes de aforo y precio en COP | Dominio | Jacobo Arroyave | 1.0 h |
| `T-03` | Entidad `Evento` y reglas de creación en estado `borrador` (`America/Bogota`) | Dominio | Jacobo Arroyave | 1.5 h |
| `T-04` | Puertos secundarios `PuertoReloj`, `GestorTransacciones` y `RepositorioEventos` | Puertos salida | Camilo Niño | 1.0 h |
| `T-05` | Puerto primario `PuertoGestionEventos` y DTOs de entrada/salida | Puertos entrada | Camilo Niño | 1.0 h |
| `T-06` | Caso de uso `GestionEventosUseCase` para registrar evento en borrador | Caso de uso | Manuel Hurtado | 1.5 h |
| `T-07` | `AdaptadorRelojSistema`, `AdaptadorRelojControlable` e interfaz `ControlRelojDemo` | Adaptador salida | Manuel Portilla | 1.0 h |
| `T-08` | `esquema.sql` (`eventos`/`localidades`), `setup-db.ts` y `GestorTransaccionesPostgres` | Adaptador PostgreSQL | Manuel Portilla | 1.5 h |
| `T-09` | Mapeador explícito y `RepositorioEventosPostgres` con SQL parametrizado | Adaptador PostgreSQL | Manuel Portilla | 1.0 h |
| `T-10` | Controladores HTTP Fastify de organizador y reloj de demostración | Adaptador HTTP | Manuel Hurtado | 1.5 h |
| `T-11` | Raíz de composición `ContenedorComposicion` (`.env`) y `servidor.ts` | Composición | Camilo Niño | 1.0 h |
| `T-12` | Base SPA React + Vite, cliente API, `BarraRelojDemo` y `PaginaCartelera` base | Frontend SPA | Daniel Cardona | 2.5 h |
| `T-13` | Pantalla `/organizador` con formulario de evento y localidades dinámicas en un paso | Frontend SPA | Daniel Cardona | 1.5 h |
| `T-14` | Validación extremo a extremo escenario por escenario (`validacion.md` spec 001) | Validación SDD | Jacobo Arroyave | 1.0 h |
| **Subtotal `CU-01`** | | | | **18.0 h** |

### 5.2 `CU-02` — Publicar evento ([tasks.md](../../../specs/002-publicar-evento/tasks.md))

| Sub-issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---:|
| `T-01` | Regla de publicación en entidad `Evento`, inmutabilidad de `Localidad` y error no encontrado | Dominio | Jacobo Arroyave | 0.5 h |
| `T-02` | Ampliación de puertos `PuertoGestionEventos` y `RepositorioEventos` para publicar | Puertos | Camilo Niño | 0.5 h |
| `T-03` | Caso de uso `GestionEventosUseCase` para publicar evento | Caso de uso | Manuel Hurtado | 0.5 h |
| `T-04` | Búsqueda con bloqueo y actualización de estado en `RepositorioEventosPostgres` | Adaptador PostgreSQL | Manuel Portilla | 0.5 h |
| `T-05` | Endpoint HTTP de publicación en `ControladorHTTPOrganizador` y `ContenedorComposicion` | Adaptador HTTP | Manuel Hurtado | 0.5 h |
| `T-06` | Acción de publicación y visualización de localidades en solo lectura en `/organizador` | Frontend SPA | Daniel Cardona | 1.0 h |
| `T-07` | Validación funcional y arquitectónica extremo a extremo de la spec 002 (`validacion.md`) | Validación SDD | Camilo Niño | 0.5 h |
| **Subtotal `CU-02`** | | | | **4.0 h** |

### 5.3 `CU-03` — Consultar cartelera ([tasks.md](../../../specs/003-consultar-cartelera/tasks.md))

| Sub-issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---:|
| `T-01` | Cálculo de cupo disponible en `Localidad` y reglas de cierre de venta y orden en `Evento` | Dominio | Jacobo Arroyave | 0.5 h |
| `T-02` | Puertos secundarios `RepositorioEventos` (publicados) y `RepositorioReservas` (ocupación) | Puertos salida | Camilo Niño | 0.5 h |
| `T-03` | Puerto primario `PuertoConsultaBoleteria` y DTO explícitos de cartelera | Puertos entrada | Camilo Niño | 0.5 h |
| `T-04` | Caso de uso `ConsultarBoleteriaUseCase` para consultar cartelera pública | Caso de uso | Manuel Hurtado | 0.5 h |
| `T-05` | Consulta de eventos publicados y orden de localidades en `RepositorioEventosPostgres` | Adaptador PostgreSQL | Manuel Portilla | 0.5 h |
| `T-06` | Tablas idempotentes `compradores`/`reservas` en `esquema.sql` y `RepositorioReservasPostgres` | Adaptador PostgreSQL | Manuel Portilla | 1.0 h |
| `T-07` | `ControladorHTTPComprador` con endpoint público `GET /api/cartelera` | Adaptador HTTP | Manuel Hurtado | 0.5 h |
| `T-08` | Ensamblaje de `ConsultarBoleteriaUseCase` y `ControladorHTTPComprador` en `ContenedorComposicion` | Composición | Camilo Niño | 0.5 h |
| `T-09` | Vista pública `PaginaCartelera` en `/`, cliente API y sincronización con `BarraRelojDemo` | Frontend SPA | Daniel Cardona | 1.0 h |
| `T-10` | Validación funcional y arquitectónica extremo a extremo de la spec 003 (`validacion.md`) | Validación SDD | Jacobo Arroyave | 0.5 h |
| **Subtotal `CU-03`** | | | | **6.0 h** |

### 5.4 `CU-04` — Reservar boletas ([tasks.md](../../../specs/004-reservar-boletas/tasks.md))

| Sub-issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---:|
| `T-01` | Entidad `Comprador`, `TipoPublico` y validación de contacto y consentimiento Ley 1581 | Dominio | Jacobo Arroyave | 0.5 h |
| `T-02` | Entidad `Reserva` e invariantes de cantidad (`1..4`), vigencia 10 min y tarifas COP | Dominio | Jacobo Arroyave | 1.0 h |
| `T-03` | Ampliación de invariantes en `Evento` para tope de 4 boletas y 1 descuento por evento | Dominio | Jacobo Arroyave | 0.5 h |
| `T-04` | Puerto primario `PuertoReservarBoletas` y DTO explícitos de entrada y salida | Puertos entrada | Camilo Niño | 0.5 h |
| `T-05` | Puerto secundario `PuertoSIA` y ampliación de `RepositorioEventos` y `RepositorioReservas` | Puertos salida | Camilo Niño | 0.5 h |
| `T-06` | Caso de uso `ReservarBoletasUseCase` con consulta SIA, expiración y transacción | Caso de uso | Manuel Hurtado | 1.0 h |
| `T-07` | `AdaptadorSIASimulado` con datos semilla de estudiantes, egresados y doble vínculo | Adaptador salida | Manuel Portilla | 0.5 h |
| `T-08` | Restricciones e índices en `esquema.sql` y mapeadores de `Comprador` y `Reserva` | Adaptador PostgreSQL | Camilo Niño | 1.0 h |
| `T-09` | Bloqueo canónico `SELECT ... FOR UPDATE` y persistencia en `RepositorioReservasPostgres` | Adaptador PostgreSQL | Camilo Niño | 1.0 h |
| `T-10` | Endpoint `POST /api/reservas` en `ControladorHTTPComprador` y traducción de errores HTTP | Adaptador HTTP | Manuel Hurtado | 0.5 h |
| `T-11` | Ensamblaje de `AdaptadorSIASimulado` y `ReservarBoletasUseCase` en `ContenedorComposicion` | Composición | Camilo Niño | 0.5 h |
| `T-12` | Flujo y formulario de reserva en React conectado desde `PaginaCartelera` con Ley 1581 | Frontend SPA | Daniel Cardona | 1.0 h |
| `T-13` | Validación funcional y arquitectónica extremo a extremo de la spec 004 (`validacion.md`) | Validación SDD | Jacobo Arroyave | 1.0 h |
| **Subtotal `CU-04`** | | | | **9.5 h** |

### 5.5 `CU-05` — Pagar una reserva ([tasks.md](../../../specs/005-pagar-reserva/tasks.md))

| Sub-issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación |
|---|---|---|---|---:|
| `T-01` | Entidades `Pago` y `Boleta` y ampliación de invariantes de pago en `Reserva` | Dominio | Jacobo Arroyave | 1.0 h |
| `T-02` | Puerto primario `PuertoPagarReserva` y DTO explícitos de resumen económico y cobro | Puertos entrada | Camilo Niño | 0.5 h |
| `T-03` | Puertos secundarios `PuertoPasarelaPago`, `PuertoMensajeria` y `PuertoGeneradorCodigo`/`QR` | Puertos salida | Camilo Niño | 0.5 h |
| `T-04` | Puerto `RepositorioPagosYBoletas` y ampliación de `RepositorioReservas` para bloqueo de pago | Puertos salida | Camilo Niño | 0.5 h |
| `T-05` | Caso de uso `PagarReservaUseCase` con bloqueo corto, cobro, emisión QR y mensajería | Caso de uso | Manuel Hurtado | 1.0 h |
| `T-06` | Tablas `pagos` y `boletas` en `esquema.sql` con índice de pendiente único y mapeadores | Adaptador PostgreSQL | Camilo Niño | 1.0 h |
| `T-07` | `RepositorioPagosYBoletasPostgres` y bloqueo `SELECT ... FOR UPDATE` en `RepositorioReservasPostgres` | Adaptador PostgreSQL | Camilo Niño | 1.5 h |
| `T-08` | Adaptadores simulados intercambiables `AdaptadorPasarelaA` y `AdaptadorPasarelaB` | Adaptador salida | Manuel Portilla | 0.5 h |
| `T-09` | Adaptadores simulados intercambiables `AdaptadorMensajeriaConsola` y `AdaptadorMensajeriaArchivo` | Adaptador salida | Manuel Portilla | 0.5 h |
| `T-10` | `AdaptadorGeneradorBoletaQR` con códigos de 128 bits (`node:crypto`) y QR determinista | Adaptador salida | Manuel Portilla | 0.5 h |
| `T-11` | Endpoints de resumen y `POST /api/reservas/:codigo/pagos` y cableado `.env` en `ContenedorComposicion` | Adaptador HTTP / Comp. | Manuel Hurtado | 0.5 h |
| `T-12` | Vista `PagarReserva` en React con resumen previo en COP, boletas QR y reintentos/pendiente | Frontend SPA | Daniel Cardona | 1.0 h |
| `T-13` | Validación funcional y arquitectónica extremo a extremo de la spec 005 (`validacion.md`) | Validación SDD | Jacobo Arroyave | 1.0 h |
| **Subtotal `CU-05`** | | | | **10.0 h** |

---

## 6. Balance final de carga por integrante

| Integrante | Capacidad neta (`T-xx`) | `CU-01` | `CU-02` | `CU-03` | `CU-04` | `CU-05` | Total asignado | Saldo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Camilo Niño | 13.0 h | 3.0 h | 1.0 h | 1.5 h | 3.5 h | 4.0 h | **13.0 h** | 0.0 h |
| Jacobo Arroyave | 10.0 h | 3.5 h | 0.5 h | 1.0 h | 3.0 h | 2.0 h | **10.0 h** | 0.0 h |
| Daniel Cardona | 8.0 h | 4.0 h | 1.0 h | 1.0 h | 1.0 h | 1.0 h | **8.0 h** | 0.0 h |
| Manuel Hurtado | 8.0 h | 3.0 h | 1.0 h | 1.0 h | 1.5 h | 1.5 h | **8.0 h** | 0.0 h |
| Manuel Portilla | 8.5 h | 4.5 h | 0.5 h | 1.5 h | 0.5 h | 1.5 h | **8.5 h** | 0.0 h |
| **Total equipo** | **47.5 h** | **18.0 h** | **4.0 h** | **6.0 h** | **9.5 h** | **10.0 h** | **47.5 h** | **0.0 h** |

---

## 7. Riesgos de la iteración y acuerdos de proceso

1. **Bloqueo por andamiaje inicial (`CU-01`):** `T-01` a `T-11` de `CU-01` habilitan el resto de casos de uso; se prioriza su ejecución y merge durante las primeras 24–36 horas de la iteración.
2. **Orden sugerido de integración en `main`:** `CU-01` → `CU-02` → `CU-03` → `CU-04` → `CU-05`, pudiendo adelantar en paralelo las tareas de dominio y puertos (`T-01`..`T-04`) de cada caso de uso en ramas cortas `feat/cuNN-tXX-...`.
3. **Regla de dependencia y calidad en PR (`RT-02`, `RN-03`):** todo PR debe referenciar su sub-issue con `Closes #<id>`, ser aprobado por un integrante distinto del autor en máximo 1 día hábil y fusionarse con **Create a merge commit** o **Rebase and merge** (prohibido *Squash and merge*, según [convenciones-git-sdd-calidad.md](../../equipo/convenciones-git-sdd-calidad.md#23-regla-crítica-de-merge-en-github-no-usar-squash-and-merge)).
4. **Criterio de terminado (`Definition of Done` para etiqueta `v0.1`):** cada caso de uso incluido cuenta con sus 4 artefactos en `specs/NNN-nombre/` (`spec.md`, `plan.md` aprobado por Gerente de desarrollo, `tasks.md` con `[x]` y `validacion.md` revisado por Gerente de calidad), script `db:seed` operativo (`RT-08`), persistencia real en PostgreSQL y pantallas operativas en React.

## 8. Firmas de conformidad

*(conformidad registrada el 28-29/11/2026 sobre el plan original; el 30/11/2026 se corrigió el alcance de la Iteración 1 y se reclasificaron las secciones 3 a 7 como plan preliminar de la Iteración 2, según se explica en la sección 2 — ver [revision.md](revision.md) y [retrospectiva.md](retrospectiva.md) de esta misma fecha)*

| Integrante | Rol TSPi | Conforme |
|---|---|---|
| Daniel Cardona | Líder de equipo | Sí |
| Manuel Hurtado | Gerente de desarrollo | Sí |
| Camilo Niño | Gerente de planeación | Sí |
| Jacobo Arroyave | Gerente de calidad y proceso | Sí |
| Manuel Portilla | Gerente de soporte | Sí |
