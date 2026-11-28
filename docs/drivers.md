# Drivers — Sistema de boletería para los eventos culturales de la universidad

> Catálogo de casos de uso, escenarios de atributos de calidad, restricciones y preocupaciones arquitectónicas. Versión 0.1 — Semana 0.

## 1. Catálogo de casos de uso

| ID | Caso de uso | Actor | Descripción breve | Se especifica en |
|---|---|---|---|---|
| CU-01 | Registrar evento en borrador | Organizador | Crear un evento (nombre, fecha, hora de inicio, lugar) con una o varias localidades (aforo y precio en COP). | *(pendiente)* |
| CU-02 | Publicar evento | Organizador | Mover un evento de borrador a publicado: aparece en la cartelera y habilita reservas. Tras publicar, sus localidades no se modifican. | *(pendiente)* |
| CU-03 | Consultar cartelera | Comprador | Ver los eventos publicados, sus localidades, precios y cupo disponible. | *(pendiente)* |
| CU-04 | Reservar boletas | Comprador | Elegir un evento y una localidad, y reservar de 1 a 4 boletas (respetando el máximo de 4 por evento). El cupo se aparta 10 minutos. | *(pendiente)* |
| CU-05 | Pagar una reserva | Comprador | Iniciar el pago de una reserva vigente con la pasarela configurada. El resultado es aprobado, rechazado o pendiente. | *(pendiente)* |
| CU-06 | Confirmar pago tardío | Pasarela de pago (sistema externo) | Procesar una confirmación de pago que llega después de vencida la reserva o tras iniciado el evento: confirma si hay cupo, o reembolsa y notifica si no lo hay o el evento ya inició. | *(pendiente)* |
| CU-07 | Recibir boletas | Comprador (vía mensajería) | Al confirmarse un pago, emitir una boleta por cada cupo reservado (código único, aleatorio, no consecutivo, con QR) y notificar al comprador. | *(pendiente)* |
| CU-08 | Consultar cupo y reservas de un evento | Organizador | Ver, por localidad, el aforo, las boletas pagadas y las reservas vigentes de un evento. | *(pendiente)* |
| CU-09 | Cancelar un evento | Organizador | Anular las reservas vigentes, reembolsar las boletas pagadas por el mismo medio de pago, notificar a cada comprador y retirar el evento de la cartelera. | *(pendiente)* |

La columna "Se especifica en" se completa con la carpeta `specs/NNN-nombre/` cuando el caso de uso entra a una iteración (ver matriz de priorización, sección 6).

**Nota:** el cierre de venta (desde la hora de inicio del evento no se aceptan reservas ni pagos nuevos) no es un caso de uso con actor propio — es una regla que se verifica dentro de CU-04, CU-05 y CU-06. Se documenta como PA-04 (sección 5) porque depende directamente del reloj como puerto (RT-05).

## 2. Casos de uso primarios (justificación)

Son primarios los que forman, de punta a punta, el único recorrido que demuestra las exigencias arquitectónicas del proyecto (RN-02: el sistema debe ser funcional de principio a fin):

- **CU-01, CU-02, CU-03** — sin un evento publicado y visible en la cartelera no hay nada que reservar ni que pagar; son el requisito de arranque de cualquier demostración.
- **CU-04, CU-05, CU-06** — son el corazón del sistema: concentran el control de cupo (OB-02), el puerto de pago intercambiable (OB-03, RT-02/RT-03) y el puerto de tiempo (RT-05). Son también los de mayor riesgo técnico (R-01, R-04 de la visión).
- **CU-07** — cierra el recorrido principal: sin boleta entregada, el comprador no recibió lo que pagó.

**Secundarios:** CU-08 (consulta administrativa; no bloquea la demostración de la arquitectura) y CU-09 (cancelación; reutiliza el mismo puerto de reembolso que ya exige CU-06, por lo que su dificultad baja una vez ese puerto existe).

## 3. Escenarios de atributos de calidad (EAC)

