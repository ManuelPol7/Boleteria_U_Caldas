# Drivers — Sistema de boletería para los eventos culturales de la universidad

> Catálogo de casos de uso, escenarios de atributos de calidad, restricciones y preocupaciones arquitectónicas. Versión 0.1 — Semana 0.

## 1. Catálogo de casos de uso

| ID | Caso de uso | Actor | Descripción breve | Se especifica en |
|---|---|---|---|---|
| CU-01 | Registrar evento en borrador | Organizador | Crear un evento (nombre, fecha, hora de inicio, lugar) con una o varias localidades (aforo y precio en COP) en un solo paso (`S-06`). | *(pendiente)* |
| CU-02 | Publicar evento | Organizador | Mover un evento de borrador a publicado: aparece en la cartelera y habilita reservas. Tras publicar, sus localidades no se modifican. | *(pendiente)* |
| CU-03 | Consultar cartelera | Comprador | Ver los eventos publicados, sus localidades, precios y cupo disponible. | *(pendiente)* |
| CU-04 | Reservar boletas | Comprador | Identificarse sin contraseña (`documento`, `correo`, `celular` y aceptación Ley 1581 `S-10`), elegir un evento vigente antes de su hora de inicio y una localidad, y reservar de 1 a 4 boletas (máximo 4 por evento). Consulta el SIA para aplicar descuento (50 % estudiante, 30 % egresado, mayor si es ambos) sobre máximo 1 boleta por evento. El cupo se aparta 10 minutos. | *(pendiente)* |
| CU-05 | Pagar una reserva | Comprador | Iniciar el pago de una reserva vigente antes del inicio del evento con la pasarela configurada. El resultado es `aprobado` (emite boletas con código aleatorio no consecutivo y QR, y notifica por mensajería), `rechazado` (la reserva sigue vigente para reintentar dentro de los 10 minutos) o `pendiente` (bloquea nuevos intentos de pago en esa reserva hasta recibir respuesta, mientras el plazo de 10 minutos sigue corriendo). | *(pendiente)* |
| CU-06 | Procesar confirmación asíncrona de pago | Pasarela de pago (sistema externo) | Procesar la respuesta asíncrona de un pago `pendiente`: si llega con la reserva vigente y antes del inicio del evento, aprueba (emite boletas y notifica) o rechaza (desbloquea el reintento); si llega vencida la reserva, confirma solo si aún hay cupo y el evento no ha iniciado, o reembolsa automáticamente por el mismo medio (`S-09`) y notifica si no hay cupo o el evento ya inició. | *(pendiente)* |
| CU-07 | Consultar reserva y boletas | Comprador | Consultar en la interfaz web el estado de su reserva ingresando `documento` y código de reserva o correo (`S-08`), permitiendo reintentar un pago rechazado dentro del plazo y visualizar sus boletas emitidas con QR (además de haberlas recibido por mensajería). | *(pendiente)* |
| CU-08 | Consultar eventos, cupo y reservas | Organizador | Listar en administración los eventos (`borrador`, `publicado`, `cancelado`) y ver, por localidad, el aforo, las boletas pagadas y las reservas vigentes. | *(pendiente)* |
| CU-09 | Cancelar un evento | Organizador | Retirar el evento de la cartelera, anular sus reservas vigentes, reembolsar las boletas pagadas por el mismo medio de pago (`S-09`) y notificar a cada comprador. | *(pendiente)* |

La columna "Se especifica en" se completa con la carpeta `specs/NNN-nombre/` cuando el caso de uso entra a una iteración (ver matriz de priorización, sección 6).

**Nota:** el cierre de venta (desde la hora de inicio del evento no se aceptan reservas ni pagos nuevos) no es un caso de uso con actor propio — es una regla que se verifica dentro de CU-04, CU-05 y CU-06. Se documenta como PA-04 (sección 5) porque depende directamente del reloj como puerto (RT-05).

## 2. Casos de uso primarios (justificación)

Son primarios los que forman, de punta a punta, el único recorrido que demuestra las exigencias arquitectónicas del proyecto (RN-02: el sistema debe ser funcional de principio a fin):

- **CU-01, CU-02, CU-03** — sin un evento publicado y visible en la cartelera no hay nada que reservar ni que pagar; son el requisito de arranque de cualquier demostración.
- **CU-04, CU-05, CU-06** — son el corazón del sistema: concentran el control de cupo (OB-02), la consulta de tarifas al SIA (OB-04), los puertos intercambiables de pasarela y mensajería (OB-03, RT-02/RT-03) y el puerto de tiempo (RT-05). Son también los de mayor riesgo técnico (R-01, R-04 de la visión).
- **CU-07** — cierra el recorrido del comprador en la interfaz web (RT-06, S-08): le permite verificar el estado de su reserva, reintentar pagos rechazados y acceder a sus boletas con QR protegiendo sus datos personales (RN-04).

**Secundarios:** CU-08 (consulta administrativa detallada; no bloquea la demostración de los puertos del núcleo) y CU-09 (cancelación; reutiliza los mismos puertos de reembolso y mensajería que ya exigen CU-05 y CU-06, por lo que su dificultad baja una vez esos puertos existen).

