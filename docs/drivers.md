# Drivers — Sistema de boletería para los eventos culturales de la universidad

> Catálogo de casos de uso, escenarios de atributos de calidad, restricciones, preocupaciones arquitectónicas, matriz de priorización y escenarios (+1). Versión 0.2 — Inicio Iteración 1.

## 1. Catálogo de casos de uso

| ID | Caso de uso | Actor | ¿Primario? | Descripción breve | Se especifica en |
|---|---|---|---|---|---|
| **CU-01** | Registrar evento en borrador | Organizador | Sí | Crear un evento (nombre, fecha, hora de inicio, lugar) con una o varias localidades (aforo y precio en COP) en un solo paso (`S-06`). | *(pendiente)* |
| **CU-02** | Publicar evento | Organizador | Sí | Mover un evento de borrador a publicado: aparece en la cartelera y habilita reservas. Tras publicar, sus localidades no se modifican. | *(pendiente)* |
| **CU-03** | Consultar cartelera | Comprador | Sí | Ver los eventos publicados, sus localidades, precios y cupo disponible. | *(pendiente)* |
| **CU-04** | Reservar boletas | Comprador | Sí | Identificarse sin contraseña (`documento`, `correo`, `celular` y aceptación Ley 1581 `S-10`), elegir un evento vigente antes de su hora de inicio y una localidad, y reservar de 1 a 4 boletas (máximo 4 por evento). Consulta el SIA para aplicar descuento (50 % estudiante, 30 % egresado, mayor si es ambos) sobre máximo 1 boleta por evento. El cupo se aparta 10 minutos. | *(pendiente)* |
| **CU-05** | Pagar una reserva | Comprador | Sí | Iniciar el pago de una reserva vigente antes del inicio del evento con la pasarela configurada. El resultado es `aprobado` (emite boletas con código aleatorio no consecutivo y QR, y notifica por mensajería), `rechazado` (la reserva sigue vigente para reintentar dentro de los 10 minutos) o `pendiente` (bloquea nuevos intentos de pago en esa reserva hasta recibir respuesta, mientras el plazo de 10 minutos sigue corriendo). | *(pendiente)* |
| **CU-06** | Confirmar pago tardío | Pasarela de pago (sistema externo) | Sí | Procesar la confirmación de un pago `pendiente`: si llega con el evento `publicado`, antes del inicio y con reserva vigente, aprueba (emite boletas y notifica) o rechaza (desbloquea reintento); si llega vencida la reserva, confirma solo si aún hay cupo y el evento sigue `publicado` antes de iniciar; si no hay cupo, el evento ya inició o el evento fue `cancelado`, reembolsa automáticamente por el mismo medio (`S-09`) y notifica (conservando el estado `cancelada` si el evento fue cancelado). | *(pendiente)* |
| **CU-07** | Consultar reserva y boletas | Comprador | Sí | Consultar en la interfaz web el estado de su reserva ingresando `documento` y código de reserva o correo (`S-08`), permitiendo reintentar un pago rechazado dentro del plazo y visualizar sus boletas emitidas con QR (además de haberlas recibido por mensajería). | *(pendiente)* |
| **CU-08** | Consultar eventos, cupo y reservas | Organizador | No | Listar en administración los eventos (`borrador`, `publicado`, `cancelado`) y ver, por localidad, el aforo, las boletas pagadas y las reservas vigentes. | *(pendiente)* |
| **CU-09** | Cancelar un evento | Organizador | No | Retirar el evento de la cartelera, anular sus reservas vigentes, reembolsar las boletas pagadas por el mismo medio de pago (`S-09`) y notificar a cada comprador. | *(pendiente)* |

La columna "Se especifica en" se completa con la carpeta `specs/NNN-nombre/` cuando el caso de uso entra a una iteración (ver matriz de priorización, sección 6).

**Nota:** el cierre de venta (desde la hora de inicio del evento no se aceptan reservas ni pagos nuevos) no es un caso de uso con actor propio — es una regla que se verifica dentro de CU-04, CU-05 y CU-06. Se documenta como PA-04 (sección 5) porque depende directamente del reloj como puerto (RT-05).

## 2. Casos de uso primarios (justificación)

Son primarios los que forman, de punta a punta, el único recorrido que demuestra las exigencias arquitectónicas del proyecto (RN-02: el sistema debe ser funcional de principio a fin):

