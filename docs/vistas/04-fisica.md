# Vista física: diagrama de despliegue

> Dónde se ejecuta cada proceso y almacén de datos en el entorno local de desarrollo y demostración. Diagrama: [04-fisica.puml](../diagramas/04-fisica.puml). Para ingenieros de soporte e infraestructura. Notación: C4 Deployment (`C4_Deployment` — nodos de despliegue, contenedores y protocolos).

## 1. Presentación principal

Despliegue local autocontenido de instancia única del Sistema de boletería universitaria (según `ADR-004`, `S-07` y el alcance de `vision.md`). Ubica exactamente los tres contenedores de la [Vista de procesos](02-procesos.md) sobre dos nodos: el **Equipo Cliente (Navegador Web)** donde se ejecuta la **Aplicación web (SPA)**, y el **Equipo Servidor Local** donde coexisten el **Runtime Node.js LTS** (que sirve los estáticos/Vite y ejecuta la **API Backend** leyendo `.env` y escribiendo logs locales) y el **Servicio Nativo PostgreSQL** comunicándose por loopback (`localhost:5432`).

Diagrama: [diagramas/04-fisica.puml](../diagramas/04-fisica.puml)

## 2. Catálogo de elementos

| Nodo | Contenedor / Artefacto alojado | Características | Conexiones |
|---|---|---|---|
| Equipo Cliente → Navegador Web | Contenedor: **Aplicación web (SPA)** (`React + Vite + TypeScript`) | Ejecuta las pantallas de Comprador (`/`), Organizador (`/organizador`) y los controles de demostración (`ADR-003`, `S-03`) | Consume la **API Backend** por `HTTP / JSON` (CORS habilitado) |
| Equipo Servidor Local → Runtime Node.js LTS | Contenedor: **API Backend** (`Node.js + Fastify` + estáticos Vite), más artefactos locales `.env` y `logs/` | Proceso único (`S-07`) que ensambla adaptadores simulados desde `.env` (`ADR-006`) y escribe avisos de mensajería en consola o `logs/` (`S-01`) | Atiende `HTTP / JSON` desde el Navegador Web y abre conexiones SQL hacia PostgreSQL en `localhost:5432` |
| Equipo Servidor Local → Servicio Nativo PostgreSQL | Contenedor: **Base de datos PostgreSQL** (`boleteria_db`) | Servicio nativo PostgreSQL 15+ inicializado con `npm run db:setup` y `npm run db:seed` (`ADR-004`, `RT-08`), restringido a `127.0.0.1:5432` (`RN-04`) | Recibe transacciones ACID y bloqueos `SELECT ... FOR UPDATE` únicamente desde la **API Backend** (`pg`) |

*(En entornos de demostración y evaluación, el Equipo Cliente y el Equipo Servidor Local pueden residir en la misma máquina física).*

## 3. Justificación

- `RT-08`, `ADR-004` y operabilidad: prescindir de Docker y ejecutar Node.js + PostgreSQL nativamente con scripts reproducibles (`db:setup`, `db:seed`) simplifica la instalación desde cero siguiendo el `README.md`.
- `S-07` y `RN-01`: una sola instancia de aplicación conectada a una base de datos relacional cubre la demostración sin añadir complejidad de balanceo o réplicas en dos iteraciones de una semana.
- `RT-04` y `RN-04`: la base de datos PostgreSQL escucha únicamente en la interfaz local (`localhost`), resguardando los datos personales de compradores (`documento`, `correo`, `celular`) conforme a la Ley 1581 de 2012.
- `RT-06` y `ADR-003`: separar el bundle SPA en el navegador, el servidor Vite y el proceso backend en Node.js evidencia la independencia de la interfaz respecto al núcleo hexagonal.
- `RT-03`, `RT-05`, `S-01` y `ADR-006`: alojar `.env` y los logs de mensajería en el sistema de archivos local del nodo servidor permite cambiar de pasarela o revisar notificaciones enviadas en vivo durante la sustentación.

## 4. Comportamiento

- En [cu04-reservar-boletas.puml](../diagramas/secuencias/cu04-reservar-boletas.puml) y [cu05-pagar-reserva.puml](../diagramas/secuencias/cu05-pagar-reserva.puml), la petición parte del **Navegador Web** por HTTP hacia el proceso **Node.js (API Backend)**, el cual ejecuta las transacciones con bloqueo por fila sobre el servicio **PostgreSQL** en `localhost` y registra las boletas emitidas en la salida/archivo de log local.
- En [cu06-confirmar-pago-tardio.puml](../diagramas/secuencias/cu06-confirmar-pago-tardio.puml), la invocación entra directamente al puerto HTTP de webhooks en el proceso **Node.js**, consultando la hora en memoria (`PuertoReloj`) y actualizando PostgreSQL.
- En [cu09-cancelar-evento.puml](../diagramas/secuencias/cu09-cancelar-evento.puml), el **Navegador Web** solicita la cancelación a **API Backend**, la cual bloquea en orden canónico sobre **PostgreSQL**, invoca reembolsos en memoria al adaptador correspondiente y registra cada aviso en el log local.

## 5. Vistas relacionadas

- [Procesos](02-procesos.md): cada contenedor lógico de esa vista se despliega en uno de los nodos de este diagrama.
- [Contexto](../contexto.md): muestra que los sistemas externos (SIA, pasarelas y mensajería) están simulados mediante adaptadores dentro del proceso Node.js (`S-01`).
- `ADR-004`: justifica la elección de PostgreSQL nativo local frente a SQLite y frente a contenedores Docker.
