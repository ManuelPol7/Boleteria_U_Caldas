# Vista lógica: modelo de dominio

> Las abstracciones clave del Sistema de boletería para los eventos culturales de la universidad. Diagrama: [01-logica.puml](../diagramas/01-logica.puml). Para usuarios finales y analistas. Notación: UML (C4 no tiene un diagrama para esta vista).

## 1. Presentación principal

Muestra los conceptos del negocio y cómo se relacionan, no las clases técnicas ni tablas de base de datos. Son pocas abstracciones, solo con sus atributos clave, sin métodos ni anotaciones de persistencia. Las multiplicidades y restricciones reflejan las reglas del negocio (`RN-02`): una reserva agrupa entre `1..4` boletas por evento, vence a los 10 minutos (`OB-06`, `ADR-005`) y solo una boleta de la reserva recibe el descuento académico verificado con el SIA (`OB-04`). Estas abstracciones viven en `nucleo/dominio/` (entidades puras de Arquitectura Hexagonal, `ADR-001`).

Diagrama: [diagramas/01-logica.puml](../diagramas/01-logica.puml)

## 2. Catálogo de elementos

| Entidad | Qué representa | Atributos clave | Regla del negocio |
|---|---|---|---|
| Evento | Actividad cultural organizada por la universidad | nombre, fecha, horaInicio, lugar, estado | Fechas y horas en `America/Bogota` (`UTC-5`, `S-06`). Solo es visible en cartelera y admite reservas cuando está `publicado`; al `cancelado` se anulan reservas y se reembolsan boletas (`CU-02`, `CU-09`). Desde `horaInicio` cierra la venta (`PA-04`). |
| Localidad | Zona o sección con aforo independiente dentro de un evento | nombre, aforo, precioCOP | No puede tener más boletas pagadas más reservas vigentes que su `aforo` (`OB-02`, `EAC-02`). No se modifica tras publicar el evento (`CU-02`, `S-06`). |
| Comprador | Persona que adquiere o consulta boletas sin cuenta con contraseña | documento, correo, celular, tipoPublico, consentimientoDatos | Minimización de datos Ley 1581 (`RN-04`, `S-10`): solo recolecta `documento`, `correo` y `celular` con autorización previa. `tipoPublico` puede ser `ESTUDIANTE`, `EGRESADO`, `AMBOS` o `EXTERNO` según el SIA (`S-02`, `ADR-006`). |
| Reserva | Apartado temporal de cupos en una localidad | codigo, cantidadBoletas, valorTotalCOP, descuentoAplicadoCOP, fechaCreacion, expiraEn, estado | Mínimo 1 y máximo 4 boletas acumuladas por comprador y evento (`RN-02`). Vence exactamente 10 minutos después de `fechaCreacion` (`ADR-005`). |
| Pago | Intento o transacción de cobro asociada a una reserva | referenciaExterna, pasarelaId, montoCOP, estado, fechaRegistro | Una reserva no admite dos pagos simultáneos en estado `pendiente` (`EAC-06`, `RN-05`). Conserva `pasarelaId` y `referenciaExterna` para reembolsar por el mismo medio original (`S-09`, `ADR-006`). |
| Boleta | Comprobante individual de entrada generado tras pago aprobado | codigoUnico, precioPagadoCOP, esTarifaPreferencial, estado | Se emite una por cada cupo de la reserva pagada (`CU-05`, `CU-06`). `codigoUnico` es aleatorio y no consecutivo para evitar falsificación (`RT-09`, `EAC-04`, `PA-07`). |

**Ciclo de vida del Evento:**

| Estado | Significado | Transiciones válidas |
|---|---|---|
| borrador | Evento creado en un paso con sus localidades; aún invisible para compradores (`CU-01`, `S-06`) | publicado |
| publicado | Visible en cartelera y habilitado para reservas hasta `horaInicio` (`CU-02`, `PA-04`) | cancelado |
| cancelado | Evento suspendido por el organizador; dispara anulación y reembolsos (`CU-09`) | (final) |

**Ciclo de vida de la Reserva:**

| Estado | Significado | Transiciones válidas |
|---|---|---|
| vigente | Cupo apartado dentro de la ventana de 10 minutos (`CU-04`) | pagada, vencida, cancelada |
| pagada | Pago aprobado recibido dentro de plazo o tardío con cupo disponible (`CU-05`, `CU-06`) | cancelada |
| vencida | `expiraEn` superado sin pago aprobado; libera cupo automáticamente (`ADR-005`, `PA-04`) | pagada *(solo si llega pago tardío con cupo antes del inicio, `CU-06`)* |
| cancelada | Reserva anulada por cancelación del evento (`CU-09`) | (final) |