- **CU-01, CU-02, CU-03** — sin un evento publicado y visible en la cartelera no hay nada que reservar ni que pagar; son el requisito de arranque de cualquier demostración.
- **CU-04, CU-05, CU-06** — son el corazón del sistema: concentran el control de cupo (OB-02), la consulta de tarifas al SIA (OB-04), los puertos intercambiables de pasarela y mensajería (OB-03, RT-02/RT-03) y el puerto de tiempo (RT-05). Son también los de mayor riesgo técnico (R-01, R-04 de la visión).
- **CU-07** — cierra el recorrido del comprador en la interfaz web (RT-06, S-08): le permite verificar el estado de su reserva, reintentar pagos rechazados y acceder a sus boletas con QR protegiendo sus datos personales (RN-04).

**Secundarios:** CU-08 (consulta administrativa detallada; no bloquea la demostración de los puertos del núcleo) y CU-09 (cancelación; reutiliza los mismos puertos de reembolso y mensajería que ya exigen CU-05 y CU-06, por lo que su dificultad baja una vez esos puertos existen).

## 3. Escenarios de atributos de calidad (EAC)

### EAC-01: Mantenibilidad (modificabilidad)

| Parte | Pregunta | Contenido |
|---|---|---|
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | Gerente de soporte o evaluador durante la demostración |
| **2. Estímulo** | ¿Qué ocurre? | Cambia la pasarela de pago activa (`PASARELA_ACTIVA`) o el adaptador de mensajería (`MENSAJERIA_ACTIVA`) |
| **3. Artefacto** | ¿Sobre qué parte? | El núcleo hexagonal (`nucleo/`), la composición (`configuracion/`) y los adaptadores de salida (`adaptadores/salida/`) |
| **4. Entorno** | ¿En qué condiciones? | Operación normal del sistema, entre sesiones o mediante reinicio del servidor local |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Ensambla el nuevo adaptador al arrancar y procesa cobros, reembolsos y notificaciones sin modificar el dominio ni los casos de uso |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **0 archivos modificados dentro de `nucleo/` en el historial de Git; el cambio se aplica editando únicamente `.env` y reiniciando el servicio en menos de 5 minutos** |

**Escenario redactado.** Cuando el gerente de soporte cambia por configuración la pasarela de pago o el servicio de mensajería activos, el sistema ensambla el nuevo adaptador desde `.env` y continúa procesando cobros, reembolsos y notificaciones con **0 archivos modificados dentro de `nucleo/`** en el historial de Git, completando el cambio en menos de 5 minutos.

**Traza:** OB-03, RT-02, RT-03, PA-03, PA-05, CU-05, CU-06, CU-09

### EAC-02: Fiabilidad (ausencia de fallos e integridad de cupo)

| Parte | Pregunta | Contenido |
|---|---|---|
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | Múltiples compradores simultáneos o confirmaciones tardías |
| **2. Estímulo** | ¿Qué ocurre? | Envían solicitudes concurrentes de reserva sobre una misma localidad con cupo disponible `C` |
| **3. Artefacto** | ¿Sobre qué parte? | El caso de uso de reserva (`CU-04`), confirmación tardía (`CU-06`) y el adaptador de persistencia en PostgreSQL |
| **4. Entorno** | ¿En qué condiciones? | Operación normal con hasta 20 peticiones concurrentes sobre las últimas localidades disponibles |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Serializa el acceso a la fila de la localidad mediante bloqueo transaccional, descuenta reservas vencidas y rechaza cualquier exceso sobre el aforo |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **0 boletas reservadas o vendidas por encima del aforo `C` en el 100 % de las ejecuciones concurrentes** |

**Escenario redactado.** Ante hasta 20 solicitudes simultáneas de reserva o confirmación tardía sobre una misma localidad con cupo `C`, el sistema serializa la verificación transaccional en PostgreSQL y garantiza **0 boletas reservadas o vendidas por encima del aforo `C` en el 100 % de las ejecuciones concurrentes**.

**Traza:** OB-02, RT-04, R-01, PA-06, CU-04, CU-06

### EAC-03: Mantenibilidad (capacidad de prueba)

| Parte | Pregunta | Contenido |
|---|---|---|
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | Evaluador o integrante del equipo durante la validación y demostración |
| **2. Estímulo** | ¿Qué ocurre? | Adelanta el reloj controlable más de 10 minutos respecto a la creación de una reserva o más allá de la hora de inicio del evento |
| **3. Artefacto** | ¿Sobre qué parte? | El puerto `PuertoReloj` y los casos de uso dependientes del tiempo (`CU-03`, `CU-04`, `CU-05`, `CU-06`) |
| **4. Entorno** | ¿En qué condiciones? | Modo demostración con `MODO_RELOJ=controlable` |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Evalúa el vencimiento de reservas y el cierre de ventas usando el tiempo del puerto sin depender de temporizadores reales |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **0 segundos de espera en tiempo real; el 100 % de las reservas con `expiraEn <= reloj.ahora()` liberan su cupo y los eventos iniciados rechazan reservas y pagos de inmediato** |