## 3. Escenarios de atributos de calidad (EAC)

| ID | Atributo | Escenario (estímulo → respuesta) | Prioridad | Relacionado con |
|---|---|---|---|---|
| EAC-01 | Modificabilidad | Dado el sistema operando con un adaptador de pasarela de pago y uno de mensajería, cuando el gerente de soporte cambia por configuración cualquiera de los dos hacia otro adaptador, entonces el sistema procesa pagos, reembolsos y notificaciones con el nuevo proveedor sin ningún cambio en el dominio ni en los casos de uso. | Alta | OB-03, RT-02, RT-03 |
| EAC-02 | Confiabilidad (consistencia) | Dadas varias solicitudes de reserva concurrentes sobre una misma localidad con cupo C, cuando se procesan al mismo tiempo, entonces el sistema acepta como máximo C boletas reservadas en total, sin superar el aforo. | Alta | OB-02, R-01 |
| EAC-03 | Testabilidad / operabilidad | Dada una reserva con plazo de 10 minutos, cuando el reloj controlable se adelanta más de 10 minutos, entonces la reserva vence y el cupo se libera, verificable sin esperar el tiempo real. | Alta | RT-05 |
| EAC-04 | Seguridad | Dada una boleta emitida, cuando se genera su código, entonces el código es único, aleatorio y no es predecible a partir de boletas anteriores (no consecutivo). | Media | RT-09 |
| EAC-05 | Interoperabilidad | Dado un comprador registrado en el SIA simulado (incluso como estudiante y egresado a la vez), cuando reserva boletas, entonces el sistema consulta el SIA a través de su puerto, traduce la respuesta externa sin filtrar tipos del SIA al núcleo y aplica el descuento mayor (50 %) solo a 1 boleta. | Alta | OB-04, RT-02 |
| EAC-06 | Confiabilidad (dinero) | Dada una reserva con un pago pendiente, cuando el comprador intenta pagarla de nuevo antes de recibir la respuesta de la pasarela, entonces el sistema rechaza el segundo intento y evita el doble cobro. | Alta | OB-05, R-04 |

## 4. Restricciones

Las restricciones completas se formulan en `docs/vision.md` (sección 5). En la siguiente tabla se sintetiza el **impacto arquitectónico esperado** de cada una sobre el diseño:

| ID | Restricción (síntesis) | Tipo | Origen | Impacto arquitectónico esperado |
|---|---|---|---|---|
| RT-01 | Elegir y justificar estilo Hexagonal o Clean Architecture en un ADR comparativo. | Técnica | Docente | Obliga a estructurar el código en capas/anillos concéntricos explícitos y documentar la comparación frente a los drivers. |
| RT-02 | El núcleo no depende de frameworks, BD, web ni proveedores; solo usa puertos. | Técnica | Docente | Inversión de dependencias estricta: repositorios, pasarela, mensajería, SIA y reloj se definen como interfaces dentro del núcleo. |
| RT-03 | Cambiar o agregar pasarela o mensajería solo con adaptadores y configuración, sin tocar el núcleo. | Técnica | Docente / Universidad | Exige un módulo de composición (raíz de inyección) que lea variables de entorno/archivo de configuración al arrancar. |
| RT-04 | Persistencia en base de datos relacional justificada en ADR. | Técnica | Docente | Requiere diseño de esquema relacional con integridad referencial y transacciones ACID para proteger cupos y pagos. |
| RT-05 | El tiempo es un puerto con reloj del sistema y reloj controlable. | Técnica | Docente | Prohíbe llamadas directas al reloj del lenguaje (`Date.now()`, `LocalDateTime.now()`, etc.) dentro del núcleo; toda hora entra por puerto. |
| RT-06 | Interfaz web con pantallas para organizador y comprador (API sola no basta). | Técnica | Docente | Requiere contenedor/adaptador web con vistas funcionales para ambos actores conectadas a los puertos de entrada del núcleo. |
| RT-07 | Tecnologías de backend, frontend y BD justificadas en ADR frente a drivers. | Técnica | Docente | Cada tecnología debe responder a concurrencia, tipado de puertos, velocidad de entrega en 2 iteraciones y operabilidad. |
| RT-08 | Clean Code, SOLID, script de datos de demostración y README desde cero. | Técnica | Docente | Requiere script reproducible de semilla (organizador, eventos, SIA y compradores) desacoplado de la lógica de negocio. |
| RT-09 | Código de boleta único, aleatorio y no consecutivo con QR generado por el sistema. | Técnica | Universidad | Exige generador aleatorio seguro e infraestructura/librería de generación de imagen QR encapsulada detrás de un puerto o servicio. |
| RN-01 | Equipo de 5 integrantes con roles TSPi en Semana 0 + 2 iteraciones de 1 semana. | Negocio / Proceso | Docente | Limita la complejidad tecnológica y exige modularidad para trabajar en paralelo sin bloqueos entre integrantes. |
| RN-02 | Cumplimiento estricto de todas las reglas de negocio del enunciado (COP, 10 min, máx. 4 boletas, descuento en 1 boleta, reembolsos). | Negocio | Universidad | Concentra invariantes ricas en las entidades y casos de uso del núcleo, independientes de la interfaz web o la pasarela. |
| RN-03 | Desarrollo con SDD, GitHub Projects, PR revisados y decisiones arquitectónicas humanas. | Negocio / Proceso | Docente | Impone trazabilidad directa entre componentes de la vista de desarrollo, ADR, planes (`plan.md`) y tareas de implementación. |
| RN-04 | Ley 1581 de 2012 y Decreto 1377 de 2013 (Protección de Datos Personales). | Negocio / Legal | Normativa colombiana | Minimización de datos (`documento`, `correo`, `celular`), registro de autorización (`S-10`) y control de acceso en consultas sin contraseña (`S-08`). |
| RN-05 | Ley 1480 de 2011 (Estatuto del Consumidor) y Ley 527 de 1999 (Comercio Electrónico). | Negocio / Legal | Normativa colombiana | Transparencia de precios en COP antes del cobro, idempotencia/bloqueo ante pagos pendientes y trazabilidad del medio de pago para reembolsos (`S-09`). |

