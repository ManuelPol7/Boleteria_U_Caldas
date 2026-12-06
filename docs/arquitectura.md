# Documento de arquitectura: Sistema de boletería para los eventos culturales de la universidad

> Versión 0.2 | Estado: completo para diseño inicial; sección 9 en evolución durante iteraciones 1 y 2

Este documento es el mapa del proyecto. Enlaza a los demás archivos y no los copia: un dato escrito en dos lugares termina diciendo dos cosas distintas. Su estructura es una adaptación de arc42.

## 1. Introducción y objetivos

El sistema permite que los compradores (estudiantes, egresados y público general, sin contraseña) consulten eventos culturales de la Universidad de Caldas, reserven entre 1 y 4 boletas por evento con apartado temporal de 10 minutos, reciban descuentos verificados en el SIA (50 % estudiante o doble vínculo, 30 % egresado, sobre máximo 1 boleta por evento), paguen en línea en pesos colombianos (COP) y reciban boletas con código aleatorio no consecutivo y QR; asimismo permite al organizador registrar eventos en borrador, publicarlos, consultar cupos/reservas y cancelarlos con reembolso automático. Los seis objetivos de negocio (`OB-01` a `OB-06`) eliminan la venta en efectivo y la sobreventa, garantizan el cambio de pasarela de pago y servicio de mensajería sin tocar el núcleo, aseguran cobros correctos sin pagos duplicados y simplifican la gestión del organizador.

Detalle: [Visión](vision.md)

