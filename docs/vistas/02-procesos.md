# Vista de procesos: diagrama de contenedores

> Nivel 2 de C4: se abre el sistema y se hace zoom sobre qué procesos se ejecutan y cómo se comunican. Diagrama: [02-procesos.puml](../diagramas/02-procesos.puml). Para integradores y desarrolladores del sistema. En este contexto un contenedor no es Docker (el sistema corre nativamente según `ADR-004`), sino cada unidad ejecutable o almacén de datos independiente.

## 1. Presentación principal

Diagrama de contenedores del Sistema de boletería universitaria: **Aplicación web (SPA)**, **API Backend** y **Base de datos PostgreSQL**, junto con los sistemas externos que consume el backend mediante adaptadores simulados configurados al arrancar (SIA, Pasarelas de pago y Servicio de mensajería).

Diagrama: [diagramas/02-procesos.puml](../diagramas/02-procesos.puml)

## 2. Catálogo de elementos

| Elemento | Responsabilidad | Tecnología | Se comunica con |
|---|---|---|---|
| Aplicación web (SPA) | Interfaz única dividida en rutas de Comprador (`/`) y Organizador (`/organizador`), además de los controles de demostración (reloj controlable y disparador de confirmación tardía) (`ADR-003`) | React + Vite + TypeScript | API Backend (`JSON / HTTP`) |
| API Backend | Expone endpoints REST, webhooks (`CU-06`) y controles de demo; lee `.env` al arrancar para ensamblar adaptadores (`ADR-006`), ejecuta los 9 casos de uso del núcleo hexagonal y coordina transacciones (`ADR-001`, `ADR-002`, `ADR-005`) | Node.js + TypeScript + Fastify | Aplicación web (`HTTP`), PostgreSQL (`TCP/SQL`), SIA, Pasarelas de pago y Servicio de mensajería |
| Base de datos PostgreSQL | Almacena eventos, localidades, compradores, reservas, pagos y boletas con integridad transaccional y bloqueos por fila (`ADR-004`, `ADR-005`) | PostgreSQL (servicio local) | API Backend (`SQL / TCP (pg)`) |

## 3. Justificación

- `OB-03`, `RT-03`, `EAC-01` y `ADR-006`: al arrancar, la **API Backend** lee las variables de `.env` (`PASARELA_ACTIVA`, `MENSAJERIA_ACTIVA`, `MODO_RELOJ`, `DATABASE_URL`) para ensamblar los adaptadores simulados sin modificar el núcleo ni reescribir código. Los archivos físicos (`.env` y los logs de mensajería simulada) se detallan en la [Vista física](04-fisica.md).
- `OB-02`, `EAC-02`, `EAC-06` y `ADR-005`: la **API Backend** ejecuta transacciones cortas con bloqueo pesimista por fila (`SELECT ... FOR UPDATE`) sobre **PostgreSQL** para evitar sobreventa y cobros duplicados.
- `RT-05`, `EAC-03` y `ADR-005`: el tiempo se consulta dentro de la **API Backend** mediante `PuertoReloj`; al adelantar el reloj controlable desde la barra de demostración de la SPA, la expiración de reservas (10 min) y el cierre de venta se reflejan de inmediato sin procesos `cron` externos.
- `CU-06` y `ADR-003`: el panel/endpoint de demostración permite simular la llegada asíncrona del webhook HTTP de una pasarela para probar confirmaciones tardías y reembolsos automáticos en vivo.
- `RT-06` y `ADR-003`: la SPA en React desacopla las pantallas de comprador y organizador de la lógica transaccional del servidor.
- `RT-04` y `ADR-004`: PostgreSQL garantiza persistencia relacional ACID y mantiene la base liviana al generar las imágenes QR bajo demanda en la API.

## 4. Comportamiento

- [cu01-registrar-evento.puml](../diagramas/secuencias/cu01-registrar-evento.puml), [cu02-publicar-evento.puml](../diagramas/secuencias/cu02-publicar-evento.puml) y [cu03-consultar-cartelera.puml](../diagramas/secuencias/cu03-consultar-cartelera.puml): la SPA invoca la API Backend, que valida la hora en `PuertoReloj` y consulta/persiste eventos y cupos vigentes en PostgreSQL.
- [cu04-reservar-boletas.puml](../diagramas/secuencias/cu04-reservar-boletas.puml): la SPA envía la solicitud a la API Backend; esta consulta el SIA, abre transacción con `FOR UPDATE` sobre la localidad en PostgreSQL, verifica la hora en `PuertoReloj` y guarda la reserva.
- [cu05-pagar-reserva.puml](../diagramas/secuencias/cu05-pagar-reserva.puml): la API bloquea la reserva para evitar doble cobro (`EAC-06`), invoca la pasarela activa vía `EnrutadorPasarelas`, emite boletas/QR en PostgreSQL y envía la notificación por mensajería simulada.
- [cu06-confirmar-pago-tardio.puml](../diagramas/secuencias/cu06-confirmar-pago-tardio.puml): la pasarela (o el simulador en demostración) invoca el endpoint de confirmación en la API Backend; si el evento sigue publicado con cupo y antes del inicio, confirma boletas; si no hay cupo, inició o fue cancelado, dispara reembolso y notificación.
- [cu07-consultar-reserva-y-boletas.puml](../diagramas/secuencias/cu07-consultar-reserva-y-boletas.puml): la SPA consulta a la API Backend con `documento` y código/correo (`S-08`), generando las imágenes QR bajo demanda.
- [cu09-cancelar-evento.puml](../diagramas/secuencias/cu09-cancelar-evento.puml): la API ejecuta la transacción en orden canónico (`evento → localidades → reservas`) en PostgreSQL y solicita reembolsos al adaptador original de cada pago aprobado (`S-09`).

## 5. Vistas relacionadas

- [Contexto](../contexto.md): muestra los actores humanos y los sistemas externos con los que interactúan estos contenedores.
- [Física](04-fisica.md): muestra en qué nodos locales corren cada proceso, el archivo `.env` y los archivos de log.
- [Desarrollo](03-desarrollo.md): abre la caja de la **API Backend** para mostrar su estructura hexagonal interna.
