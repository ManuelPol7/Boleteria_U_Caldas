# Vista física: diagrama de despliegue

> Dónde se ejecuta cada proceso y almacén de datos en el entorno local de desarrollo y demostración. Diagrama: [04-fisica.puml](../diagramas/04-fisica.puml). Para ingenieros de soporte e infraestructura. Notación: diagrama UML de despliegue (nodos, artefactos y protocolos).

## 1. Presentación principal

Despliegue local autocontenido de instancia única del Sistema de boletería universitaria (sin Docker, sin escalabilidad horizontal ni despliegue en la nube de producción, según `ADR-004`, `S-07` y el alcance de `vision.md`). Muestra los nodos lógicos que intervienen durante la operación y sustentación: el **Equipo Cliente (Navegador Web)** donde corre la SPA, el **Equipo Servidor Local** donde corren el runtime Node.js de la API Backend y los archivos locales de configuración y logs, y el **Servidor de Base de Datos Local** con el servicio nativo de PostgreSQL.

Diagrama: [diagramas/04-fisica.puml](../diagramas/04-fisica.puml)

## 2. Catálogo de elementos

| Nodo | Artefactos / Procesos que aloja | Características | Conexiones |
|---|---|---|---|
| Equipo Cliente [Navegador Web] | Aplicación web (SPA React + Vite compilada/servida) | Ejecuta las vistas de Comprador (`/`), Organizador (`/organizador`) y la barra de reloj controlable en demostración (`ADR-003`, `S-03`) | Se comunica con el Equipo Servidor Local vía HTTP/JSON (CORS habilitado) |
| Equipo Servidor Local [SO Local, Node.js LTS] | API Backend (Fastify), Archivo `.env`, Logs de mensajería simulada | Proceso único Node.js (`S-07`) que lee `.env` al iniciar (`ADR-006`), expone la API REST/webhooks (`ADR-002`) y escribe notificaciones simuladas en consola/archivo (`S-01`) | Atiende peticiones HTTP del Navegador; se conecta a PostgreSQL local vía TCP/IP (`localhost:5432`) |
| Servidor de Base de Datos Local [Servicio nativo PostgreSQL] | Base de datos relacional `boleteria_db` | Instancia local de PostgreSQL inicializada con `npm run db:setup` y `npm run db:seed` (`ADR-004`, `RT-08`). Solo escucha conexiones locales (`localhost`) | Recibe conexiones SQL parametrizadas exclusivamente desde la API Backend (`pg`) |

*(En entornos de demostración y evaluación, el Navegador Web y los servicios del Servidor Local pueden ejecutarse en la misma máquina física).*

## 3. Justificación

- `RT-08`, `ADR-004` y operabilidad: prescindir de Docker y ejecutar Node.js + PostgreSQL nativamente con scripts reproducibles (`db:setup`, `db:seed`) simplifica la instalación desde cero siguiendo el `README.md`.
- `S-07` y `RN-01`: una sola instancia de aplicación conectada a una base de datos relacional cubre la demostración sin añadir complejidad de balanceo o réplicas en dos iteraciones de una semana.
- `RT-04` y `RN-04`: la base de datos PostgreSQL escucha únicamente en la interfaz local (`localhost`), resguardando los datos personales de compradores (`documento`, `correo`, `celular`) conforme a la Ley 1581 de 2012.
- `RT-06` y `ADR-003`: separar el artefacto frontend (SPA en navegador) del proceso backend (Node.js) evidencia la independencia de la interfaz respecto al núcleo hexagonal.
- `RT-03`, `RT-05`, `S-01` y `ADR-006`: alojar `.env` y los logs de mensajería en el sistema de archivos local del nodo servidor permite cambiar de pasarela o revisar notificaciones enviadas en vivo durante la sustentación.

## 4. Comportamiento

- En [cu04-reservar-boletas.puml](../diagramas/secuencias/cu04-reservar-boletas.puml) y [cu05-pagar-reserva.puml](../diagramas/secuencias/cu05-pagar-reserva.puml), la petición parte del **Navegador Web** por HTTP hacia el proceso **Node.js (API Backend)**, el cual ejecuta las transacciones con bloqueo por fila sobre el servicio **PostgreSQL** en `localhost` y registra las boletas emitidas en el archivo de log local.
- En [cu06-confirmar-pago-tardio.puml](../diagramas/secuencias/cu06-confirmar-pago-tardio.puml), la invocación entra directamente al puerto HTTP de webhooks en el proceso **Node.js**, consultando la hora en memoria (`PuertoReloj`) y actualizando PostgreSQL.

## 5. Vistas relacionadas

- [Procesos](02-procesos.md): cada contenedor lógico de esa vista se despliega en uno de los nodos de este diagrama.
- [Contexto](../contexto.md): muestra que los sistemas externos (SIA, pasarelas y mensajería) están simulados mediante adaptadores dentro del proceso Node.js (`S-01`).
- `ADR-004`: justifica la elección de PostgreSQL nativo local frente a SQLite y frente a contenedores Docker.