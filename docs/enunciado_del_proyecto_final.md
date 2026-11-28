# Proyecto final: decisiones de arquitectura aplicadas en equipo

**Universidad:** Universidad de Caldas  
**Nivel:** Universitario  
**Curso:** Arquitectura de Soluciones de Software  
**No. Guía:** Proyecto final  
**Docente:** Ph. D. Johnny Alexander Salazar Cardona  

---

## Sistema de boletería para los eventos culturales de la universidad

**Objetivo:** Diseñar y construir, en equipos de cinco personas y en dos iteraciones de una semana, un producto mínimo viable cuya arquitectura, elegida y justificada por el equipo, permita cambiar o integrar la pasarela de pago y el servicio de mensajería sin modificar el dominio ni los casos de uso, documentando las decisiones con visión, drivers, ADR y vistas, y construyéndolo con SDD, un agente de IA y un proceso de desarrollo en equipo con roles TSPi y GitHub Projects.

**Instrucciones del proyecto:** Equipos de 5 personas. Todos los integrantes desarrollan y cada uno asume un solo rol de TSPi. Si un equipo queda con menos de 5 integrantes, una persona asume el rol que elija y, además, el de gerente de soporte.

---

## Descripción del proyecto

La universidad organiza conciertos, obras de teatro y conferencias abiertos a estudiantes, egresados y público general. Hoy las boletas se venden en efectivo en una taquilla y se controlan con listas impresas: hay filas largas y se venden más boletas que cupos. La universidad quiere vender en línea y cobrar por medios electrónicos. Además, da libertad al equipo para elegir con qué pasarela de pago y con qué servicio de mensajería trabajar, y ambos pueden cambiar en el futuro. Por eso, el sistema debe estar estructurado de forma que la pasarela de pago y el servicio de mensajería se puedan cambiar e integrar fácilmente.

**Actores:** comprador (estudiante, egresado o público general), organizador de eventos y tres sistemas externos: la pasarela de pago, el SIA (Sistema de Información Académica) y el servicio de mensajería.

### Reglas de negocio

El sistema debe cumplir las siguientes reglas de negocio:

- **Eventos y localidades:** un evento tiene nombre, fecha, hora de inicio, lugar y una o varias localidades. Una localidad es una zona del escenario con aforo y precio propios en pesos colombianos (por ejemplo, general y preferencial). El organizador registra el evento en borrador y solo cuando lo publica aparece en la cartelera y se pueden reservar boletas. Después de publicado, sus localidades no se modifican.
- **Cupo disponible:** el cupo disponible de una localidad es su aforo menos las boletas pagadas y las boletas en reservas vigentes. Nunca se reserva ni se vende por encima de ese cupo.
- **Comprador:** se identifica con su número de documento, su correo y su número de celular, sin contraseña. Puede tener máximo 4 boletas por evento, sumando reservas vigentes y boletas pagadas.
- **Reserva:** una reserva es de un solo evento y una sola localidad, y tiene de 1 a 4 boletas. Las boletas quedan apartadas 10 minutos y el plazo sigue corriendo aunque el pago esté pendiente de confirmación. Si el pago no se confirma en ese plazo, la reserva vence y el cupo se libera.
- **Pago:** el resultado de un pago puede ser aprobado, rechazado o pendiente. Si se rechaza, la reserva sigue vigente y el comprador puede intentar de nuevo dentro del plazo. Si el pago queda pendiente (la pasarela todavía no responde si lo aprueba o lo rechaza), el comprador debe esperar esa respuesta antes de intentar pagar de nuevo la misma reserva; así se evita que una reserva se pague dos veces.
- **Confirmación tardía:** si la confirmación de un pago llega cuando la reserva ya venció, la compra se confirma si todavía hay cupo; si no lo hay, o si la confirmación llega después de la hora de inicio del evento, el pago se reembolsa automáticamente y se notifica al comprador.
- **Boletas:** al confirmarse el pago se emite una boleta por cada cupo reservado, con un código único, aleatorio y no consecutivo, y con la imagen de su código QR generada por el sistema. El comprador recibe sus boletas con su código QR por notificación.
- **Tarifas por tipo de público:** el sistema consulta en el SIA el documento del comprador. El estudiante tiene un descuento del 50% y el egresado uno del 30% sobre el precio; si el comprador es ambos, se aplica el mayor descuento (50%). El descuento aplica solo a una boleta por evento, la del propio comprador; las demás boletas pagan el precio completo, igual que el público general.
- **Cancelación de un evento:** si el organizador cancela un evento, este sale de la cartelera, sus reservas vigentes se anulan, sus boletas pagadas se reembolsan por el mismo medio de pago y se notifica a cada comprador.
- **Cierre de la venta:** desde la hora de inicio del evento no se aceptan reservas nuevas ni pagos para ese evento.