**Escenario redactado.** Con el reloj controlable activo en demostración, al adelantar el tiempo más allá de 10 minutos o de la hora de inicio del evento, el sistema libera el cupo de las reservas expiradas y bloquea nuevas operaciones con **0 segundos de espera en tiempo real en el 100 % de los casos**.

**Traza:** RT-05, RN-02, PA-04, CU-04, CU-05, CU-06

### EAC-04: Seguridad (autenticidad e integridad)

| Parte | Pregunta | Contenido |
|---|---|---|
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | Comprador o atacante que intenta predecir o falsificar códigos de boleta |
| **2. Estímulo** | ¿Qué ocurre? | Se emiten múltiples boletas tras confirmar pagos aprobados o se consultan boletas existentes |
| **3. Artefacto** | ¿Sobre qué parte? | El generador de códigos y QR (`PuertoGeneradorCodigo`, `PuertoGeneradorQR`) y la entidad `Boleta` |
| **4. Entorno** | ¿En qué condiciones? | Operación normal al emitir boletas en `CU-05` y `CU-06` o consultarlas en `CU-07` |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Genera identificadores criptográficos aleatorios no consecutivos, valida unicidad en PostgreSQL y produce su imagen QR |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **0 códigos repetidos ni consecutivos en el 100 % de las boletas emitidas (mínimo 128 bits de entropía criptográfica) y 100 % de boletas con imagen QR generada de forma determinista** |

**Escenario redactado.** Cada boleta emitida tras un pago aprobado recibe un código único generado criptográficamente y su imagen QR determinista, verificando **0 códigos repetidos ni consecutivos en el 100 % de las emisiones (mínimo 128 bits de entropía)** y **100 % de boletas con QR disponible**.

**Traza:** RT-09, RN-04, PA-07, CU-05, CU-06, CU-07

### EAC-05: Compatibilidad (interoperabilidad)

| Parte | Pregunta | Contenido |
|---|---|---|
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | Comprador registrado en el SIA simulado (estudiante, egresado, ambos o externo) |
| **2. Estímulo** | ¿Qué ocurre? | Solicita reservar entre 1 y 4 boletas para un evento |
| **3. Artefacto** | ¿Sobre qué parte? | El puerto `PuertoSIA`, su adaptador simulado y el caso de uso `CU-04` |
| **4. Entorno** | ¿En qué condiciones? | Operación normal del sistema con el SIA simulado cargado |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Consulta el documento a través de `PuertoSIA`, traduce la respuesta a tipos del dominio y aplica el descuento mayor solo a la boleta del titular |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **0 tipos o esquemas del SIA importados en `nucleo/`; 100 % de los descuentos (50 % estudiante o ambos, 30 % egresado) aplicados exactamente a máximo 1 boleta por comprador y evento** |

**Escenario redactado.** Cuando un comprador (incluyendo quien posee doble vínculo de estudiante y egresado) reserva boletas, el sistema consulta el SIA mediante `PuertoSIA` manteniendo **0 tipos externos importados en `nucleo/`** y aplica el descuento mayor (**50 %** o **30 %**) exactamente a **máximo 1 boleta por comprador y evento en el 100 % de los casos**.

**Traza:** OB-04, RT-02, S-02, PA-03, CU-04

### EAC-06: Fiabilidad (ausencia de fallos en cobros)

| Parte | Pregunta | Contenido |
|---|---|---|
| **1. Fuente del estímulo** | ¿Quién o qué lo provoca? | Comprador que reintenta pagar una reserva con pago en curso |
| **2. Estímulo** | ¿Qué ocurre? | Envía una nueva solicitud de pago sobre una reserva cuyo pago previo está en estado `pendiente` |
| **3. Artefacto** | ¿Sobre qué parte? | El caso de uso de pago (`CU-05`) y el bloqueo transaccional de reserva en PostgreSQL |
| **4. Entorno** | ¿En qué condiciones? | Pago en espera de respuesta asíncrona de la pasarela dentro o fuera del plazo |
| **5. Respuesta** | ¿Qué debe hacer el sistema? | Bloquea la fila de la reserva, detecta el pago `pendiente` y rechaza el segundo intento hasta recibir confirmación |
| **6. Medida de respuesta** | ¿Cómo se verifica? | **100 % de los intentos de pago sobre una reserva con pago `pendiente` son rechazados; 0 cobros duplicados por reserva** |

