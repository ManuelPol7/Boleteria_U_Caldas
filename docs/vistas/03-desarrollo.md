# Vista de desarrollo: diagrama de componentes

> Nivel 3 de C4 (componentes): se abre la **API Backend** y se hace zoom sobre sus bloques internos, puertos y adaptadores. Se dibuja como diagrama UML de paquetes/componentes siguiendo la Arquitectura Hexagonal (`ADR-001`, `PA-01`). Diagrama: [03-desarrollo.puml](../diagramas/03-desarrollo.puml). Para programadores.

## 1. Presentación principal

Diagrama de componentes internos de la API Backend (`Node.js + TypeScript + Fastify`, `ADR-002`). Organiza el código en tres grandes zonas: **Adaptadores de entrada** (primarios, que reciben peticiones HTTP y webhooks), **Núcleo** (casos de uso, puertos de entrada/salida y entidades de dominio puras) y **Adaptadores de salida** (secundarios, que implementan persistencia en PostgreSQL, pasarelas, mensajería, SIA, reloj y QR), articulados únicamente desde el módulo externo `configuracion/` (`ADR-006`, `PA-05`).

Diagrama: [diagramas/03-desarrollo.puml](../diagramas/03-desarrollo.puml)

### Vista de usos (quién necesita a quién)

```text
ControladorHTTPOrganizador ──usa──> GestionEventosUseCase (CU-01, CU-02, CU-08, CU-09)
ControladorHTTPComprador   ──usa──> ConsultarCarteleraYBoletasUseCase (CU-03, CU-07), ReservarBoletasUseCase (CU-04), PagarReservaUseCase (CU-05)
ControladorWebhookPasarela ──usa──> ConfirmarPagoAsincronoUseCase (CU-06)
ControladorRelojDemo       ──usa──> AdaptadorRelojControlable (solo activo si MODO_RELOJ=controlable, S-03)

Todos los Casos de Uso ──usan──> nucleo/dominio (Evento, Localidad, Comprador, Reserva, Pago, Boleta)
Todos los Casos de Uso ──dependen solo de──> nucleo/puertos/salida (interfaces puras)
Todos los Adaptadores de Salida ──implementan──> nucleo/puertos/salida

Prohibido: cualquier importación desde nucleo/ hacia adaptadores/, fastify, pg, qrcode o configuracion/ (RT-02).