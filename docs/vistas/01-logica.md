# Vista lógica: modelo de dominio

> Las abstracciones clave del Sistema de boletería para los eventos culturales de la universidad. Diagrama: [01-logica.puml](../diagramas/01-logica.puml). Para usuarios finales y analistas. Notación: UML (C4 no tiene un diagrama para esta vista).

## 1. Presentación principal

Muestra los conceptos del negocio y cómo se relacionan, no las clases técnicas ni tablas de base de datos. Son pocas abstracciones, solo con sus atributos clave, sin métodos ni anotaciones de persistencia. Las multiplicidades y restricciones reflejan las reglas del negocio (`RN-02`): una reserva agrupa entre `1..4` boletas, vence a los 10 minutos (`RN-02`, `RT-05`, `EAC-03`, `ADR-005`), un comprador puede acumular máximo 4 boletas por evento (sumando reservas vigentes y boletas pagadas) y solo una boleta **por evento** (la del propio comprador, considerando todas sus reservas vigentes y boletas pagadas en ese evento) recibe el descuento académico verificado con el SIA (`OB-04`, `RN-02`). Estas abstracciones viven en `nucleo/dominio/` (entidades puras de Arquitectura Hexagonal, `ADR-001`).

Diagrama: [diagramas/01-logica.puml](../diagramas/01-logica.puml)

## 2. Catálogo de elementos

| Entidad | Qué representa | Atributos clave | Regla del negocio |
|---|---|---|---|
| Evento | Actividad cultural organizada por la universidad | nombre, fecha, horaInicio, lugar, estado | Fechas y horas en `America/Bogota` (`UTC-5`, `S-06`). Solo es visible en cartelera y admite reservas cuando está `publicado`; al pasar a `cancelado` se anulan reservas y se reembolsan boletas (`CU-02`, `CU-09`). Desde `horaInicio` cierra la venta (`PA-04`). |
| Localidad | Zona o sección con aforo independiente dentro de un evento | nombre, aforo, precioCOP | No puede tener más boletas pagadas más boletas en reservas vigentes que su `aforo` (`OB-02`, `EAC-02`). No se modifica tras publicar el evento (`CU-02`, `S-06`). El tope de 4 boletas y el máximo de 1 descuento por comprador aplican de forma acumulada sobre todas las localidades del mismo `Evento`. |
| Comprador | Persona que adquiere o consulta boletas sin cuenta con contraseña | documento, correo, celular, tipoPublico, consentimientoDatos | Minimización de datos Ley 1581 (`RN-04`, `S-10`): solo recolecta `documento`, `correo` y `celular` con autorización previa. `tipoPublico` (`ESTUDIANTE`, `EGRESADO`, `AMBOS` o `EXTERNO`) se consulta en el SIA por `documento` al reservar (`CU-04`, `S-02`, `ADR-006`). |
| Reserva | Apartado temporal de cupos en una localidad | codigo, cantidadBoletas, valorTotalCOP, descuentoAplicadoCOP, fechaCreacion, expiraEn, estado | Tiene de 1 a 4 boletas en un solo evento y una sola localidad (`RN-02`). El sistema valida contra el `Evento` que el `Comprador` no supere 4 boletas acumuladas (reservas vigentes + boletas pagadas) ni aplique más de 1 boleta con descuento en ese evento. Vence exactamente 10 minutos después de `fechaCreacion` (`ADR-005`). |
| Pago | Intento o transacción de cobro asociada a una reserva | referenciaExterna, pasarelaId, montoCOP, estado, fechaRegistro | Una reserva no admite dos pagos simultáneos en estado `pendiente` (`EAC-06`, `RN-05`). Conserva `pasarelaId` y `referenciaExterna` para reembolsar por el mismo medio original (`S-09`, `ADR-006`). |
| Boleta | Comprobante individual de entrada generado tras pago aprobado | codigoUnico, precioPagadoCOP, esTarifaPreferencial, estado | Se emite una por cada cupo de la reserva pagada (`CU-05`, `CU-06`). `codigoUnico` es aleatorio y no consecutivo para evitar falsificación (`RT-09`, `EAC-04`, `PA-07`). |

**Nota sobre `Organizador`:** según `S-04` y `vision.md` (alcance), el MVP opera con un único rol administrativo precargado en el script de demostración (`RT-08`) sin cuentas ni permisos multi-organizador; por ello `Organizador` actúa como actor del sistema (`contexto.md`, `CU-01`, `CU-02`, `CU-08`, `CU-09`) y no requiere una entidad propia con ciclo de vida o reglas de negocio dentro del modelo de dominio.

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
| reembolsado | Devolución solicitada por pago tardío sin cupo o posterior al inicio del evento (`CU-06`) o por cancelación del evento (`CU-09`) | (final) |