**Escenario redactado.** Mientras una reserva tenga un pago en estado `pendiente`, cualquier intento adicional de cobro sobre esa misma reserva es bloqueado por transacción en PostgreSQL, logrando que **el 100 % de los intentos duplicados sean rechazados y existan 0 cobros duplicados por reserva**.

**Traza:** OB-05, RN-05, R-04, PA-06, CU-05, CU-06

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
| **Alta importancia** | **Hacer ya:** CU-01, CU-02, CU-03, CU-07, CU-09, EAC-04, EAC-05, RT-04, RT-06, RT-07, RT-08, RT-09, RN-01, RN-03, RN-04, RN-05, PA-01, PA-02, PA-05, PA-07 | **Atender primero:** CU-04, CU-05, CU-06, EAC-01, EAC-02, EAC-03, EAC-06, RT-01, RT-02, RT-03, RT-05, RN-02, PA-03, PA-04, PA-06 |
| **Baja importancia** | **Si sobra tiempo:** CU-08 | **Cuestionar:** *(ninguno: toda la funcionalidad requerida sostiene directamente alguna exigencia arquitectónica)* |

**Recorrido de validación:** CU-01 → CU-02 → CU-03 → CU-04 → CU-05 → CU-06 → CU-07 cubre, en orden, el único flujo de principio a fin que el docente puede pedir ver en la demostración.

## 7. Escenarios (+1)

Inventario de los escenarios de todos los casos de uso primarios (`CU-01` a `CU-07`) y de cancelación (`CU-09`) modelados con diagramas de secuencia UML en `docs/diagramas/secuencias/`:

| ID | Escenario | Caso de uso | Drivers y ADR cubiertos | Archivo |
|---|---|---|---|---|
| **ESC-01** | Registrar evento en borrador | CU-01 | RN-02, S-04, S-06, ADR-001, ADR-004 | [cu01-registrar-evento.puml](diagramas/secuencias/cu01-registrar-evento.puml) |
| **ESC-02** | Publicar evento e inmutabilizar localidades | CU-02 | RN-02, PA-04, ADR-001, ADR-005 | [cu02-publicar-evento.puml](diagramas/secuencias/cu02-publicar-evento.puml) |
| **ESC-03** | Consultar cartelera descontando reservas vencidas | CU-03 | EAC-03, RT-05, PA-04, ADR-005 | [cu03-consultar-cartelera.puml](diagramas/secuencias/cu03-consultar-cartelera.puml) |
| **ESC-04** | Reservar boletas | CU-04 | EAC-02, EAC-03, EAC-05, RN-04, ADR-005, ADR-006 | [cu04-reservar-boletas.puml](diagramas/secuencias/cu04-reservar-boletas.puml) |
| **ESC-05** | Pagar una reserva | CU-05 | EAC-01, EAC-04, EAC-06, ADR-005, ADR-006 | [cu05-pagar-reserva.puml](diagramas/secuencias/cu05-pagar-reserva.puml) |
| **ESC-06** | Confirmar pago tardío | CU-06 | EAC-01, EAC-02, EAC-03, OB-05, S-09, ADR-005, ADR-006 | [cu06-confirmar-pago-tardio.puml](diagramas/secuencias/cu06-confirmar-pago-tardio.puml) |
| **ESC-07** | Consultar reserva y boletas sin contraseña | CU-07 | EAC-04, RN-04, RT-09, S-08, ADR-004 | [cu07-consultar-reserva-y-boletas.puml](diagramas/secuencias/cu07-consultar-reserva-y-boletas.puml) |
| **ESC-08** | Cancelar un evento | CU-09 | EAC-01, OB-05, S-09, ADR-005, ADR-006 | [cu09-cancelar-evento.puml](diagramas/secuencias/cu09-cancelar-evento.puml) |

**Nota sobre cobertura:** El 100 % de los casos de uso primarios (`CU-01` a `CU-07`) más `CU-09` cuentan con diagrama de secuencia dedicado. Únicamente `CU-08` (consulta administrativa secundaria de eventos y aforos) consiste en una lectura directa agregada sobre PostgreSQL equivalente en estructura a `CU-03`, por lo que no requiere secuencia adicional.
