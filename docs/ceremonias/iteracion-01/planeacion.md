# Acta de planeación — Iteración 1 (`v0.1`)

**Equipo:** CS·Code Solutions  
**Proyecto:** Sistema de boletería para los eventos culturales de la Universidad de Caldas  
**Iteración:** Iteración 1 (sábado 28 de noviembre al viernes 4 de diciembre de 2026)  
**Plazo interno de cierre de tareas:** miércoles 2 de diciembre de 2026 (2 días antes de la revisión, según [normas.md](../../equipo/normas.md#6-entregas-internas))  
**Fecha de la sesión:** 28/11/2026 (ajustada a bloques verticales continuos el 30/11/2026) · **Modalidad:** Presencial / Videollamada  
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

Construir y validar de extremo a extremo (`PostgreSQL local + API Fastify Hexagonal + SPA React/Vite`) el andamiaje fundacional del sistema y los primeros cinco casos de uso del flujo principal: registro de eventos en borrador (`CU-01`), publicación en cartelera (`CU-02`), consulta pública con cupo vigente (`CU-03`), reserva temporal con consulta al SIA y control de concurrencia `SELECT ... FOR UPDATE` (`CU-04`), y pago de reserva intercambiable por `.env` entre dos pasarelas simuladas y dos canales de mensajería con emisión de boletas QR (`CU-05`), demostrando además el vencimiento y cierre de venta sin espera mediante el reloj controlable (`RT-05`, `EAC-03`).

---

## 3. Capacidad del equipo en la Iteración 1

Se descuenta el tiempo fijo destinado a gestión del rol TSPi, ceremonias semanales/diarias y revisiones cruzadas de Pull Requests (máximo 1 día hábil por PR):

| Integrante | Rol TSPi | Horas totales disponibles | Gestión TSPi, ceremonias y revisión de PRs | Capacidad neta para tareas SDD (`T-xx`) |
|---|---|---:|---:|---:|
| Camilo Niño | Gerente de planeación | 15.0 h | 2.0 h | **13.0 h** |
| Jacobo Arroyave | Gerente de calidad y proceso | 12.0 h | 2.0 h | **10.0 h** |
| Manuel Portilla | Gerente de soporte | 10.0 h | 1.5 h | **8.5 h** |
| Daniel Cardona | Líder de equipo | 10.0 h | 2.0 h | **8.0 h** |
| Manuel Hurtado | Gerente de desarrollo | 10.0 h | 2.0 h | **8.0 h** |
| **Total equipo** | | **57.0 h** | **9.5 h** | **47.5 h** |

---

## 4. Selección de ítems del Backlog y estrategia en bloques continuos

Para eliminar esperas de relevo entre tareas de un mismo flujo, evitar conflictos de merge sobre los mismos archivos y garantizar que los 5 integrantes dominen cortes verticales completos para la sustentación individual, las tareas se asignan en **5 bloques continuos** (manteniendo siempre revisión de PR y de `validacion.md` por un integrante distinto al autor):

1. **Bloque 1 — Camilo Niño (`13.0 h`):** Backend fundacional completo de `CU-01` (`T-01` a `T-11`).
2. **Bloque 2 — Daniel Cardona (`8.0 h`):** Frontend + Validación de `CU-01` (`T-12` a `T-14`) y `CU-02` completo (`T-01` a `T-07`).
3. **Bloque 3 — Manuel Hurtado (`8.0 h`):** `CU-03` Consultar cartelera completo (`T-01` a `T-10`).
4. **Bloque 4 — Jacobo Arroyave (`10.0 h`):** `CU-04` Reservar boletas completo (`T-01` a `T-13`).
5. **Bloque 5 — Manuel Portilla (`8.5 h`):** `CU-05` Pagar una reserva completo (`T-01` a `T-13`).

### 4.1 Seleccionados para la Iteración 1 (`v0.1`)

| ID | Issue Padre | Caso de uso | Prioridad en matriz | Carpeta SDD | Sub-issues | Horas estimadas | Tiempo real |
|---|---|---|---|---|---:|---:|---:|
| **CU-01** | `#13` | Registrar evento en borrador *(incluye andamiaje base)* | Hacer ya | [specs/001-registrar-evento/](../../../specs/001-registrar-evento/) | 14 (`T-01`..`T-14`) | **17.0 h** | **15.6 h** |
| **CU-02** | `#33` | Publicar evento | Hacer ya | [specs/002-publicar-evento/](../../../specs/002-publicar-evento/) | 7 (`T-01`..`T-07`) | **4.0 h** | **4.5 h** |
| **CU-03** | `#41` | Consultar cartelera | Hacer ya | [specs/003-consultar-cartelera/](../../../specs/003-consultar-cartelera/) | 10 (`T-01`..`T-10`) | **8.0 h** | **5.8 h** |
| **CU-04** | `#52` | Reservar boletas | Atender primero | [specs/004-reservar-boletas/](../../../specs/004-reservar-boletas/) | 13 (`T-01`..`T-13`) | **10.0 h** | **9.7 h** |
| **CU-05** | `#66` | Pagar una reserva | Atender primero | [specs/005-pagar-reserva/](../../../specs/005-pagar-reserva/) | 13 (`T-01`..`T-13`) | **8.5 h** | **8.3 h** |
| **Total** | | | | | **57 sub-issues** | **47.5 h** | **43.9 h** |

### 4.2 Diferidos en Backlog para la Iteración 2 (`v1.0`)

| ID | Caso de uso | Prioridad en matriz | Motivo para programar en Iteración 2 |
|---|---|---|---|
| **CU-06** | Procesar confirmación asíncrona de pago / pago tardío | Atender primero | Requiere primero los puertos y tablas de reservas, pagos y pasarelas construidos en `CU-04` y `CU-05`. |
| **CU-07** | Consultar reserva y boletas | Hacer ya | Complementa la consulta web post-compra sobre las entidades creadas en `CU-04` y `CU-05`. |
| **CU-09** | Cancelar un evento | Hacer ya | Reutiliza los puertos de reembolso y mensajería que quedan listos al cerrar `CU-05` y `CU-06`. |
| **CU-08** | Consultar eventos, cupo y reservas | Si sobra tiempo | Consulta administrativa detallada secundaria; se aborda tras asegurar los flujos transaccionales. |

---

## 5. Desglose completo de tareas estimadas (57 sub-issues `<= 4 horas`)

Cada tarea corresponde 1 a 1 con un sub-issue en GitHub Projects y termina en un commit individual (`T-XX ... (CU-NN)`). Ninguna tarea individual supera las **2.0 horas** (muy por debajo del tope máximo de **4.0 horas**).

### 5.1 `CU-01` — Registrar evento en borrador ([tasks.md](../../../specs/001-registrar-evento/tasks.md) · Padre `#13`)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación | Tiempo real |
|---|---|---|---|---|---:|---:|
| `T-01` | `#14` | Configuración inicial del backend Node.js y TypeScript estricto (`.env.example`) | Soporte / Base | Camilo Niño | 1.0 h | 1.1 h |
| `T-02` | `#15` | `ErrorDominio` y entidad `Localidad` con invariantes de aforo y precio en COP | Dominio | Camilo Niño | 1.0 h | 1.0 h |
| `T-03` | `#16` | Entidad `Evento` y reglas de creación en estado `borrador` (`America/Bogota`) | Dominio | Camilo Niño | 1.5 h | 1.0 h |
| `T-04` | `#17` | Puertos secundarios `PuertoReloj`, `GestorTransacciones` y `RepositorioEventos` | Puertos salida | Camilo Niño | 1.0 h | 0.9 h |
| `T-05` | `#21` | Puerto primario `PuertoGestionEventos` y DTOs de entrada/salida | Puertos entrada | Camilo Niño | 1.0 h | 0.8 h |
| `T-06` | `#18` | Caso de uso `GestionEventosUseCase` para registrar evento en borrador | Caso de uso | Camilo Niño | 1.5 h | 1.2 h |
| `T-07` | `#19` | `AdaptadorRelojSistema`, `AdaptadorRelojControlable` e interfaz `ControlRelojDemo` | Adaptador salida | Camilo Niño | 1.0 h | 1.0 h |
| `T-08` | `#20` | `esquema.sql` (`eventos`/`localidades`), `setup-db.ts` y `GestorTransaccionesPostgres` | Adaptador PostgreSQL | Camilo Niño | 1.5 h | 1.0 h |
| `T-09` | `#22` | Mapeador explícito y `RepositorioEventosPostgres` con SQL parametrizado | Adaptador PostgreSQL | Camilo Niño | 1.0 h | 0.8 h |
| `T-10` | `#23` | Controladores HTTP Fastify de organizador y reloj de demostración | Adaptador HTTP | Camilo Niño | 1.5 h | 1.4 h |
| `T-11` | `#24` | Raíz de composición `ContenedorComposicion` (`.env`) y `servidor.ts` | Composición | Camilo Niño | 1.0 h | 0.9 h |
| `T-12` | `#25` | Base SPA React + Vite, cliente API, `BarraRelojDemo` y `PaginaCartelera` base | Frontend SPA | Daniel Cardona | 2.0 h | 2.0 h |
| `T-13` | `#26` | Pantalla `/organizador` con formulario de evento y localidades dinámicas en un paso | Frontend SPA | Daniel Cardona | 1.0 h | 1.0 h |
| `T-14` | `#27` | Validación extremo a extremo escenario por escenario (`validacion.md` spec 001) | Validación SDD | Daniel Cardona | 1.0 h | 1.5 h |
| **Subtotal `CU-01`** | | *(Bloque 1: Camilo `13.0 h` · Bloque 2A: Daniel `4.0 h`)* | | | **17.0 h** | **15.6 h** |

### 5.2 `CU-02` — Publicar evento ([tasks.md](../../../specs/002-publicar-evento/tasks.md) · Padre `#33`)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación | Tiempo real |
|---|---|---|---|---|---:|---:|
| `T-01` | `#34` | Regla de publicación en entidad `Evento`, inmutabilidad de `Localidad` y error no encontrado | Dominio | Daniel Cardona | 0.5 h | 0.6 h |
| `T-02` | `#35` | Ampliación de puertos `PuertoGestionEventos` y `RepositorioEventos` para publicar | Puertos | Daniel Cardona | 0.5 h | 0.5 h |
| `T-03` | `#36` | Caso de uso `GestionEventosUseCase` para publicar evento | Caso de uso | Daniel Cardona | 0.5 h | 0.5 h |
| `T-04` | `#37` | Búsqueda con bloqueo y actualización de estado en `RepositorioEventosPostgres` | Adaptador PostgreSQL | Daniel Cardona | 0.5 h | 0.6 h |
| `T-05` | `#38` | Endpoint HTTP de publicación en `ControladorHTTPOrganizador` y `ContenedorComposicion` | Adaptador HTTP | Daniel Cardona | 0.5 h | 0.7 h |
| `T-06` | `#39` | Acción de publicación y visualización de localidades en solo lectura en `/organizador` | Frontend SPA | Daniel Cardona | 1.0 h | 1.1 h |
| `T-07` | `#40` | Validación funcional y arquitectónica extremo a extremo de la spec 002 (`validacion.md`) | Validación SDD | Daniel Cardona | 0.5 h | 0.5 h |
| **Subtotal `CU-02`** | | *(Bloque 2B completo: Daniel `4.0 h`)* | | | **4.0 h** | **4.5 h** |

### 5.3 `CU-03` — Consultar cartelera ([tasks.md](../../../specs/003-consultar-cartelera/tasks.md) · Padre `#41`)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación | Tiempo real |
|---|---|---|---|---|---:|---:|
| `T-01` | `#42` | Cálculo de cupo disponible en `Localidad` y reglas de cierre de venta y orden en `Evento` | Dominio | Manuel Hurtado | 1.0 h | 0.7 h |
| `T-02` | `#43` | Puertos secundarios `RepositorioEventos` (publicados) y `RepositorioReservas` (ocupación) | Puertos salida | Manuel Hurtado | 0.5 h | 0.3 h |
| `T-03` | `#44` | Puerto primario `PuertoConsultaBoleteria` y DTO explícitos de cartelera | Puertos entrada | Manuel Hurtado | 0.5 h | 0.2 h |
| `T-04` | `#45` | Caso de uso `ConsultarBoleteriaUseCase` para consultar cartelera pública | Caso de uso | Manuel Hurtado | 1.0 h | 0.4 h |
| `T-05` | `#46` | Consulta de eventos publicados y orden de localidades en `RepositorioEventosPostgres` | Adaptador PostgreSQL | Manuel Hurtado | 0.5 h | 0.2 h |
| `T-06` | `#47` | Tablas idempotentes `compradores`/`reservas` en `esquema.sql` y `RepositorioReservasPostgres` | Adaptador PostgreSQL | Manuel Hurtado | 1.5 h | 0.6 h |
| `T-07` | `#48` | `ControladorHTTPComprador` con endpoint público `GET /api/cartelera` | Adaptador HTTP | Manuel Hurtado | 0.5 h | 0.4 h |
| `T-08` | `#49` | Ensamblaje de `ConsultarBoleteriaUseCase` y `ControladorHTTPComprador` en `ContenedorComposicion` | Composición | Manuel Hurtado | 0.5 h | 0.5 h |
| `T-09` | `#50` | Vista pública `PaginaCartelera` en `/`, cliente API y sincronización con `BarraRelojDemo` | Frontend SPA | Manuel Hurtado | 1.0 h | 1.0 h |
| `T-10` | `#51` | Validación funcional y arquitectónica extremo a extremo de la spec 003 (`validacion.md`) | Validación SDD | Manuel Hurtado | 1.0 h | 1.5 h |
| **Subtotal `CU-03`** | | *(Bloque 3 completo: Manuel Hurtado `8.0 h`)* | | | **8.0 h** | **5.8 h** |

### 5.4 `CU-04` — Reservar boletas ([tasks.md](../../../specs/004-reservar-boletas/tasks.md) · Padre `#52`)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación | Tiempo real |
|---|---|---|---|---|---:|---:|
| `T-01` | `#53` | Entidad `Comprador`, `TipoPublico` y validación de contacto y consentimiento Ley 1581 | Dominio | Jacobo Arroyave | 0.5 h | 0.6 h |
| `T-02` | `#54` | Entidad `Reserva` e invariantes de cantidad (`1..4`), vigencia 10 min y tarifas COP | Dominio | Jacobo Arroyave | 1.0 h | 1.0 h |
| `T-03` | `#55` | Ampliación de invariantes en `Evento` para tope de 4 boletas y 1 descuento por evento | Dominio | Jacobo Arroyave | 0.5 h | 0.4 h |
| `T-04` | `#56` | Puerto primario `PuertoReservarBoletas` y DTO explícitos de entrada y salida | Puertos entrada | Jacobo Arroyave | 0.5 h | 0.3 h |
| `T-05` | `#57` | Puerto secundario `PuertoSIA` y ampliación de `RepositorioEventos` y `RepositorioReservas` | Puertos salida | Jacobo Arroyave | 0.5 h | 0.5 h |
| `T-06` | `#58` | Caso de uso `ReservarBoletasUseCase` con consulta SIA, expiración y transacción | Caso de uso | Jacobo Arroyave | 1.5 h | 1.2 h |
| `T-07` | `#59` | `AdaptadorSIASimulado` con datos semilla de estudiantes, egresados y doble vínculo | Adaptador salida | Jacobo Arroyave | 0.5 h | 0.6 h |
| `T-08` | `#60` | Restricciones e índices en `esquema.sql` y mapeadores de `Comprador` y `Reserva` | Adaptador PostgreSQL | Jacobo Arroyave | 1.0 h | 1.0 h |
| `T-09` | `#61` | Bloqueo canónico `SELECT ... FOR UPDATE` y persistencia en `RepositorioReservasPostgres` | Adaptador PostgreSQL | Jacobo Arroyave | 1.0 h | 1.0 h |
| `T-10` | `#62` | Endpoint `POST /api/reservas` en `ControladorHTTPComprador` y traducción de errores HTTP | Adaptador HTTP | Jacobo Arroyave | 0.5 h | 0.5 h |
| `T-11` | `#63` | Ensamblaje de `AdaptadorSIASimulado` y `ReservarBoletasUseCase` en `ContenedorComposicion` | Composición | Jacobo Arroyave | 0.5 h | 0.6 h |
| `T-12` | `#64` | Flujo y formulario de reserva en React conectado desde `PaginaCartelera` con Ley 1581 | Frontend SPA | Jacobo Arroyave | 1.0 h | 1.0 h |
| `T-13` | `#65` | Validación funcional y arquitectónica extremo a extremo de la spec 004 (`validacion.md`) | Validación SDD | Jacobo Arroyave | 1.0 h | 1.0 h |
| **Subtotal `CU-04`** | | *(Bloque 4 completo: Jacobo Arroyave `10.0 h`)* | | | **10.0 h** | **9.7 h** |

### 5.5 `CU-05` — Pagar una reserva ([tasks.md](../../../specs/005-pagar-reserva/tasks.md) · Padre `#66`)

| Sub-issue | Issue | Descripción corta de la tarea | Capa / Frente | Responsable | Estimación | Tiempo real |
|---|---|---|---|---|---:|---:|
| `T-01` | `#67` | Entidades `Pago` y `Boleta` y ampliación de invariantes de pago en `Reserva` | Dominio | Manuel Portilla | 1.0 h | 1.0 h |
| `T-02` | `#68` | Puerto primario `PuertoPagarReserva` y DTO explícitos de resumen económico y cobro | Puertos entrada | Manuel Portilla | 0.5 h | 0.6 h |
| `T-03` | `#69` | Puertos secundarios `PuertoPasarelaPago`, `PuertoMensajeria` y `PuertoGeneradorCodigo`/`QR` | Puertos salida | Manuel Portilla | 0.5 h | 0.5 h |
| `T-04` | `#70` | Puerto `RepositorioPagosYBoletas` y ampliación de `RepositorioReservas` para bloqueo de pago | Puertos salida | Manuel Portilla | 0.5 h | 0.5 h |
| `T-05` | `#71` | Caso de uso `PagarReservaUseCase` con bloqueo corto, cobro, emisión QR y mensajería | Caso de uso | Manuel Portilla | 1.0 h | 1.0 h |
| `T-06` | `#72` | Tablas `pagos` y `boletas` en `esquema.sql` con índice de pendiente único y mapeadores | Adaptador PostgreSQL | Manuel Portilla | 0.5 h | 0.4 h |
| `T-07` | `#73` | `RepositorioPagosYBoletasPostgres` y bloqueo `SELECT ... FOR UPDATE` en `RepositorioReservasPostgres` | Adaptador PostgreSQL | Manuel Portilla | 1.0 h | 0.9 h |
| `T-08` | `#74` | Adaptadores simulados intercambiables `AdaptadorPasarelaA` y `AdaptadorPasarelaB` | Adaptador salida | Manuel Portilla | 0.5 h | 0.4 h |
| `T-09` | `#75` | Adaptadores simulados intercambiables `AdaptadorMensajeriaConsola` y `AdaptadorMensajeriaArchivo` | Adaptador salida | Manuel Portilla | 0.5 h | 0.5 h |
| `T-10` | `#76` | `AdaptadorGeneradorBoletaQR` con códigos de 128 bits (`node:crypto`) y QR determinista | Adaptador salida | Manuel Portilla | 0.5 h | 0.6 h |
| `T-11` | `#77` | Endpoints de resumen y `POST /api/reservas/:codigo/pagos` y cableado `.env` en `ContenedorComposicion` | Adaptador HTTP / Comp. | Manuel Portilla | 0.5 h | 0.5 h |
| `T-12` | `#78` | Vista `PagarReserva` en React con resumen previo en COP, boletas QR y reintentos/pendiente | Frontend SPA | Manuel Portilla | 1.0 h | 0.8 h |
| `T-13` | `#79` | Validación funcional y arquitectónica extremo a extremo de la spec 005 (`validacion.md`) | Validación SDD | Manuel Portilla | 0.5 h | 0.6 h |
| **Subtotal `CU-05`** | | *(Bloque 5 completo: Manuel Portilla `8.5 h`)* | | | **8.5 h** | **8.3 h** |

---

## 6. Balance final de carga por integrante

| Integrante | Capacidad neta (`T-xx`) | `CU-01` | `CU-02` | `CU-03` | `CU-04` | `CU-05` | Total asignado | Saldo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Camilo Niño | 13.0 h | 13.0 h | 0.0 h | 0.0 h | 0.0 h | 0.0 h | **13.0 h** | 0.0 h |
| Daniel Cardona | 8.0 h | 4.0 h | 4.0 h | 0.0 h | 0.0 h | 0.0 h | **8.0 h** | 0.0 h |
| Manuel Hurtado | 8.0 h | 0.0 h | 0.0 h | 8.0 h | 0.0 h | 0.0 h | **8.0 h** | 0.0 h |
| Jacobo Arroyave | 10.0 h | 0.0 h | 0.0 h | 0.0 h | 10.0 h | 0.0 h | **10.0 h** | 0.0 h |
| Manuel Portilla | 8.5 h | 0.0 h | 0.0 h | 0.0 h | 0.0 h | 8.5 h | **8.5 h** | 0.0 h |
| **Total equipo** | **47.5 h** | **17.0 h** | **4.0 h** | **8.0 h** | **10.0 h** | **8.5 h** | **47.5 h** | **0.0 h** |

---

## 7. Riesgos de la iteración y acuerdos de proceso

1. **Arranque inmediato sin esperas (`CU-01`):** Camilo Niño ejecuta en secuencia continua `T-01` a `T-11` de `CU-01`, dejando el servidor Fastify + PostgreSQL + reloj controlable listo en las primeras 24–36 horas; mientras tanto, los demás integrantes pueden avanzar el dominio y puertos (`T-01`..`T-05`) de sus respectivos bloques en ramas cortas.
2. **Revisión cruzada obligatoria (`RN-03`):** aunque cada bloque tiene un responsable continuo de implementación, ningún integrante puede aprobar sus propios PRs ni su propio `validacion.md` (Jacobo Arroyave revisa `validacion.md` de `CU-01`, `CU-02`, `CU-03` y `CU-05`; Camilo Niño / Manuel Hurtado revisan `validacion.md` de `CU-04`).
3. **Regla de merge en GitHub:** todo PR debe incluir `Closes #<id>` y fusionarse con **Create a merge commit** o **Rebase and merge** (prohibido *Squash and merge*, según [convenciones-git-sdd-calidad.md](../../equipo/convenciones-git-sdd-calidad.md#23-regla-crítica-de-merge-en-github-no-usar-squash-and-merge)).
4. **Criterio de terminado (`Definition of Done` para etiqueta `v0.1`):** cada caso de uso incluido cuenta con sus 4 artefactos en `specs/NNN-nombre/`, script `db:seed` operativo (`RT-08`), persistencia real en PostgreSQL y pantallas operativas en React.

## 8. Firmas de conformidad

| Integrante | Rol TSPi | Conforme |
|---|---|---|
| Daniel Cardona | Líder de equipo | Sí |
| Manuel Hurtado | Gerente de desarrollo | Sí |
| Camilo Niño | Gerente de planeación | Sí |
| Jacobo Arroyave | Gerente de calidad y proceso | Sí |
| Manuel Portilla | Gerente de soporte | Sí |
