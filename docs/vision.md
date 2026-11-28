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


## 1. Problema u oportunidad

La universidad organiza conciertos, obras de teatro y conferencias abiertos a estudiantes, egresados y público general, pero vende las boletas en efectivo en una sola taquilla y las controla con listas impresas. Esto produce filas largas, sobreventa (más boletas que cupos) y cobros sin trazabilidad. La oportunidad es vender en línea y cobrar por medios electrónicos, sin vender nunca por encima del aforo y aplicando automáticamente la tarifa de cada tipo de público. Como la universidad no ha elegido proveedores, la pasarela de pago y el servicio de mensajería pueden cambiar, y el sistema debe adaptarse sin reescribirse.

## 2. Objetivos de negocio

| ID | Objetivo | Medida de éxito |
|---|---|---|
| **OB-01** | Eliminar la venta en efectivo y las filas de taquilla. | 100 % de las boletas nuevas se venden y cobran en línea; 0 listas impresas. |
| **OB-02** | Eliminar la sobreventa. | 0 boletas vendidas o reservadas por encima del aforo de una localidad, incluso con compras simultáneas. |
| **OB-03** | Cambiar de pasarela o de mensajería sin riesgo para el negocio. | La universidad cambia de proveedor en un día de trabajo, sin suspender la venta de boletas y con las reglas de cupos, descuentos y reembolsos funcionando. |
| **OB-04** | Cobrar la tarifa correcta a cada tipo de público. | 100 % de los descuentos (50 % estudiante, 30 % egresado) se verifican contra el SIA; 0 descuentos sin verificación. |
| **OB-05** | Evitar cobros duplicados y dinero retenido injustamente. | 0 reservas pagadas dos veces; 100 % de los pagos tardíos sin cupo o posteriores al inicio del evento se reembolsan y notifican. |
| **OB-06** | Reducir el esfuerzo de gestión del organizador. | Un organizador crea, publica, consulta y cancela un evento sin apoyo técnico. |

## 3. Alcance

**Sí incluye**
- **Administración (organizador):** registrar eventos en borrador con sus localidades (aforo y precio en COP), publicarlos, **consultar el cupo y las reservas de cada evento** y cancelarlos.
- **Usuario (comprador):** consultar la cartelera, reservar de 1 a 4 boletas, pagar y recibir las boletas con código único y QR por notificación.
- Todas las reglas de negocio del enunciado (cupo, límite de 4 boletas, reserva de 10 minutos, pago aprobado/rechazado/pendiente, confirmación tardía, reembolsos, tarifas, cierre de venta).
- Integración por puertos y adaptadores con pasarela, SIA y mensajería, mediante adaptadores simulados; al menos dos pasarelas intercambiables por configuración.
- Interfaz web para ambas partes, base de datos relacional, reloj del sistema y reloj controlable, datos de demostración, README, documentación de arquitectura y especificaciones SDD.

**No incluye**
- Venta presencial o pago en efectivo; cuentas con contraseña.
- Aplicación móvil nativa (solo interfaz web).
- Asientos numerados (las localidades son zonas con aforo).
- Reventa o transferencia de boletas entre compradores.
- Modificar localidades de un evento ya publicado.
- Lectura del QR en la puerta (control de acceso físico).
- Integración real con pasarela, SIA o mensajería, y despliegue en producción.
- Pruebas automatizadas (la validación va en `validacion.md`) y diseño visual refinado.

## 4. Stakeholders

Nueve stakeholders: 4 de negocio y 5 técnicos.

| Stakeholder | Tipo | Preocupación → atributo de calidad | Poder / Interés |
|---|---|---|---|
| Universidad (patrocinador) | Negocio | Vender más con menor costo y sin atarse a un proveedor → modificabilidad, integridad de datos | Alto / Alto |
| Organizador de eventos | Negocio | Gestionar eventos y cupos sin ayuda técnica → usabilidad, adecuación funcional | Medio / Alto |
| Comprador (estudiante, egresado, público) | Negocio | Comprar rápido, no pagar dos veces, recibir su QR → usabilidad, confiabilidad | Bajo / Alto |
| Docente evaluador | Negocio (organizacional) | Arquitectura justificada y coherente con el código → mantenibilidad, trazabilidad | Alto / Alto |
| Equipo desarrollador | Técnico | Cambiar el sistema sin romperlo y trabajar en paralelo → mantenibilidad, testabilidad | Medio / Alto |
| Gerente de soporte / administrador | Técnico | Instalar, configurar adaptadores y cargar datos de demo → operabilidad | Medio / Alto |
| Responsable de seguridad y datos personales | Técnico | Proteger documento, correo y celular; códigos de boleta no predecibles → seguridad, privacidad | Alto / Medio |
| SIA (sistema externo) | Técnico | Ser consultado de forma simple y sin acoplamiento → interoperabilidad | Bajo / Bajo |
| Pasarela de pago y servicio de mensajería (externos, intercambiables) | Técnico | Integrarse mediante un contrato estable → interoperabilidad, modificabilidad | Bajo / Medio |

**Gestionar de cerca:** universidad, docente, organizador, desarrollador, soporte. **Mantener satisfecho:** seguridad. **Monitorear / informar:** compradores y sistemas externos.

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
| RN-04 | Datos personales de compradores tratados conforme a la Ley 1581 de 2012. | Normativa colombiana. |

## 6. Supuestos y riesgos iniciales

**Supuestos**
1. SIA, pasarela y mensajería son adaptadores simulados; sus respuestas y mensajes se muestran en consola o archivo.
2. El SIA permite consultar un documento y responde si es estudiante, egresado, ambos o ninguno; si es ambos se aplica el 50 %.
3. El reloj controlable es solo para la demostración; en un entorno real se usaría únicamente el reloj del sistema.
4. Existe un único rol de organizador; permisos finos o múltiples organizadores quedan fuera del MVP.
5. Cada adaptador de pasarela traduce la respuesta del proveedor a aprobado, rechazado o pendiente; el reembolso lo ejecuta la pasarela y el sistema lo solicita y registra.
6. Los precios y localidades se fijan al publicar y no cambian después; todos los eventos ocurren en hora de Colombia.
7. Una sola instancia atiende la demostración; la escalabilidad horizontal no es objetivo del MVP.

**Riesgos**

| ID | Riesgo | Mitigación |
|---|---|---|
| R-01 | Sobreventa por compras simultáneas de una misma localidad. | ADR de concurrencia sobre la base relacional; validación escenario por escenario. |
| R-02 | El agente de IA genera código que rompe la regla de dependencia. | Revisión de planes y PR frente a la vista de desarrollo; corregir el código o escribir un ADR. |
| R-03 | Tiempo insuficiente para todos los casos de uso. | Matriz de priorización; registrar lo no construido como deuda técnica. |
| R-04 | Pago pendiente o tardío mal modelado (doble pago, reembolsos omitidos). | Casos de uso y secuencias específicos; reloj controlable para validarlos. |
| R-05 | Detalles de una pasarela se filtran al núcleo. | Puerto de pago con contrato propio del dominio; los adaptadores traducen. |
| R-06 | Un integrante no puede explicar su parte en la sustentación. | Rotar revisiones de PR y dejar evidencia de cada rol en el repositorio. |
