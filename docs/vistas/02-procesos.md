# Vista de procesos: diagrama de contenedores

> Nivel 2 de C4: se abre el sistema y se hace zoom sobre qué procesos se ejecutan y cómo se comunican. Diagrama: [02-procesos.puml](../diagramas/02-procesos.puml). Para integradores y desarrolladores del sistema. En este contexto un contenedor no es Docker (el sistema corre nativamente según `ADR-004`), sino cada unidad ejecutable o almacén de datos independiente.

## 1. Presentación principal

Diagrama de contenedores del Sistema de boletería universitaria: **Aplicación web (SPA)**, **API Backend**, **Base de datos PostgreSQL**, **Archivo de configuración (`.env`)** y **Registro de salida simulado**, junto con los sistemas externos que consume el backend (SIA, Pasarelas de pago y Servicio de mensajería).

Diagrama: [diagramas/02-procesos.puml](../diagramas/02-procesos.puml)

## 2. Catálogo de elementos

| Elemento | Responsabilidad | Tecnología | Se comunica con |
|---|---|---|---|
| Aplicación web (SPA) | Interfaz única dividida en rutas de Comprador (`/`) y Organizador (`/organizador`), además de la barra de control de reloj en modo demostración (`ADR-003`) | React + Vite + TypeScript | API Backend (JSON / HTTP) |
| API Backend | Expone endpoints REST y webhooks (`CU-06`), ejecuta los 9 casos de uso del núcleo hexagonal y coordina puertos de salida (`ADR-001`, `ADR-002`) | Node.js + TypeScript + Fastify | Aplicación web (HTTP), PostgreSQL (TCP/SQL), Archivo `.env` (lectura al arranque), SIA, Pasarelas de pago y Mensajería |
| Base de datos PostgreSQL | Almacena eventos, localidades, compradores, reservas, pagos y boletas con integridad transaccional y bloqueos por fila (`ADR-004`, `ADR-005`) | PostgreSQL (servicio local) | API Backend (SQL parametrizado vía driver `pg`) |
| Archivo de configuración (`.env`) | Define qué adaptadores concretos se ensamblan al arrancar (`PASARELA_ACTIVA`, `MENSAJERIA_ACTIVA`, `MODO_RELOJ`, `DATABASE_URL`) (`ADR-006`) | Archivo de entorno local | API Backend (leído por la raíz de composición al iniciar) |
| Registro de salida simulado | Almacena o imprime en consola las notificaciones enviadas por el adaptador de mensajería (boletas con QR y avisos de reembolso) (`ADR-006`) | Consola / archivo de log local | API Backend (escritura desde adaptador de mensajería) |

## 3. Justificación

- `OB-03`, `RT-03`, `EAC-01` y `ADR-006`: separar la configuración en `.env` permite intercambiar la pasarela de pago o el servicio de mensajería reiniciando la API Backend sin tocar código del núcleo.
- `OB-02`, `EAC-02`, `EAC-06` y `ADR-005`: la API Backend ejecuta transacciones cortas con bloqueo pesimista por fila (`SELECT ... FOR UPDATE`) sobre PostgreSQL para evitar sobreventa y cobros duplicados.
- `RT-05`, `EAC-03` y `ADR-005`: el tiempo se consulta dentro de la API Backend mediante `PuertoReloj`; al adelantar el `RelojControlable` desde la barra de demostración de la SPA, la expiración de reservas (10 min) y el cierre de venta se reflejan de inmediato sin procesos `cron` externos.
- `RT-06` y `ADR-003`: la SPA en React desacopla la interfaz web de comprador y organizador de la lógica transaccional del servidor.
- `RT-04` y `ADR-004`: PostgreSQL garantiza persistencia relacional ACID y mantiene la base liviana al generar las imágenes QR bajo demanda en la API.

## 4. Comportamiento

- [cu04-reservar-boletas.puml](../diagramas/secuencias/cu04-reservar-boletas.puml): la SPA envía la solicitud a la API Backend; esta consulta el SIA, abre transacción con `FOR UPDATE` sobre la localidad en PostgreSQL, verifica la hora en `PuertoReloj` y guarda la reserva.
- [cu05-pagar-reserva.puml](../diagramas/secuencias/cu05-pagar-reserva.puml): la API bloquea la reserva para evitar doble cobro (`EAC-06`), invoca la pasarela configurada, emite boletas/QR en PostgreSQL y escribe la notificación en el registro de mensajería.
- [cu06-confirmar-pago-tardio.puml](../diagramas/secuencias/cu06-confirmar-pago-tardio.puml): la pasarela invoca el webhook en la API Backend; si hay cupo y el evento no ha iniciado, confirma boletas; de lo contrario, dispara reembolso y notificación.
- [cu09-cancelar-evento.puml](../diagramas/secuencias/cu09-cancelar-evento.puml): la API recorre en orden canónico (`evento → localidades → reservas`) las transacciones en PostgreSQL y solicita reembolsos al adaptador de cada pago aprobado.

## 5. Vistas relacionadas

- [Contexto](../contexto.md): muestra los actores humanos y los sistemas externos con los que interactúan estos contenedores.
- [Física](04-fisica.md): muestra en qué nodos físicos/lógicos locales corre cada proceso.
- [Desarrollo](03-desarrollo.md): abre la caja de la **API Backend** para mostrar su estructura hexagonal interna.