## 5. Preocupaciones arquitectónicas (PA)

| ID | Preocupación | Qué hay que decidir | Por qué importa en este sistema |
|---|---|---|---|
| PA-01 | Estilo arquitectónico del núcleo | Elegir entre Arquitectura Hexagonal (Puertos y Adaptadores) y Clean Architecture, definiendo la organización de carpetas y fronteras del núcleo (`RT-01`, `RT-02`). | Una frontera ambigua facilita que detalles de web, ORM o pasarelas contaminen las reglas de negocio (`R-02`, `R-05`). |
| PA-02 | Persistencia relacional y mapeo de datos | Elegir el motor relacional (`RT-04`) y cómo mapear entidades del dominio a tablas sin acoplar el núcleo a anotaciones o modelos de un ORM. | Sostiene la durabilidad de eventos, reservas, pagos y boletas respetando la regla de dependencia (`RT-02`). |
| PA-03 | Contratos de integración con externos intercambiables | Diseñar la firma exacta de los puertos de salida (pasarela de pago, mensajería y SIA), el flujo de confirmación asíncrona y cómo registrar el medio de pago original para reembolsos (`S-09`). | Si el contrato refleja un proveedor particular, cambiar de pasarela o mensajería obligaría a modificar el núcleo (`OB-03`, `EAC-01`). |
| PA-04 | El tiempo como puerto y evaluación de vencimientos | Definir el puerto de reloj (`RT-05`), cómo exponer el ajuste del reloj controlable en demostración (`S-03`) y si el vencimiento de reservas de 10 minutos se evalúa al consultar/operar o mediante proceso periódico. | Afecta directamente el cálculo de cupo disponible, los pagos tardíos y el cierre de venta en `CU-03`, `CU-04`, `CU-05` y `CU-06` (`EAC-03`). |
| PA-05 | Composición e inyección de adaptadores por configuración | Definir dónde y cómo el sistema lee la configuración al arrancar para instanciar e inyectar los adaptadores activos (pasarela A/B, mensajería, SIA, reloj real/controlable). | Garantiza que el gerente de soporte cambie de proveedor o reloj sin editar archivos de código fuente (`RT-03`, `EAC-01`). |
| PA-06 | Control de concurrencia sobre el cupo y pagos | Elegir la estrategia transaccional en la base de datos relacional (bloqueo pesimista, bloqueo optimista o nivel de aislamiento) para reservar cupo, confirmar pagos tardíos e impedir doble cobro. | Sin control atómico, dos reservas simultáneas o un reintento concurrente provocan sobreventa o doble cobro (`EAC-02`, `EAC-06`, `R-01`, `R-04`). |
| PA-07 | Generación de boletas seguras (QR) y privacidad sin contraseña | Definir cómo generar códigos únicos aleatorios no consecutivos e imágenes QR (`RT-09`), y qué combinación de datos exigir en consultas web sin exponer información personal de terceros (`RN-04`, `S-08`). | Evita la falsificación de boletas y protege el hábeas data de los compradores al no existir cuentas con contraseña (`EAC-04`, `R-07`). |

## 6. Matriz de priorización

| | Baja dificultad | Alta dificultad |
|---|---|---|
| **Alta importancia** | **Hacer ya:** CU-01, CU-02, CU-03, CU-07, CU-09, EAC-04, EAC-05, PA-01, PA-02, PA-05, PA-07 | **Atender primero:** CU-04, CU-05, CU-06, EAC-01, EAC-02, EAC-03, EAC-06, PA-03, PA-04, PA-06 |
| **Baja importancia** | **Si sobra tiempo:** CU-08 | **Cuestionar:** *(ninguno: toda la funcionalidad requerida sostiene directamente alguna exigencia arquitectónica)* |

**Recorrido de validación:** CU-01 → CU-02 → CU-03 → CU-04 → CU-05 → CU-06 → CU-07 cubre, en orden, el único flujo de principio a fin que el docente puede pedir ver en la demostración.
