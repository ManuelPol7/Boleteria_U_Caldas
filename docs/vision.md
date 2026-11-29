# Visión — Sistema de boletería para los eventos culturales de la universidad

**Curso:** Arquitectura de Soluciones de Software — Universidad de Caldas.
**Equipo:** 
    Daniel Cardona - Líder de equipo
    Manuel Hurtado - Gerente de desarrollo
    Camilo Niño - Gerente de planeación
    Jacobo Arroyave - Gerente de calidad y proceso
    Manuel Portilla - Gerente de soporte

 **Versión:** 0.1 — Semana 0 (noviembre de 2026) · 
 **Custodio:** Manuel Hurtado

> **Enunciado.** Diseñar y construir un producto mínimo viable de boletería en línea para los eventos culturales de la Universidad de Caldas (conciertos, obras de teatro y conferencias) que elimine la venta en efectivo y la sobreventa, aplique descuentos diferenciados consultando el SIA, gestione reservas temporales, pagos, confirmaciones tardías y reembolsos en pesos colombianos (COP), y permita cambiar o integrar la pasarela de pago y el servicio de mensajería por configuración sin modificar el dominio ni los casos de uso.

## 1. Problema u oportunidad

La universidad organiza conciertos, obras de teatro y conferencias abiertos a estudiantes, egresados y público general, pero vende las boletas en efectivo en una sola taquilla y las controla con listas impresas. Esto produce filas largas, sobreventa (más boletas que cupos) y cobros sin trazabilidad. La oportunidad es vender en línea y cobrar por medios electrónicos, sin vender nunca por encima del aforo y aplicando automáticamente la tarifa de cada tipo de público. Como la universidad no ha elegido proveedores, la pasarela de pago y el servicio de mensajería pueden cambiar, y el sistema debe adaptarse sin reescribirse.

## 2. Objetivos de negocio

| ID | Objetivo | Medida de éxito | Atributo de calidad que implica |
|---|---|---|---|
| **OB-01** | Eliminar la venta en efectivo y las filas de taquilla. | 100 % de las boletas nuevas se venden y cobran en línea; 0 listas impresas. | Adecuación funcional / Capacidad de interacción (operabilidad) |
| **OB-02** | Eliminar la sobreventa. | 0 boletas vendidas o reservadas por encima del aforo de una localidad, incluso con compras simultáneas. | Fiabilidad (ausencia de fallos e integridad de cupo) |
| **OB-03** | Cambiar de pasarela o de mensajería sin riesgo para el negocio. | La universidad cambia de proveedor en un día de trabajo, sin suspender la venta de boletas y con las reglas de cupos, descuentos y reembolsos funcionando. | Mantenibilidad (modificabilidad y modularidad) |
| **OB-04** | Cobrar la tarifa correcta a cada tipo de público. | 100 % de los descuentos (50 % estudiante, 30 % egresado) se verifican contra el SIA; 0 descuentos sin verificación. | Compatibilidad (interoperabilidad) y adecuación funcional |
| **OB-05** | Evitar cobros duplicados y dinero retenido injustamente. | 0 reservas pagadas dos veces; 100 % de los pagos tardíos sin cupo o posteriores al inicio del evento se reembolsan y notifican. | Fiabilidad (ausencia de fallos) y seguridad (integridad transaccional) |
| **OB-06** | Reducir el esfuerzo de gestión del organizador. | Un organizador crea, publica, consulta y cancela un evento sin apoyo técnico. | Capacidad de interacción (operabilidad y autodescriptividad) |

## 3. Alcance

**Sí incluye**
- **Administración (organizador):** registrar eventos en borrador con sus localidades (aforo y precio en COP), publicarlos, **consultar el cupo y las reservas de cada evento** y cancelarlos.
- **Usuario (comprador):** identificarse sin contraseña (`documento`, `correo` y `celular` con autorización de tratamiento de datos), consultar la cartelera, reservar de 1 a 4 boletas, pagar, consultar el estado de su reserva y recibir las boletas con código único y QR por notificación.
- Todas las reglas de negocio del enunciado (cupo, límite de 4 boletas, reserva de 10 minutos, pago aprobado/rechazado/pendiente, confirmación tardía, reembolsos, tarifas consultadas en el SIA, cierre de venta).
- Integración por puertos y adaptadores con pasarela de pago, SIA y servicio de mensajería mediante adaptadores simulados; al menos dos pasarelas y el servicio de mensajería intercambiables por configuración sin tocar el núcleo.
- Interfaz web para ambas partes, base de datos relacional, reloj del sistema y reloj controlable, datos de demostración, README, documentación de arquitectura y especificaciones SDD.

**No incluye**
- Venta presencial o pago en efectivo; cuentas con contraseña ni módulo de autenticación para múltiples organizadores.
- Aplicación móvil nativa (solo interfaz web).
- Asientos numerados (las localidades son zonas con aforo).
- Reventa o transferencia de boletas entre compradores.
- Edición de eventos en borrador ni modificación de localidades de un evento ya publicado.
- Lectura del QR en la puerta (control de acceso físico).
- Integración real con pasarela, SIA o mensajería, y despliegue en producción.
- Pruebas automatizadas (la validación va en `validacion.md`) y diseño visual refinado.