| ID | Atributo | Escenario (estímulo → respuesta) | Prioridad | Relacionado con |
|---|---|---|---|---|
| EAC-01 | Modificabilidad | Dado el sistema operando con un adaptador de pasarela, cuando el gerente de soporte cambia la configuración al adaptador de otra pasarela, entonces el sistema procesa pagos con la nueva pasarela sin ningún cambio en el dominio ni en los casos de uso. | Alta | OB-03, RT-02, RT-03 |
| EAC-02 | Confiabilidad (consistencia) | Dadas varias solicitudes de reserva concurrentes sobre una misma localidad con cupo C, cuando se procesan al mismo tiempo, entonces el sistema acepta como máximo C boletas reservadas en total, sin superar el aforo. | Alta | OB-02, R-01 |
| EAC-03 | Testabilidad / operabilidad | Dada una reserva con plazo de 10 minutos, cuando el reloj controlable se adelanta más de 10 minutos, entonces la reserva vence y el cupo se libera, verificable sin esperar el tiempo real. | Alta | RT-05 |
| EAC-04 | Seguridad | Dada una boleta emitida, cuando se genera su código, entonces el código es único, aleatorio y no es predecible a partir de boletas anteriores (no consecutivo). | Media | RT-09 |
| EAC-05 | Interoperabilidad | Dado un comprador registrado en el SIA simulado como estudiante y egresado a la vez, cuando reserva una boleta para sí mismo, entonces el sistema aplica el 50 % de descuento (el mayor) solo a esa boleta. | Alta | OB-04 |
| EAC-06 | Confiabilidad (dinero) | Dada una reserva con un pago pendiente, cuando el comprador intenta pagarla de nuevo antes de recibir la respuesta de la pasarela, entonces el sistema rechaza el segundo intento y evita el doble cobro. | Alta | OB-05, R-04 |

## 4. Restricciones

Documentadas por completo en `vision.md` (secciones 5). Para trazabilidad, los ID vigentes son:

- **Técnicas (origen docente):** RT-01 a RT-09.
- **De proceso y producto:** RN-01 a RN-04.

Ningún driver nuevo se agrega aquí: la matriz de priorización (sección 6) referencia estos mismos ID.

## 5. Preocupaciones arquitectónicas (PA)

| ID | Preocupación | Cómo se resuelve | Dónde se ve |
|---|---|---|---|
| PA-01 | Estilo arquitectónico del núcleo | Se decide en ADR, comparando hexagonal y Clean Architecture frente a los drivers (RT-01). | ADR de estilo arquitectónico; Vista de desarrollo. |
| PA-02 | Persistencia | Motor de base de datos relacional, elegido y justificado en ADR (RT-04). | ADR de persistencia; Vista de desarrollo. |
| PA-03 | Integración con sistemas externos intercambiables | Pasarela de pago, SIA y servicio de mensajería se conectan solo por puertos propios del dominio; cada uno tiene al menos un adaptador simulado. | ADR de integración; Vista de desarrollo; Vista de procesos. |
| PA-04 | El tiempo como puerto | Reloj del sistema y reloj controlable, usados por CU-04, CU-05 y CU-06 para el vencimiento de reservas y el cierre de venta. | Vista de desarrollo; secuencias de CU-04/05/06. |
| PA-05 | Trazabilidad SDD | Cada caso de uso construido tiene su carpeta `specs/NNN-nombre/` con spec.md, plan.md, tasks.md y validacion.md, con los mismos ID en issues y commits. | `specs/`; tablero de GitHub Projects. |
| PA-06 | Control de concurrencia sobre el cupo | Se decide en ADR (nivel de aislamiento de transacciones, bloqueo optimista/pesimista o restricción única en la base de datos relacional) que garantice que dos reservas simultáneas nunca superen el aforo. | ADR de concurrencia; Vista de desarrollo; secuencia de CU-04. |

## 6. Matriz de priorización

| | Baja dificultad | Alta dificultad |
|---|---|---|
| **Alta importancia** | **Hacer ya:** CU-01, CU-02, CU-03, CU-07, CU-09, EAC-04, EAC-05, PA-01, PA-02, PA-05 | **Atender primero:** CU-04, CU-05, CU-06, EAC-01, EAC-02, EAC-03, EAC-06, PA-03, PA-04, PA-06 |
| **Baja importancia** | **Si sobra tiempo:** CU-08 | **Cuestionar:** *(ninguno: toda la funcionalidad requerida sostiene directamente alguna exigencia arquitectónica)* |

**Recorrido de validación:** CU-01 → CU-02 → CU-03 → CU-04 → CU-05 → CU-06 → CU-07 cubre, en orden, el único flujo de principio a fin que el docente puede pedir ver en la demostración.