---

## Alcance del producto

El sistema que se entrega debe ser funcional de principio a fin: no basta con prototipos ni con pantallas sin lógica. Debe incluir sus dos partes, ambas conectadas al mismo núcleo:

- **Parte de administración (organizador):** todo lo necesario para gestionar los eventos y sus localidades, de acuerdo con las reglas de negocio.
- **Parte de usuario (comprador):** todo lo necesario para consultar los eventos, comprar boletas y recibirlas, de acuerdo con las reglas de negocio.

Ambas partes se usan desde una interfaz web con pantallas; una API sola no basta y no se evalúa el diseño visual. Cada equipo deduce de la descripción y de las reglas de negocio los casos de uso de cada parte, los registra en `drivers.md` y los ordena con la matriz de priorización (importancia y dificultad), como se vio en clase.

---

## Exigencias arquitectónicas

Estas exigencias son restricciones del proyecto y no se negocian. Cada una se verifica en el código y en la demostración. En este enunciado, los siguientes términos tienen un significado preciso:

| Término | Significado en el proyecto |
| :--- | :--- |
| **Núcleo** | Las carpetas del dominio (entidades y reglas de negocio) y de los casos de uso, con el nombre que tengan según el estilo elegido. |
| **Puerto** | Interfaz definida dentro del núcleo, que expresa lo que el núcleo ofrece o lo que necesita del exterior. El término se usa igual en arquitectura hexagonal y en Clean Architecture. |
| **Adaptador** | Componente (una o varias clases) fuera del núcleo que implementa un puerto o que lo usa para conectar el núcleo con algo externo: web, consola, base de datos, pasarela, mensajería, SIA o reloj. |
| **Simulado** | Adaptador que imita a un sistema externo (por ejemplo, el SIA, la pasarela de pago o el servicio de mensajería) sin conectarse a él: sus datos y respuestas se definen en el propio adaptador o en un archivo, y sus mensajes se muestran en consola o en un archivo de registro. |
| **Configuración** | Un archivo de configuración o una variable de entorno que el sistema lee al arrancar. Cambiar de adaptador por configuración significa no editar ningún archivo de código. |
| **Sin modificar el núcleo** | Ningún archivo del dominio ni de los casos de uso cambia en el historial de Git: el cambio se resuelve agregando adaptadores y modificando la configuración. |

### Restricciones técnicas obligatorias

- **Estilo arquitectónico elegido con criterio:** el equipo decide si la mejor opción para este caso es la arquitectura hexagonal o Clean Architecture, y lo justifica en un ADR que compara ambas alternativas frente a sus drivers y a las demás exigencias arquitectónicas. Cualquiera sea la elección, el núcleo no depende de frameworks, base de datos, web ni proveedores, y se comunica con el exterior solo por sus puertos.
- **Persistencia en base de datos relacional:** los datos del sistema se guardan en una base de datos relacional, elegida por el equipo y justificada en el ADR de persistencia.
- **El tiempo es un puerto:** un reloj del sistema y un reloj controlable, para demostrar el vencimiento de reservas y el cierre de la venta sin esperar.
- **Tecnología:** se puede usar cualquier tecnología para el backend, el frontend y la base de datos (relacional). Cada elección debe quedar justificada en un ADR que explique por qué esa tecnología es la adecuada para este proyecto en particular, frente a sus drivers; no basta con decir que el equipo ya la conoce.
- **Otros requisitos técnicos:** Clean Code y SOLID como en el Taller 1; un script de datos de demostración que cargue al menos un organizador, eventos con localidades, compradores de prueba y, en el SIA simulado, estudiantes y egresados; un `README` que permita instalar y ejecutar el sistema desde cero. No se piden pruebas automatizadas: la validación se hace escenario por escenario en `validacion.md`.

---

## Arquitectura documentada

La documentación vive en `docs/` y debe coincidir con el código. Las exigencias arquitectónicas aparecen como restricciones en `vision.md` y en `drivers.md`.

1. **`vision.md`:** de 2 a 3 páginas, con objetivos de negocio, alcance, interesados, restricciones (las exigencias arquitectónicas son restricciones de origen docente) y supuestos.
2. **`drivers.md`:** catálogo completo de casos de uso con la columna *"Se especifica en"*, casos de uso primarios justificados, escenarios de atributos de calidad, restricciones y preocupaciones arquitectónicas.
3. **`docs/adr/`:** los ADR que necesiten los drivers. Como mínimo deben quedar decididos el estilo arquitectónico (hexagonal o Clean Architecture, con las dos alternativas comparadas), las tecnologías de backend, frontend y base de datos, el modelo de integración con las pasarelas y la persistencia.
4. **`docs/vistas/`:** vistas $4+1$, con la vista de desarrollo mostrando la estructura del estilo elegido (núcleo, interfaces y adaptadores), y diagramas de secuencia para los escenarios de los casos de uso primarios.
5. **`arquitectura.md`:** el documento de arquitectura completo, con la deuda técnica aceptada en la sección 9.