Funcionalidades: [catálogo de casos de uso](drivers.md#1-catálogo-de-casos-de-uso) (`CU-01` a `CU-09`), cada uno pendiente de enlazar a su carpeta `specs/` al ingresar a la iteración correspondiente.

## 2. Restricciones

Catorce restricciones en total: nueve técnicas (`RT-01` a `RT-09`: estilo hexagonal o Clean Architecture justificado, regla de dependencia estricta en el núcleo, cambio de pasarela y mensajería solo por adaptadores y configuración, base de datos relacional, tiempo como puerto con reloj del sistema y controlable, interfaz web funcional para ambas partes, tecnologías justificadas frente a drivers, Clean Code/SOLID con script demo y README desde cero, código de boleta aleatorio no consecutivo y QR) y cinco de negocio/proceso/normativas (`RN-01` a `RN-05`: equipo de 5 integrantes TSPi en 2 iteraciones, reglas de negocio del enunciado, SDD con GitHub Projects y PR revisados, Ley 1581 de 2012 de datos personales y Ley 1480 de 2011 / Ley 527 de 1999 de protección al consumidor y comercio electrónico).

Detalle: [Restricciones](drivers.md#4-restricciones)

## 3. Contexto del sistema

El sistema interactúa con dos actores humanos (**Comprador** y **Organizador**, ambos vía aplicación web HTTP) y tres sistemas externos integrados mediante adaptadores simulados en el MVP (**SIA**, **Pasarelas de pago** intercambiables con webhook asíncrono y **Servicio de mensajería** intercambiable en consola o archivo de log).

Detalle: [Contexto](contexto.md)

## 4. Estrategia de solución

| Driver | Enfoque | ADR |
|---|---|---|
| `RT-01`, `RT-02`, `PA-01`, `RN-01` | Arquitectura Hexagonal (`nucleo/` puro sin dependencias externas + `adaptadores/entrada` y `adaptadores/salida`) | [ADR-001](adr/ADR-001-estilo-arquitectonico-hexagonal.md) |
| `RT-07`, `RT-02`, `RT-09`, `RN-01` | Backend en Node.js LTS + TypeScript estricto + Fastify confinado al adaptador HTTP | [ADR-002](adr/ADR-002-backend-nodejs-fastify.md) |
| `RT-06`, `RT-07`, `OB-01`, `OB-06` | Frontend SPA en React + Vite + TypeScript con rutas `/`, `/organizador` y controles de demostración | [ADR-003](adr/ADR-003-frontend-react-vite.md) |
| `RT-04`, `RT-08`, `PA-02`, `EAC-02` | PostgreSQL local nativo (sin Docker) con `pg`, SQL parametrizado, mappers explícitos y QR generado bajo demanda | [ADR-004](adr/ADR-004-persistencia-postgresql-local.md) |
| `EAC-02`, `EAC-03`, `EAC-06`, `PA-04`, `PA-06`, `RT-05` | Bloqueo pesimista por fila (`SELECT ... FOR UPDATE`), evaluación por marca `expiraEn` y puerto `PuertoReloj` (sistema y controlable) | [ADR-005](adr/ADR-005-concurrencia-cupo-y-reloj.md) |
| `OB-03`, `RT-03`, `EAC-01`, `EAC-05`, `PA-03`, `PA-05`, `S-08`, `S-09` | Puertos externos propios del dominio, enrutamiento de reembolsos por `pasarelaId` y Composition Root guiado por `.env` | [ADR-006](adr/ADR-006-integracion-proveedores-y-configuracion.md) |

## 5. Vistas (4+1)

[Lógica](vistas/01-logica.md) | [Procesos](vistas/02-procesos.md) | [Desarrollo](vistas/03-desarrollo.md) | [Física](vistas/04-fisica.md)

Escenarios (+1): [diagramas/secuencias/](diagramas/secuencias/) y tabla de inventario en [drivers.md](drivers.md#7-escenarios-1).

### Matriz de cobertura: drivers y ADR por vista

Ninguna fila vacía: todo driver y todo ADR se reflejan en al menos una vista.

| Driver o ADR | Contexto (marco) | Lógica | Procesos | Desarrollo | Física |
|---|:---:|:---:|:---:|:---:|:---:|
| **CU-01 a CU-07** (casos de uso primarios) | ✓ | ✓ | ✓ | ✓ | |
| **CU-08 y CU-09** (casos secundarios) | ✓ | ✓ | ✓ | ✓ | |
| **EAC-01** (modificabilidad pasarela/mensajería) | ✓ | | ✓ | ✓ | ✓ |
| **EAC-02** (fiabilidad: cero sobreventa) | | ✓ | ✓ | ✓ | ✓ |
| **EAC-03** (capacidad de prueba: reloj controlable) | | ✓ | ✓ | ✓ | |
| **EAC-04** (seguridad: código único y QR) | | ✓ | | ✓ | |
| **EAC-05** (interoperabilidad con SIA) | ✓ | ✓ | ✓ | ✓ | |
| **EAC-06** (fiabilidad: evitar doble cobro) | | ✓ | ✓ | ✓ | |
| **RT-01 / RT-02** (Hexagonal y núcleo sin dependencias) | | ✓ | | ✓ | |
| **RT-03** (cambio de proveedor por configuración) | ✓ | | ✓ | ✓ | ✓ |
| **RT-04** (persistencia relacional PostgreSQL) | | | ✓ | ✓ | ✓ |
| **RT-05** (tiempo como puerto) | | | ✓ | ✓ | |
| **RT-06** (interfaz web comprador y organizador) | ✓ | | ✓ | ✓ | ✓ |
| **RT-07 / RT-08** (stack justificado, instalación local) | | | ✓ | ✓ | ✓ |
| **RT-09** (código único y QR) | | ✓ | | ✓ | |
| **RN-01 a RN-03** (equipo TSPi, reglas de negocio, SDD) | ✓ | ✓ | ✓ | ✓ | ✓ |
| **RN-04** (Ley 1581 de 2012 — Protección de datos) | ✓ | ✓ | ✓ | ✓ | ✓ |
| **RN-05** (Ley 1480 de 2011 — Reembolsos y no doble cobro) | ✓ | ✓ | ✓ | ✓ | |
| **PA-01 a PA-07** (preocupaciones arquitectónicas) | ✓ | ✓ | ✓ | ✓ | ✓ |
| **ADR-001** (Arquitectura Hexagonal) | | ✓ | ✓ | ✓ | |
| **ADR-002** (Backend Node.js + TypeScript + Fastify) | | | ✓ | ✓ | ✓ |
| **ADR-003** (Frontend SPA React + Vite) | ✓ | | ✓ | | ✓ |
| **ADR-004** (PostgreSQL local nativo sin Docker) | | | ✓ | ✓ | ✓ |
| **ADR-005** (Bloqueo FOR UPDATE y PuertoReloj) | | ✓ | ✓ | ✓ | |
| **ADR-006** (Puertos externos y Composition Root) | ✓ | | ✓ | ✓ | ✓ |

## 6. Conceptos transversales

| Concepto | Cómo se resuelve | Dónde se ve |
|---|---|---|
| Estilo del núcleo (`PA-01`) | Arquitectura Hexagonal: `nucleo/` sin imports externos y `adaptadores/` en la periferia | [ADR-001](adr/ADR-001-estilo-arquitectonico-hexagonal.md), [Desarrollo](vistas/03-desarrollo.md) |
| Persistencia y mapeo (`PA-02`) | PostgreSQL nativo con `pg`, SQL parametrizado y *Data Mappers* explícitos en el adaptador | [ADR-004](adr/ADR-004-persistencia-postgresql-local.md), [Desarrollo](vistas/03-desarrollo.md) |
| Integración desacoplada (`PA-03`) | Puertos de dominio (`PuertoPasarelaPago`, `PuertoMensajeria`, `PuertoSIA`) y `pasarelaId` en cada `Pago` para reembolsos (`S-09`) | [ADR-006](adr/ADR-006-integracion-proveedores-y-configuracion.md), [Lógica](vistas/01-logica.md) |
| Tiempo como puerto y vencimientos (`PA-04`) | `PuertoReloj` inyectado (`Sistema` o `Controlable`); evaluación inmediata de `expiraEn <= reloj.ahora()` sin `cron` | [ADR-005](adr/ADR-005-concurrencia-cupo-y-reloj.md), [Desarrollo](vistas/03-desarrollo.md) |
| Composición por configuración (`PA-05`) | `ContenedorComposicion` (`configuracion/contenedor.ts`) lee `.env` y cablea adaptadores sin tocar `nucleo/` | [ADR-006](adr/ADR-006-integracion-proveedores-y-configuracion.md), [Física](vistas/04-fisica.md) |
| Concurrencia en cupo y cobros (`PA-06`) | Transacciones ACID cortas con `SELECT ... FOR UPDATE` en `Localidad`/`Reserva` y orden canónico `evento → localidades → reservas` | [ADR-005](adr/ADR-005-concurrencia-cupo-y-reloj.md), [cu04](diagramas/secuencias/cu04-reservar-boletas.puml) |
| Boletas seguras y privacidad (`PA-07`) | Códigos aleatorios con `node:crypto` + QR bajo demanda (`qrcode`); consulta protegida con `documento` + código/correo (`S-08`) y consentimiento Ley 1581 (`S-10`) | [ADR-002](adr/ADR-002-backend-nodejs-fastify.md), [ADR-004](adr/ADR-004-persistencia-postgresql-local.md), [ADR-006](adr/ADR-006-integracion-proveedores-y-configuracion.md) |

## 7. Decisiones de diseño

| ADR | Decisión | Estado | Drivers |
|---|---|---|---|
| [ADR-001](adr/ADR-001-estilo-arquitectonico-hexagonal.md) | Adoptar Arquitectura Hexagonal (Puertos y Adaptadores) | Aceptado | `RT-01`, `RT-02`, `RT-03`, `OB-03`, `EAC-01`, `PA-01`, `RN-01`, `RN-03` |
| [ADR-002](adr/ADR-002-backend-nodejs-fastify.md) | Backend sobre Node.js con TypeScript estricto y Fastify | Aceptado | `RT-07`, `RT-02`, `RT-08`, `RT-09`, `EAC-02`, `EAC-04`, `PA-01`, `PA-05`, `PA-07`, `RN-01`, `RN-04` |
| [ADR-003](adr/ADR-003-frontend-react-vite.md) | Interfaz web SPA en React con Vite y TypeScript | Aceptado | `RT-06`, `RT-07`, `RT-05`, `RT-09`, `OB-01`, `OB-06`, `EAC-03`, `EAC-06`, `RN-01`, `RN-04`, `RN-05` |
| [ADR-004](adr/ADR-004-persistencia-postgresql-local.md) | PostgreSQL local nativo (sin Docker) con mapeadores explícitos | Aceptado | `RT-04`, `RT-07`, `RT-08`, `RT-02`, `RT-09`, `OB-02`, `OB-05`, `EAC-02`, `EAC-06`, `PA-02`, `PA-07`, `RN-04` |
| [ADR-005](adr/ADR-005-concurrencia-cupo-y-reloj.md) | Bloqueo pesimista por fila (`FOR UPDATE`) y puerto `PuertoReloj` | Aceptado | `OB-02`, `OB-05`, `EAC-02`, `EAC-03`, `EAC-06`, `RT-04`, `RT-05`, `RN-02`, `RN-05`, `PA-04`, `PA-06` |
| [ADR-006](adr/ADR-006-integracion-proveedores-y-configuracion.md) | Puertos de dominio para externos, enrutamiento de reembolsos y Composition Root por `.env` | Aceptado | `OB-03`, `OB-04`, `OB-05`, `RT-03`, `EAC-01`, `EAC-04`, `EAC-05`, `PA-03`, `PA-05`, `PA-07`, `RN-04`, `RN-05` |

## 8. Requisitos de calidad

| EAC | Atributo | Prioridad | ADR | Se verifica en |
|---|---|---|---|---|
| [EAC-01](drivers.md#eac-01-mantenibilidad-modificabilidad) | Mantenibilidad (modificabilidad) | Alta | `ADR-001`, `ADR-006` | [`CU-05`](../specs/005-pagar-reserva/validacion.md), [`CU-06`](../specs/006-confirmar-pago-asincrono/validacion.md) y [`CU-09`](../specs/009-cancelar-evento/validacion.md) (cambio de proveedor por `.env` con `0` cambios en `nucleo/`) |
| [EAC-02](drivers.md#eac-02-fiabilidad-ausencia-de-fallos-e-integridad-de-cupo) | Fiabilidad (ausencia de fallos e integridad de cupo) | Alta | `ADR-004`, `ADR-005` | [`CU-04`](../specs/004-reservar-boletas/validacion.md) y [`CU-06`](../specs/006-confirmar-pago-asincrono/validacion.md) (20 solicitudes concurrentes sobre último cupo) |
| [EAC-03](drivers.md#eac-03-mantenibilidad-capacidad-de-prueba) | Mantenibilidad (capacidad de prueba) | Alta | `ADR-005` | [`CU-01`](../specs/001-registrar-evento/validacion.md), [`CU-02`](../specs/002-publicar-evento/validacion.md), [`CU-03`](../specs/003-consultar-cartelera/validacion.md), [`CU-04`](../specs/004-reservar-boletas/validacion.md), [`CU-05`](../specs/005-pagar-reserva/validacion.md), [`CU-06`](../specs/006-confirmar-pago-asincrono/validacion.md), [`CU-07`](../specs/007-consultar-reserva-boletas/validacion.md), [`CU-08`](../specs/008-consultar-eventos-admin/validacion.md) y [`CU-09`](../specs/009-cancelar-evento/validacion.md) |
| [EAC-04](drivers.md#eac-04-seguridad-autenticidad-e-integridad) | Seguridad (autenticidad e integridad) | Media | `ADR-002`, `ADR-004` | [`CU-05`](../specs/005-pagar-reserva/validacion.md), [`CU-06`](../specs/006-confirmar-pago-asincrono/validacion.md) y [`CU-07`](../specs/007-consultar-reserva-boletas/validacion.md) (códigos aleatorios 128 bits y QR determinista) |
| [EAC-05](drivers.md#eac-05-compatibilidad-interoperabilidad) | Compatibilidad (interoperabilidad) | Alta | `ADR-006` | [`CU-04`](../specs/004-reservar-boletas/validacion.md) (tarifa estudiante, egresado y doble vínculo SIA) |
| [EAC-06](drivers.md#eac-06-fiabilidad-ausencia-de-fallos-en-cobros) | Fiabilidad (ausencia de fallos en cobros) | Alta | `ADR-005` | [`CU-05`](../specs/005-pagar-reserva/validacion.md), [`CU-06`](../specs/006-confirmar-pago-asincrono/validacion.md) y [`CU-07`](../specs/007-consultar-reserva-boletas/validacion.md) (bloqueo ante pago `pendiente`) |

*(Matriz actualizada tras completar y auditar las validaciones de las Iteraciones 1 y 2 con enlaces directos a cada `validacion.md`.)*

## 9. Riesgos y deuda técnica

| ID | Riesgo o deuda | Origen | Impacto | Respuesta |
|---|---|---|---|---|
| **R-01** | Sobreventa por compras simultáneas de una misma localidad | [vision.md](vision.md), `OB-02` | Reservas por encima del aforo | Transacciones con `SELECT ... FOR UPDATE` sobre `Localidad` (`ADR-005`); validación en `CU-04` |
| **R-02** | El agente de IA importa un adaptador o framework dentro de `nucleo/` | [vision.md](vision.md), `ADR-001` | Violación de `RT-02` (regla de dependencia) | Revisión de `plan.md` y lista de verificación obligatoria en cada PR |
| **R-03** | Tiempo insuficiente en dos iteraciones de una semana | [vision.md](vision.md), `RN-01` | Casos de uso secundarios pendientes | Priorización de `CU-01`..`CU-07` en Iteración 1; documentar lo pendiente en esta tabla |
| **R-04** | Pago `pendiente` o tardío mal modelado | [vision.md](vision.md), `OB-05` | Doble cobro o dinero retenido sin boletas | Bloqueo por estado `pendiente`, secuencia `CU-06` y reloj controlable (`ADR-005`) |
| **R-05** | Detalles de pasarela, SIA o mensajería se filtran al núcleo | [vision.md](vision.md), `OB-03` | No poder cambiar proveedor sin tocar `nucleo/` | Puertos exclusivos con tipos del dominio (`ADR-006`) |
| **R-06** | Un integrante no puede explicar o modificar su parte en sustentación | [vision.md](vision.md), `RN-03` | Pérdida de nota individual | Un commit por tarea, rotación de revisiones y revisión humana obligatoria |
| **R-07** | Exposición indebida de datos o boletas al operar sin contraseña | [vision.md](vision.md), `RN-04` | Fuga de datos personales o falsificación | Exigir `documento` + código/correo (`S-08`) y códigos aleatorios criptográficos (`RT-09`) |
| **R-08** | Interbloqueos (*deadlocks*) al bloquear múltiples tablas en `CU-09` | `ADR-005` | Cancelación fallida bajo carga concurrente | Orden canónico obligatorio de bloqueo (`evento → localidades → reservas`) |
| **R-09** | Error de escritura en `.env` al cambiar adaptadores en demostración | `ADR-006` | Fallo silencioso o arranque inconsistente | Validación estricta de variables en `ContenedorComposicion` al iniciar, abortando con mensaje claro |
| **DT-01** | Eventos en estado `borrador` no son editables tras crearse en un paso | `S-06` ([vision.md](vision.md)) | El organizador debe registrar completo el borrador antes de publicar | Aceptada para el MVP; agregar `CU` de edición de borrador si el cliente lo solicita |
| **DT-02** | Acceso administrativo sin autenticación ni cuentas multi-organizador | `S-04` ([vision.md](vision.md)) | Cualquiera con acceso a `/organizador` en la demo puede gestionar eventos | Aceptada para el MVP por alcance docente; incorporar módulo de autenticación al pasar a producción |
| **DT-03** | Cambiar `PASARELA_ACTIVA`, `MENSAJERIA_ACTIVA` o `MODO_RELOJ` exige reiniciar Node.js | `ADR-006` | Breve interrupción local de segundos al cambiar adaptador | Aceptada conforme a `RT-03` (configuración leída al arrancar) |
| **DT-04** | Validación escenario por escenario en `validacion.md` sin suite de pruebas automatizadas | `RT-08` ([vision.md](vision.md)) | Regresiones futuras requieren re-ejecutar validación manual | Aceptada explícitamente según alcance del curso; incorporar suite automatizada post-entrega |

## 10. Glosario

| Término | Definición | Nombre en el código |
|---|---|---|
| Evento | Actividad cultural con nombre, fecha, hora de inicio (`America/Bogota`), lugar y localidades | `Evento` |
| Estado del evento | Ciclo de vida: `borrador`, `publicado` o `cancelado` | `EstadoEvento` |
| Localidad | Zona del escenario con aforo propio y precio unitario en COP | `Localidad` |
| Comprador | Persona sin contraseña identificada por `documento`, `correo`, `celular` y consentimiento Ley 1581 | `Comprador` |
| Consentimiento de datos | Autorización explícita del comprador para tratamiento de datos personales (`S-10`, Ley 1581) | `consentimientoDatos` |
| Tipo de público | Clasificación académica consultada al SIA: `ESTUDIANTE` (50 %), `EGRESADO` (30 %), `AMBOS` (50 %) o `EXTERNO` (0 %) | `TipoPublico` |
| Reserva | Apartado temporal de 1 a 4 boletas en una localidad por 10 minutos | `Reserva` |
| Estado de reserva | Ciclo de vida: `vigente`, `pagada`, `vencida` o `cancelada` | `EstadoReserva` |
| Fecha de expiración | Instante límite de vigencia (`fechaCreacion + 10 min`) evaluado contra `PuertoReloj` | `expiraEn` |
| Pago | Transacción o intento de cobro asociado a una reserva | `Pago` |
| Estado del pago | Ciclo de vida: `pendiente`, `aprobado`, `rechazado` o `reembolsado` | `EstadoPago` |
| Identificador de pasarela | Nombre de la pasarela con la que se cobró un pago, preservado para reembolsos por el mismo medio (`S-09`) | `pasarelaId` |
| Referencia externa | Identificador de transacción devuelto por el adaptador de pasarela | `referenciaExterna` |
| Boleta | Comprobante individual de entrada emitido tras aprobar el pago | `Boleta` |
| Estado de boleta | Ciclo de vida: `emitida` o `anulada` | `EstadoBoleta` |
| Código único de boleta | Identificador criptográfico aleatorio no consecutivo a partir del cual se genera el QR | `codigoUnico` |
| Puertos de entrada | Contratos primarios del núcleo expuestos a los controladores HTTP y webhook | `PuertoGestionEventos`, `PuertoConsultaBoleteria`, `PuertoReservarBoletas`, `PuertoPagarReserva`, `PuertoConfirmarPagoAsincrono` |
| Puertos de salida | Contratos secundarios segregados definidos en `nucleo/puertos/salida/` | `RepositorioEventos`, `RepositorioReservas`, `RepositorioPagosYBoletas`, `GestorTransacciones`, `PuertoPasarelaPago`, `PuertoMensajeria`, `PuertoSIA`, `PuertoReloj`, `PuertoGeneradorCodigo`, `PuertoGeneradorQR` |
| Raíz de composición | Módulo externo único que lee `.env` y cablea adaptadores, casos de uso y rutas | `ContenedorComposicion` |