## 4. Stakeholders

Diez stakeholders: 5 de negocio y 5 técnicos.

| Stakeholder | Tipo | Preocupación → atributo de calidad | Poder / Interés |
|---|---|---|---|
| Universidad (patrocinador) | Negocio | Vender más con menor costo y sin atarse a un proveedor → modificabilidad, integridad de datos | Alto / Alto |
| Organizador de eventos | Negocio | Gestionar eventos y cupos sin ayuda técnica → usabilidad, adecuación funcional | Medio / Alto |
| Comprador (estudiante, egresado, público) | Negocio | Comprar rápido, no pagar dos veces, recibir su QR → usabilidad, confiabilidad | Bajo / Alto |
| Docente evaluador | Negocio (organizacional) | Arquitectura justificada y coherente con el código → mantenibilidad, trazabilidad | Alto / Alto |
| Entes reguladores y Oficial de Protección de Datos (SIC / Oficina Jurídica) | Negocio (regulatorio) | Tratamiento legal de `documento`, `correo` y `celular` (Ley 1581 de 2012) y protección al consumidor en pagos y reembolsos (Ley 1480 de 2011) → privacidad, cumplimiento normativo, confiabilidad | Alto / Medio |
| Equipo desarrollador | Técnico | Cambiar el sistema sin romperlo y trabajar en paralelo → mantenibilidad, testabilidad | Medio / Alto |
| Gerente de soporte / administrador | Técnico | Instalar, configurar adaptadores y cargar datos de demo → operabilidad | Medio / Alto |
| Responsable de seguridad de la información | Técnico | Resguardar datos personales y generar códigos de boleta no predecibles → seguridad, confidencialidad | Alto / Medio |
| SIA (sistema externo) | Técnico | Ser consultado de forma simple y sin acoplamiento → interoperabilidad | Bajo / Bajo |
| Pasarela de pago y servicio de mensajería (externos, intercambiables) | Técnico | Integrarse mediante un contrato estable → interoperabilidad, modificabilidad | Bajo / Medio |

**Gestionar de cerca:** universidad, docente, organizador, desarrollador, soporte. **Mantener satisfecho:** seguridad y entes reguladores / protección de datos. **Monitorear / informar:** compradores y sistemas externos.

## 5. Restricciones

| ID | Restricción | Origen y razón |
|---|---|---|
| RT-01 | Estilo hexagonal o Clean Architecture, elegido y justificado en un ADR que compara ambas. | Docente. Exigencia arquitectónica. |
| RT-02 | El núcleo (dominio y casos de uso) no depende de frameworks, base de datos, web ni proveedores; solo se comunica por puertos y ningún archivo del núcleo importa un adaptador. | Docente. Regla de dependencia verificada en cada PR. |
| RT-03 | Cambiar o agregar pasarela o mensajería se resuelve agregando adaptadores y modificando configuración, sin tocar el núcleo. | Docente y universidad (OB-03). |
| RT-04 | Persistencia en base de datos relacional, justificada en un ADR. | Docente. |
| RT-05 | El tiempo es un puerto: reloj del sistema y reloj controlable. | Docente. Demostrar vencimiento y cierre sin esperar. |
| RT-06 | Interfaz web con pantallas para administración y comprador; una API sola no basta. | Docente. Alcance del producto. |
| RT-07 | Cada tecnología de backend, frontend y base de datos se justifica en un ADR frente a los drivers, no por familiaridad. | Docente. |
| RT-08 | Clean Code y SOLID; script de datos de demostración (organizador, eventos, compradores, SIA con estudiantes y egresados) y README para instalar desde cero. | Docente. |
| RT-09 | Código de boleta único, aleatorio y no consecutivo; QR generado por el sistema. | Universidad. Evitar falsificación. |
| RN-01 | Equipos de 5 personas, un rol TSPi por integrante; semana 0 (20–27 nov) y dos iteraciones de una semana (28 nov–4 dic y 5–11 dic). | Docente. Reglas del curso. |
| RN-02 | Las reglas de negocio del enunciado son de obligatorio cumplimiento (COP, reserva de 10 minutos, máximo 4 boletas por evento, descuento en una sola boleta, reembolsos). | Universidad (cliente). |
| RN-03 | Proceso con SDD, GitHub Projects y pull requests revisados por otro integrante. La IA se permite, pero las decisiones de arquitectura no se delegan. | Docente. |
| RN-04 | Protección de datos personales conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013: recolectar solo `documento`, `correo` y `celular` con autorización previa del titular, usarlos únicamente para gestionar reservas, boletas y reembolsos, y no exponer datos de otros compradores. | Normativa colombiana (SIC). Garantizar el derecho de hábeas data y la privacidad del comprador. |
| RN-05 | Protección al consumidor y comercio electrónico conforme a la Ley 1480 de 2011 (Estatuto del Consumidor) y la Ley 527 de 1999: informar el precio final exacto en COP antes de pagar, evitar cobros duplicados y garantizar el reembolso íntegro por el mismo medio de pago ante cancelación del evento o confirmación tardía sin cupo. | Normativa colombiana (SIC). Respaldar los derechos económicos del comprador en transacciones electrónicas. |