**Ciclo de vida del Pago:**

| Estado | Significado | Transiciones válidas |
|---|---|---|
| pendiente | Cobro enviado a la pasarela, esperando confirmación (`CU-05`) | aprobado, rechazado |
| aprobado | Cobro confirmado por la pasarela (`CU-05`, `CU-06`) | reembolsado |
| rechazado | Cobro denegado por la pasarela; la reserva sigue vigente para reintentar si no ha expirado (`CU-05`, `CU-07`) | (final) |
| reembolsado | Devolución solicitada por pago tardío sin cupo/evento iniciado (`CU-06`) o cancelación (`CU-09`) | (final) |

## 3. Justificación

- `CU-01` a `CU-09` y `RN-02`: originan las seis entidades centrales (`Evento`, `Localidad`, `Comprador`, `Reserva`, `Pago`, `Boleta`) y sus invariantes en pesos colombianos (COP).
- `OB-02`, `EAC-02`, `PA-06` y `ADR-005`: la relación entre `Localidad` y `Reserva` con marca `expiraEn` permite calcular el cupo disponible sin sobreventa.
- `OB-04`, `EAC-05`, `S-02` y `ADR-006`: `tipoPublico` en `Comprador` y `esTarifaPreferencial` en `Boleta` aseguran que el 50 % (estudiante o ambos) o 30 % (egresado) se aplique a una sola boleta por evento.
- `OB-05`, `EAC-06`, `RN-05`, `S-09` y `ADR-006`: separar `Pago` de `Reserva` y guardar `pasarelaId` evita cobros duplicados mientras hay un pago `pendiente` y garantiza reembolsos íntegros por el mismo proveedor.
- `RN-04` y `S-10`: `Comprador` almacena únicamente `documento`, `correo`, `celular` y la marca `consentimientoDatos` exigida por la Ley 1581 de 2012.
- `RT-09`, `EAC-04` y `PA-07`: `Boleta` persiste el `codigoUnico` no predecible a partir del cual se renderiza el QR.

## 4. Comportamiento

Los diagramas de secuencia cambian el estado de estas entidades:
- [cu01-registrar-evento.puml](../diagramas/secuencias/cu01-registrar-evento.puml) crea `Evento` en `borrador` y sus `Localidad`.
- [cu02-publicar-evento.puml](../diagramas/secuencias/cu02-publicar-evento.puml) pasa `Evento` a `publicado`.
- [cu04-reservar-boletas.puml](../diagramas/secuencias/cu04-reservar-boletas.puml) crea `Comprador` (con `consentimientoDatos`) y `Reserva` en estado `vigente` con `expiraEn = ahora + 10 min`.
- [cu05-pagar-reserva.puml](../diagramas/secuencias/cu05-pagar-reserva.puml) registra `Pago` (`pendiente` → `aprobado`/`rechazado`), pasa `Reserva` a `pagada` y emite las `Boleta`.
- [cu06-confirmar-pago-tardio.puml](../diagramas/secuencias/cu06-confirmar-pago-tardio.puml) evalúa cupo y hora de inicio para pasar `Reserva` a `pagada` o `Pago` a `reembolsado`.
- [cu09-cancelar-evento.puml](../diagramas/secuencias/cu09-cancelar-evento.puml) lleva `Evento` a `cancelado`, anula `Boleta` y reembolsa cada `Pago` aprobado.

## 5. Vistas relacionadas

- [Desarrollo](03-desarrollo.md): estas entidades viven en `nucleo/dominio/` y los casos de uso operan sobre ellas sin dependencias externas (`RT-02`).
- [Procesos](02-procesos.md): se persisten en PostgreSQL con integridad referencial y bloqueos por fila (`ADR-004`, `ADR-005`).

## Diferencia con el diagrama de clases del diseño

El modelo de dominio muestra los conceptos del negocio con atributos clave, sin tipos de datos de TypeScript ni métodos, comprensible tanto para el organizador como para el docente evaluador. El diagrama de clases del diseño corresponde a la implementación en `nucleo/` e incluye firmas, tipos estrictos, casos de uso y las interfaces de `nucleo/puertos/`.