*Nota sobre confirmación tardía y eventos cancelados (`CU-06`, `CU-09`):* cuando la pasarela confirma un pago `pendiente` y ya no hay cupo, se superó `horaInicio` o el evento fue `cancelado`, nunca se emiten boletas: el pago transiciona **`pendiente → aprobado → reembolsado`** mediante reembolso automático sobre el mismo `pasarelaId` (`OB-05`, `S-09`) y se notifica al comprador. Si la reserva ya estaba `cancelada` por cancelación del evento, conserva su estado `cancelada` (no se sobreescribe como `vencida`, evitando mezclar dos motivos distintos de cierre).

**Ciclo de vida de la Boleta:**

| Estado | Significado | Transiciones válidas |
|---|---|---|
| emitida | Boleta válida generada al aprobarse el pago de la reserva (`CU-05`, `CU-06`) | anulada |
| anulada | Boleta invalidada tras la cancelación del evento y reembolso del pago asociado (`CU-09`) | (final) |

## 3. Justificación

- `CU-01` a `CU-09` y `RN-02`: originan las seis entidades centrales (`Evento`, `Localidad`, `Comprador`, `Reserva`, `Pago`, `Boleta`) y sus invariantes en pesos colombianos (COP).
- `OB-02`, `EAC-02`, `PA-06` y `ADR-005`: la relación entre `Localidad` y `Reserva` con marca `expiraEn` permite calcular el cupo disponible sin sobreventa.
- `OB-04`, `EAC-05`, `S-02` y `ADR-006`: `tipoPublico` consultado en el SIA y `esTarifaPreferencial` en `Boleta` aseguran que el 50 % (estudiante o ambos) o 30 % (egresado) se aplique a **máximo una boleta por comprador y evento**.
- `OB-05`, `EAC-06`, `RN-05`, `S-09` y `ADR-006`: separar `Pago` de `Reserva` y guardar `pasarelaId` evita cobros duplicados mientras hay un pago `pendiente` y garantiza reembolsos íntegros por el mismo proveedor.
- `RN-04` y `S-10`: `Comprador` almacena únicamente `documento`, `correo`, `celular` y la marca `consentimientoDatos` exigida por la Ley 1581 de 2012.
- `RT-09`, `EAC-04` y `PA-07`: `Boleta` persiste el `codigoUnico` no predecible a partir del cual se renderiza el QR.

## 4. Comportamiento

Las transiciones de estado en las entidades ocurren en los escenarios diagramados:
- [cu01-registrar-evento.puml](../diagramas/secuencias/cu01-registrar-evento.puml) y [cu02-publicar-evento.puml](../diagramas/secuencias/cu02-publicar-evento.puml): crean `Evento` en estado `borrador` con sus `Localidad` y luego lo pasan a `publicado` congelando localidades.
- [cu03-consultar-cartelera.puml](../diagramas/secuencias/cu03-consultar-cartelera.puml): calcula el cupo disponible descontando `Boleta` (`emitida`) y `Reserva` (`vigente` con `expiraEn > ahora`).
- [cu04-reservar-boletas.puml](../diagramas/secuencias/cu04-reservar-boletas.puml): registra o actualiza `Comprador` (con `consentimientoDatos`) y crea `Reserva` en estado `vigente` con `expiraEn = ahora + 10 min`, validando el límite de 4 boletas y 1 descuento por evento.
- [cu05-pagar-reserva.puml](../diagramas/secuencias/cu05-pagar-reserva.puml): registra `Pago` (`pendiente` → `aprobado` / `rechazado`), pasa `Reserva` a `pagada` y emite las `Boleta` en estado `emitida`.
- [cu06-confirmar-pago-tardio.puml](../diagramas/secuencias/cu06-confirmar-pago-tardio.puml): evalúa estado del `Evento`, cupo y `horaInicio` para confirmar `Reserva` (`pagada`) y emitir `Boleta`, o pasar `Pago` (`pendiente → aprobado → reembolsado`) respetando `Reserva="cancelada"` si el evento se canceló.
- [cu07-consultar-reserva-y-boletas.puml](../diagramas/secuencias/cu07-consultar-reserva-y-boletas.puml): verifica `Comprador` (`documento` + código/correo) y proyecta `Reserva` y `Boleta` con QR.
- [cu09-cancelar-evento.puml](../diagramas/secuencias/cu09-cancelar-evento.puml): lleva `Evento` a `cancelado`, pasa `Reserva` a `cancelada`, `Boleta` a `anulada` y reembolsa cada `Pago` aprobado (`reembolsado`).

## 5. Vistas relacionadas

- [Desarrollo](03-desarrollo.md): estas entidades viven en `nucleo/dominio/` y los casos de uso operan sobre ellas sin dependencias externas (`RT-02`).
- [Procesos](02-procesos.md): se persisten en PostgreSQL con integridad referencial y bloqueos por fila (`ADR-004`, `ADR-005`).

## Diferencia con el diagrama de clases del diseño

El modelo de dominio muestra los conceptos del negocio con atributos clave, sin tipos de datos de TypeScript ni métodos, comprensible tanto para el organizador como para el docente evaluador. El diagrama de clases del diseño corresponde a la implementación en `nucleo/` e incluye firmas, tipos estrictos, casos de uso y las interfaces de `nucleo/puertos/`.