Al terminar la semana 0, el equipo debe tener definidos la visión, los drivers, los ADR y las vistas lógica y de desarrollo. Las demás vistas y las secuencias se completan durante la iteración 1. El ADR del estilo arquitectónico se escribe en la semana 0 en estado *propuesto* y se acepta en la iteración 1, después de la clase de arquitectura hexagonal, cuando el equipo ya puede comparar con criterio las dos opciones. Si la decisión cambia, se ajusta la vista de desarrollo.

---

## Desarrollo con SDD

- **Una carpeta por caso de uso:** `specs/NNN-nombre/` con `spec.md`, `plan.md`, `tasks.md` y `validacion.md`, producidos con los prompts de la plantilla SDD del curso (fases 1 a 5). `AGENTS.md` y `prompts/` van en la raíz del repositorio y se cargan de forma manual al iniciar cada sesión con el agente.
- **`plan.md` cita la arquitectura:** cada plan nombra los ADR que aplica y los puertos y adaptadores de la vista de desarrollo que toca. Un plan que inventa componentes no pasa la revisión.
- **Una sesión por tarea:** en la fase de implementar, cada tarea se hace en una sesión nueva y termina en un commit cuyo mensaje incluye el ID de la tarea. Si el comportamiento cambia, `spec.md` se actualiza en el mismo commit.
- **Revisión humana:** ninguna fase termina sin que un integrante revise lo que produjo el agente. La revisión la hace el integrante según el rol TSPi que tiene asignado (por ejemplo, el gerente de desarrollo revisa cada `plan.md` frente a la arquitectura y el gerente de calidad y proceso revisa cada `validacion.md`).

---

## Proceso de desarrollo en equipo

- Repositorio único en GitHub con `README.md`, `docs/equipo/normas.md` y `docs/equipo/roles.md`.
- **Roles:** cada integrante asume un rol de TSPi. En un equipo de menos de 5 integrantes, una persona asume el rol que elija y, además, el de gerente de soporte; `roles.md` deja explícita esa doble asignación.
- **Tablero en GitHub Projects:** un issue (ítem del backlog) por cada caso de uso del catálogo de `drivers.md`, incluidos los que por su prioridad no alcancen a construirse en las dos iteraciones. Los que se construyen llevan los escenarios de su `spec.md` como criterios de aceptación, y las tareas de su `tasks.md` se registran como sub-issues de máximo 4 horas, con estimación, responsable e iteración. La estimación de un ítem (caso de uso) puede superar las 4 horas; cada una de sus tareas (sub-issues) no.
- **Pull requests:** cada cambio llega por pull request y lo revisa un integrante distinto del autor. En la descripción del pull request se escribe `"Closes #"` seguido del número del issue o sub-issue que resuelve (por ejemplo, `"Closes #12"`). Así, cuando el pull request se aprueba e integra, GitHub cierra ese issue de forma automática y el tablero lo muestra como terminado. La lista de verificación de revisión incluye la regla de dependencia: ningún archivo del núcleo importa un adaptador.
- **Ceremonias con registro:** planeación, seguimiento diario asíncrono, revisión y retrospectiva, con actas en `docs/ceremonias/iteracion-01/` y `docs/ceremonias/iteracion-02/`. Las acciones de la primera retrospectiva se crean como issues con la etiqueta `"mejora"` y se verifican en la segunda.

### Evidencia por rol TSPi

Cada rol deja una evidencia concreta en el repositorio:

| Rol TSPi | Evidencia en el proyecto |
| :--- | :--- |
| **Líder de equipo** | Convoca las ceremonias, registra las actas de planeación y revisión, y es el interlocutor ante el docente. |
| **Gerente de desarrollo** | Custodia visión, drivers, ADR, vistas y `arquitectura.md`; aprueba cada `plan.md` frente a la arquitectura. |
| **Gerente de planeación** | Administra el tablero, la capacidad y la selección de ítems; compara lo planeado con lo real en cada revisión. |
| **Gerente de calidad y proceso** | Mantiene la lista de verificación de revisión de código, vigila la regla de dependencia en cada pull request, revisa los `validacion.md` y modera las retrospectivas. |
| **Gerente de soporte** | Administra el repositorio, las ramas y los permisos; mantiene el `README`, la configuración de adaptadores y el script de datos de demostración. |

---

## Cronograma

