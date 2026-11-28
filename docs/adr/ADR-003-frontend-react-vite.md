# ADR-003: Desarrollar la interfaz web como una SPA en React con Vite

## Estado

Aceptado (2026-11-28)

## Contexto

El alcance del proyecto y `RT-06` exigen una interfaz web funcional con pantallas tanto para la parte de administración (organizador: `CU-01`, `CU-02`, `CU-08`, `CU-09`) como para la parte de usuario (comprador: `CU-03`, `CU-04`, `CU-05`, `CU-07`), aclarando que una API sola no basta y que no se evalúa el diseño visual. Según `RT-07`, la elección debe responder a los drivers: autonomía del organizador (`OB-06`), compra ágil sin contraseña (`OB-01`, `S-08`), captura de consentimiento de datos personales (`RN-04`, `S-10`), transparencia del desglose de precios y descuentos en COP (`RN-05`), visualización inmediata de códigos QR (`RT-09`) y control ágil del reloj en demostración (`RT-05`, `EAC-03`) dentro de dos semanas (`RN-01`).

## Alternativas consideradas

- **A) Aplicación de página única (SPA) en React con Vite y TypeScript.** Desacopla por completo las pantallas web en un cliente estático ligero que consume la API REST de Fastify (`ADR-002`). Facilita actualizar dinámicamente cupos disponibles, temporizadores de reserva de 10 minutos, estados de pago (`aprobado`, `rechazado`, `pendiente`), renderizado de QR y un panel de demostración para adelantar el reloj controlable sin recargar toda la página; además permite que integrantes trabajen en vistas sin bloquear el backend (`RN-01`).
- **B) Plantillas HTML renderizadas en el servidor (SSR con EJS/Handlebars en Fastify).** Evita configurar un segundo proceso en desarrollo, pero mezcla rutas de vistas HTML con endpoints JSON/webhooks en el mismo servidor y obliga a recargas completas o scripts imperativos manuales para manejar reintentos de pago, conteo de los 10 minutos y visualización dinámica del cupo.
- **C) Framework meta-fullstack (Next.js).** Añade servidor propio de renderizado híbrido, enrutamiento complejo y sobrecarga de construcción innecesaria cuando ya existe un backend hexagonal dedicado en Fastify y no se requiere SEO ni diseño avanzado (`RT-06`).

## Decisión

Se elige la opción **A) SPA en React con Vite y TypeScript**, dividida internamente en dos módulos de rutas conectados al mismo backend: `/organizador` (gestión de eventos en borrador, publicación, consulta de aforo/reservas y cancelación bajo `S-04`) y `/` para el comprador (cartelera, formulario de reserva con casilla obligatoria Ley 1581 bajo `S-10`, pasarela simulada y consulta de reserva/boletas con QR mediante `documento` + código/correo bajo `S-08`). Cuando el sistema arranca con el reloj controlable activo (`S-03`), la interfaz habilita una barra de demostración que invoca el endpoint de control de tiempo.

## Consecuencias

### Positivas

- Cumple `RT-06`, `OB-01` y `OB-06` separando limpiamente la capa de presentación del servidor de negocio.
- Comparte tipos de DTO e idioma TypeScript con el backend (`ADR-002`), reduciendo errores de integración entre pantallas y API.
- Facilita mostrar en vivo durante la demostración el cambio de cupos, el bloqueo del botón de pago en estado `pendiente` (`EAC-06`) y el adelanto del reloj (`EAC-03`).

### Negativas y costos aceptados

- Introduce dos procesos durante el desarrollo local (servidor Vite y servidor Fastify) y exige habilitar CORS en el adaptador HTTP del backend.
- Toda validación de negocio (cupo, tope de 4 boletas, descuentos, cierre de venta) debe ejecutarse obligatoriamente en el núcleo del backend; las validaciones en React son solo de usabilidad.

### Riesgos asumidos

- Desincronización entre el estado mostrado en pantalla (por ejemplo, cupo o vencimiento) y el estado real en el servidor. Mitigación: refrescar el estado desde la API tras cada acción de reserva, pago o adelanto del reloj controlable.

### Vistas que modifica

[Contexto](../contexto.md) (interacción web de comprador y organizador), [Procesos](../vistas/02-procesos.md) (contenedor SPA React/Vite comunicándose por HTTP/JSON con Fastify) y [Física](../vistas/04-fisica.md) (ejecución en el navegador del cliente).