## 6. Supuestos y riesgos iniciales

### Supuestos

| ID | Lo que el enunciado no dice | Supuesto adoptado | Validar con |
|---|---|---|---|
| S-01 | Si la integración con sistemas externos es real o simulada en el MVP. | SIA, pasarela de pago y servicio de mensajería operan mediante adaptadores simulados; sus datos se definen en el adaptador o en archivos y los mensajes enviados se registran en consola o archivo de log. | Docente evaluador |
| S-02 | Qué formato exacto devuelve el SIA cuando un comprador tiene doble vínculo. | El SIA recibe el número de documento y responde si el comprador es estudiante, egresado, ambos o ninguno; si es ambos, el dominio aplica el mayor descuento (50 %). | Universidad / SIA |
| S-03 | En qué entornos se habilita el reloj controlable. | El reloj controlable se usa exclusivamente para demostración y validación de escenarios temporales; en operación real se configura solo el reloj del sistema. | Docente / Gerente de soporte |
| S-04 | Cómo se autentica el organizador en la interfaz web administrativa. | Existe un único rol de organizador precargado en el script de demostración; la interfaz administrativa opera con él directamente sin módulo de login ni permisos finos en el MVP. | Docente / Organizador |
| S-05 | Quién ejecuta materialmente los reembolsos y cómo responde la pasarela. | Cada adaptador de pasarela traduce la respuesta del proveedor a `aprobado`, `rechazado` o `pendiente`; el reembolso lo ejecuta la pasarela invocada a través del puerto y el sistema solicita y registra la operación. | Proveedor de pasarela / Docente |
| S-06 | Si un evento en estado borrador se puede editar antes de publicarse y en qué huso horario opera. | El evento en `borrador` se registra completo con sus localidades en un paso (sin edición posterior); tras publicarse, sus localidades son inmutables. Todas las fechas y horas corresponden a Colombia (`America/Bogota`, UTC-5). | Organizador / Docente |
| S-07 | Si el sistema debe soportar múltiples instancias en paralelo. | Una sola instancia conectada a una base de datos relacional atiende la demostración; la escalabilidad horizontal no es objetivo del MVP. | Docente / Gerente de soporte |
| S-08 | Cómo consulta el comprador su reserva o sus boletas en la web al no tener contraseña. | El comprador consulta el estado de su reserva (para reintentar un pago rechazado o ver sus boletas/QR) ingresando su número de documento junto con el código de reserva o correo registrado. | Comprador / Responsable de seguridad |
| S-09 | Cómo se garantiza el reembolso "por el mismo medio de pago" si se cambia de pasarela por configuración. | Cada pago almacena el identificador del medio/pasarela y la referencia de transacción con que fue cobrado, permitiendo invocar el reembolso sobre ese mismo medio. | Universidad / Gerente de soporte |
| S-10 | Cómo se captura la autorización exigida por la Ley 1581 de 2012 sin cuentas de usuario. | El formulario de reserva incluye una casilla obligatoria de aceptación de tratamiento de datos personales (`documento`, `correo` y `celular`) antes de apartar el cupo. | Oficina Jurídica / Seguridad |

### Riesgos

| ID | Riesgo | Objetivo afectado | Mitigación |
|---|---|---|---|
| R-01 | Sobreventa por compras simultáneas de una misma localidad. | OB-02, RN-02 | ADR de concurrencia sobre la base relacional; validación escenario por escenario. |
| R-02 | El agente de IA genera código que rompe la regla de dependencia. | RT-01, RT-02, OB-03 | Revisión de planes y PR frente a la vista de desarrollo; corregir el código o escribir un ADR. |
| R-03 | Tiempo insuficiente para construir todos los casos de uso en las dos iteraciones. | OB-01, OB-06, RN-01 | Matriz de priorización; registrar lo no construido como deuda técnica aceptada. |
| R-04 | Pago pendiente o tardío mal modelado (doble pago o reembolsos omitidos). | OB-05, RN-02, RN-05 | Casos de uso y secuencias específicos; reloj controlable para validarlos sin esperar. |
| R-05 | Detalles propios de una pasarela o mensajería se filtran al núcleo. | OB-03, RT-02, RT-03 | Puertos de pago y mensajería con contratos propios del dominio; los adaptadores traducen. |
| R-06 | Un integrante no puede explicar o modificar su parte en la sustentación individual. | RN-01, RN-03 | Rotar revisiones de PR, un commit por tarea y dejar evidencia de cada rol en el repositorio. |
| R-07 | Exposición indebida de datos personales o boletas de terceros al operar sin contraseña. | RN-04, RT-09 | Exigir coincidencia de documento y código de reserva/correo en consultas y generar códigos de boleta aleatorios no consecutivos. |