| Momento | Qué se hace | Al cierre debe existir |
| :--- | :--- | :--- |
| **Semana 0**<br>Viernes 20 al viernes 27 de noviembre | Equipo, normas, roles, repositorio y tablero. Visión, drivers, ADR iniciales (el del estilo arquitectónico en estado propuesto) y vistas lógica y de desarrollo. `AGENTS.md` y `prompts/`. Backlog priorizado con la matriz de priorización. `spec.md`, `plan.md` y `tasks.md` de los ítems de la iteración 1. | Acta de planeación de la iteración 1 con los ítems seleccionados, sus tareas estimadas y la capacidad. |
| **Iteración 1**<br>Sábado 28 de noviembre al viernes 4 de diciembre | Implementar y validar el núcleo y los primeros ítems (se sugiere evento, cartelera, reserva y pago con las dos pasarelas). Tras la clase de arquitectura hexagonal, aceptar el ADR del estilo arquitectónico y completar vistas y secuencias. | Revisión en clase con demostración, retrospectiva, acta de planeación de la iteración 2 y etiqueta `v0.1`. |
| **Iteración 2**<br>Sábado 5 al viernes 11 de diciembre | Implementar y validar los casos de uso restantes, en el orden de la priorización del equipo. Actualizar `arquitectura.md`. | Revisión final con demostración, retrospectiva, etiqueta `v1.0` y sustentación. |

---

## Entregables

Se entrega el enlace al repositorio del equipo, con acceso para el docente. En la etiqueta `v1.0` deben estar:

1. Código fuente en `src/`, ejecutable con las instrucciones del `README`, con el script de datos de demostración.
2. Documentación de arquitectura en `docs/`: visión, drivers, ADR, vistas y `arquitectura.md`.
3. Especificaciones en `specs/`: una carpeta por caso de uso construido, con sus cuatro archivos.
4. Proceso: `normas.md`, `roles.md`, las actas de las dos iteraciones y el tablero de GitHub Projects al día.
5. Declaración de uso de IA en `docs/USO_IA.md`: agente usado, fases en que se usó y qué corrigió el equipo a mano.

---

## Evaluación

| Criterio | Qué se revisa | Peso |
| :--- | :--- | :---: |
| **Arquitectura en el código** | Exigencias arquitectónicas: estilo elegido aplicado en el código, regla de dependencia (el núcleo no depende de frameworks, base de datos ni proveedores), uso del reloj como puerto y base de datos relacional. | 30% |
| **Documentación de arquitectura** | Elección del estilo arquitectónico justificada frente a los drivers; visión, drivers, ADR, vistas y `arquitectura.md` coherentes entre sí y con el código; deuda técnica registrada. | 15% |
| **Producto funcionando** | El sistema es funcional en sus dos partes (administración y usuario), cumple las reglas de negocio y los escenarios de cada `spec.md` se cumplen según su `validacion.md`. | 30% |
| **SDD y trazabilidad** | Cuatro archivos por caso de uso; los mismos ID en `drivers.md`, specs, issues y commits; un commit por tarea. | 15% |
| **Proceso de equipo** | Tablero al día; tareas (sub-issues) de máximo 4 horas, aunque el ítem completo supere ese tiempo; actas de las dos iteraciones, pull requests revisados y evidencia de cada rol. | 10% |

- **Sustentación individual:** no tiene porcentaje. Sirve para mantener la nota del proyecto y evidenciar la participación de cada integrante: cada uno explica una parte del sistema y realiza en vivo un cambio pequeño en máximo 15 minutos. Quien no pueda explicar o modificar su parte del código no conserva la nota del equipo.
- **Nota individual:** la nota del equipo se asigna a quien tenga aportes visibles en el historial de las dos iteraciones (commits, revisiones de pull requests y actas). Quien no los tenga, o no pueda explicar el código que aparece a su nombre, recibe una nota individual que el docente asigna según su aporte real.

---

## Uso de inteligencia artificial

- **Sí se permite y se espera:** usar un agente de IA (Antigravity, Claude Code, Copilot u otro) en las fases de SDD.
- **Condición:** todo lo que produce el agente se revisa antes del commit. El equipo responde por cada línea del repositorio, sin importar quién o qué la escribió.
- **Lo que no delega el agente:** las decisiones de arquitectura. Si el agente genera código que rompe la regla de dependencia o contradice un ADR, se corrige el código o se escribe un ADR nuevo; nunca se deja la contradicción.
- **Consecuencia:** si un integrante no puede explicar o modificar el código que aparece a su nombre, ese aporte se considera no autoral y se evalúa como no presentado.

### Consideraciones finales

- Se entrega un único enlace al repositorio por equipo, con acceso para el docente.
- La etiqueta `v1.0` debe existir un día antes de la fecha pactada en clase para la sustentación; los commits posteriores a esa etiqueta no se evalúan.
- Se puede usar IA para generar el código, pero cada integrante debe entender y saber modificar el código que entrega; esto se verifica en la sustentación.