# ADR-006: Integrar pasarelas, mensajería y SIA mediante puertos de dominio ensamblados por configuración

## Estado

Aceptado (2026-11-28)

## Contexto

El objetivo central del sistema (`OB-03`, `RT-03`, `EAC-01`, `PA-03`, `PA-05`) exige cambiar o integrar la pasarela de pago y el servicio de mensajería mediante configuración sin modificar ningún archivo del núcleo (`R-05`), además de consultar descuentos académicos en el SIA sin acoplar el dominio a esquemas externos (`OB-04`, `EAC-05`, `S-02`). Asimismo, el modelo de pagos debe soportar resultados `aprobado`, `rechazado` y `pendiente` (`CU-05`), confirmaciones asíncronas tardías (`CU-06`), reembolsos por el mismo medio de pago aun si cambió la pasarela activa en configuración (`OB-05`, `RN-05`, `S-09`), y proteger los datos personales del comprador en notificaciones y consultas sin contraseña (`RN-04`, `EAC-04`, `PA-07`, `S-08`).

## Alternativas consideradas

- **A) Puertos de salida propios del dominio + registro de adaptadores de pasarela por identificador + raíz de composición (*Composition Root*) guiada por `.env`.** El núcleo define `PuertoPasarelaPago`, `PuertoMensajeria` y `PuertoSIA` usando tipos exclusivos del dominio. Al arrancar, el módulo `configuracion/` lee `.env` (`PASARELA_ACTIVA`, `MENSAJERIA_ACTIVA`, `MODO_RELOJ`) e inyecta los adaptadores simulados correspondientes (al menos dos pasarelas y dos canales/implementaciones de mensajería que registran en consola o archivo de log según `S-01`). Además, cada pago guarda el identificador de la pasarela con que se procesó (`S-09`), permitiendo enrutar reembolsos futuros (`CU-06`, `CU-09`) al adaptador original mediante un catálogo de pasarelas registradas sin alterar el núcleo.
- **B) Condicionales (`if / switch`) dentro de los casos de uso según el proveedor configurado.** Fácil de escribir inicialmente, pero obliga a editar los casos de uso cada vez que se agrega un proveedor, violando `RT-02`, `RT-03`, SOLID (OCP) y `EAC-01`.
- **C) Inyectar una única pasarela activa y usarla también para todos los reembolsos históricos.** Cumple el cambio simple para cobros nuevos, pero falla en `RN-05` y `S-09` si se cancela un evento (`CU-09`) cuyas boletas fueron cobradas previamente con otra pasarela.

## Decisión

Se elige la opción **A)**. Se definen contratos agnósticos en `nucleo/puertos/salida/`:
1. `PuertoPasarelaPago`: iniciar cobro (`aprobado | rechazado | pendiente` + referencia) y ejecutar reembolso resolviendo el medio registrado en el pago (`S-09`) a través del adaptador compuesto `EnrutadorPasarelas` (que delega cobros nuevos a `PASARELA_ACTIVA` y enruta reembolsos históricos según `pago.pasarelaId` hacia `AdaptadorPasarelaA` o `AdaptadorPasarelaB`); para `CU-06`, un adaptador HTTP de entrada traduce la notificación de pago tardío al comando estándar del puerto `PuertoConfirmarPagoTardio`.
2. `PuertoMensajeria`: enviar notificación de boletas (con QR) o de reembolso/cancelación usando plantillas simuladas en consola o archivo de registro (`S-01`).
3. `PuertoSIA`: consultar vínculo por `documento` y devolver el tipo de público del dominio (`ESTUDIANTE`, `EGRESADO`, `AMBOS`, `EXTERNO`).

La selección de adaptadores activos ocurre únicamente en `configuracion/contenedor.ts` al leer variables de entorno (`.env`). En `CU-07`, la consulta web exige coincidencia exacta de `documento` y código de reserva/correo (`S-08`) para resguardar `RN-04` (Ley 1581 de 2012).

## Consecuencias

### Positivas

- Cumple `OB-03`, `RT-03` y `EAC-01`: alternar entre Pasarela A y Pasarela B o cambiar el adaptador de mensajería requiere editar solo `.env` y reiniciar el proceso, con `0` archivos tocados en `nucleo/`.
- Cumple `EAC-05` (`OB-04`) y `EAC-06` (`OB-05`, `RN-05`): desacopla el formato del SIA y garantiza reembolsos por el mismo medio original incluso tras cambiar la pasarela predeterminada.
- Cumple `RN-04` y `EAC-04`: centraliza la minimización y validación de datos personales sin exponer compradores de terceros.

### Negativas y costos aceptados

- Cambiar de adaptador por `.env` requiere reiniciar el proceso de Node.js para que la raíz de composición vuelva a leer la configuración (aceptable según `RT-03`: configuración leída al arrancar).
- Cada nueva pasarela con confirmación asíncrona requiere tanto su adaptador de salida (cobro/reembolso) como su traductor de entrada para el webhook de `CU-06`.

### Riesgos asumidos

- Error de escritura en los valores de `.env` al cambiar de adaptador en la demostración. Mitigación: validar al arranque todos los nombres de adaptadores configurados y abortar el inicio con un mensaje claro indicando los valores válidos (`RT-08`).

### Vistas que modifica

[Contexto](../contexto.md) (pasarela, mensajería y SIA como sistemas externos), [Lógica](../vistas/01-logica.md) (`pasarelaId` en `Pago` y `tipoPublico` en `Comprador`), [Procesos](../vistas/02-procesos.md) (adaptadores simulados y lectura de `.env`), [Desarrollo](../vistas/03-desarrollo.md) (puertos de salida, `EnrutadorPasarelas`, adaptadores simulados y `ContenedorComposicion`) y [Física](../vistas/04-fisica.md) (variables `.env` y logs locales en el nodo servidor).
