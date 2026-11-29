# Contexto del sistema

> Nivel 1 de C4: el sistema como caja negra, sus usuarios y los sistemas externos con los que se integra. Diagrama: [diagramas/contexto.puml](diagramas/contexto.puml). Para todos los stakeholders.

## 1. Presentación principal

Muestra el **Sistema de boletería universitaria** en su entorno operativo, delimitando qué queda dentro del alcance y qué actores o plataformas externas interactúan con él. Evidencia que existen dos roles humanos sin cuenta con contraseña para compradores (`OB-01`, `ADR-003`) y tres sistemas externos desacoplados mediante puertos (`OB-03`, `RT-03`, `ADR-006`).

Diagrama: [diagramas/contexto.puml](diagramas/contexto.puml)

## 2. Catálogo de elementos

| Elemento | Tipo | Rol o responsabilidad | Interacción con el sistema |
|---|---|---|---|
| Comprador | Persona | Estudiante, egresado o público general que consulta la cartelera, reserva de 1 a 4 boletas, paga y descarga sus boletas con QR (`CU-03`, `CU-04`, `CU-05`, `CU-07`) | Aplicación web (HTTP) |
| Organizador | Persona | Administrador cultural que crea eventos en borrador, los publica, consulta aforo/reservas y cancela eventos (`CU-01`, `CU-02`, `CU-08`, `CU-09`) | Aplicación web (HTTP) |
| Sistema de boletería universitaria | Sistema en alcance | Gestiona eventos, aforos sin sobreventa, reservas temporales de 10 minutos, cobros, reembolsos y emisión de boletas con QR | Centraliza todas las interacciones |
| SIA | Sistema externo | Sistema de Información Académica consultado para verificar si el documento del comprador corresponde a estudiante (50 %), egresado (30 %), ambos (50 %) o externo (`OB-04`, `ADR-006`) | Consulta síncrona (simulada) |
| Pasarelas de pago | Sistema externo | Proveedores intercambiables por configuración (al menos dos simulados) que procesan cobros (`aprobado`, `rechazado`, `pendiente`), envían confirmaciones tardías y ejecutan reembolsos (`OB-03`, `CU-05`, `CU-06`, `ADR-006`) | Cobro / reembolso (simulado) y Webhook HTTP / JSON |
| Servicio de mensajería | Sistema externo | Canal intercambiable por configuración que entrega al comprador sus boletas con código QR o notificaciones de reembolso/cancelación (`CU-07`, `CU-09`, `ADR-006`) | Notificación (simulada en consola/log) |

## 3. Justificación

- `CU-01` a `CU-09` (casos de uso primarios y secundarios): definen los dos actores humanos (`Comprador` y `Organizador`) y sus operaciones principales.
- `OB-03`, `RT-03`, `EAC-01` y `ADR-006`: las `Pasarelas de pago` y el `Servicio de mensajería` aparecen como sistemas externos independientes porque el sistema debe permitir cambiar de proveedor sin modificar el núcleo.
- `OB-04`, `EAC-05` y `ADR-006`: el `SIA` se modela como sistema externo consultado únicamente para validar el vínculo académico y aplicar tarifas preferenciales.

## 4. Comportamiento

Aquí inician los escenarios del `+1` (ver inventario completo en [drivers.md](drivers.md#7-escenarios-1)):
- [cu01-registrar-evento.puml](diagramas/secuencias/cu01-registrar-evento.puml) y [cu02-publicar-evento.puml](diagramas/secuencias/cu02-publicar-evento.puml): el `Organizador` crea un evento en borrador con localidades y lo publica en la cartelera.
- [cu03-consultar-cartelera.puml](diagramas/secuencias/cu03-consultar-cartelera.puml): el `Comprador` consulta los eventos publicados con el cupo vigente calculado al vuelo.
- [cu04-reservar-boletas.puml](diagramas/secuencias/cu04-reservar-boletas.puml): el `Comprador` inicia la reserva y el sistema consulta el `SIA`.
- [cu05-pagar-reserva.puml](diagramas/secuencias/cu05-pagar-reserva.puml): el `Comprador` paga mediante las `Pasarelas de pago` y recibe boletas vía `Servicio de mensajería`.
- [cu06-confirmar-pago-tardio.puml](diagramas/secuencias/cu06-confirmar-pago-tardio.puml): las `Pasarelas de pago` notifican un pago tardío al sistema para confirmar boletas o reembolsar automáticamente.
- [cu07-consultar-reserva-y-boletas.puml](diagramas/secuencias/cu07-consultar-reserva-y-boletas.puml): el `Comprador` consulta su reserva y descarga sus boletas QR sin contraseña (`S-08`).
- [cu09-cancelar-evento.puml](diagramas/secuencias/cu09-cancelar-evento.puml): el `Organizador` cancela el evento, dispara reembolsos hacia las `Pasarelas de pago` y notifica vía `Servicio de mensajería`.

## 5. Vistas relacionadas

- [Procesos](vistas/02-procesos.md): abre la caja del sistema para mostrar sus contenedores ejecutables y qué contenedor habla con cada sistema externo.
- [Física](vistas/04-fisica.md): muestra cómo se despliegan localmente el sistema y los adaptadores que simulan los sistemas externos.
