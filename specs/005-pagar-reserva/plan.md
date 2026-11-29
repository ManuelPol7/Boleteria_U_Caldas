# Plan: 005 Pagar una reserva

## Decisiones que aplican

- **ADR-001 / RT-02 / PA-01:** Arquitectura Hexagonal; `nucleo/dominio/`, `nucleo/puertos/` y `nucleo/casos-uso/` no importan adaptadores, `configuracion/`, Fastify, `pg`, `qrcode` ni `node:fs`.
- **ADR-002 / RT-07:** Fastify queda confinado a `src/backend/adaptadores/entrada/http/`; TypeScript estricto en backend y frontend.
- **ADR-003 / RT-06:** La confirmación económica y el resultado del pago se presentan en la SPA React de `src/frontend/`, dentro de la ruta `/`.
- **ADR-004 / RT-04 / PA-02:** PostgreSQL local mediante `pg`, SQL parametrizado y *Data Mappers* explícitos en `src/backend/adaptadores/salida/persistencia-postgres/`.
- **ADR-005 / PA-04 / PA-06 / RT-05 / EAC-06:** Reloj por `PuertoReloj`, transacción corta y bloqueo pesimista con `SELECT ... FOR UPDATE` en el orden canónico `evento → localidades → reservas` (y los pagos asociados a la reserva) para evitar interbloqueos.
- **ADR-006 / RT-03 / PA-03 / PA-05 / S-09:** Pasarela y mensajería son proveedores intercambiables por `.env`; el pago conserva `pasarelaId` para enrutar confirmaciones o reembolsos posteriores.
- **RT-09 / EAC-04 / PA-07:** Los códigos criptográficos y QR se generan solo con adaptadores aprobados; el QR conserva relación determinista con el código único.
- **RN-04 / RN-05:** La pantalla y la API muestran el monto exacto en COP antes del cobro y preservan el estado de reserva ante rechazo o vencimiento sin cobro duplicado.

## Componentes

### Recorrido vertical

- `src/backend/nucleo/dominio/`
  - Definir o completar las invariantes de `Reserva`, `Pago` y `Boleta`.
  - Pagar solo reserva `vigente`: rechazar reserva vencida, evento iniciado, reserva `pagada` y pago `pendiente`.
  - Representar estados `pendiente`, `aprobado`, `rechazado` y `reembolsado` según el Glosario.

- `src/backend/nucleo/puertos/entrada/`
  - Contrato `PuertoPagarReserva` con DTO de entrada y salida para iniciar el pago.
  - La salida debe informar monto exacto en COP, estado del pago y boletas emitidas cuando aplique.

- `src/backend/nucleo/puertos/salida/`
  - `RepositorioReservas` para lectura atómica de reserva y vencimiento.
  - `RepositorioPagosYBoletas` para insertar o actualizar pagos y crear boletas aprobadas.
  - `GestorTransacciones` para el bloque ACID sin exponer `pg`.
  - `PuertoPasarelaPago` para iniciar cobro y conservar `pasarelaId`.
  - `PuertoGeneradorCodigo` y `PuertoGeneradorQR`.
  - `PuertoMensajeria`.
  - `PuertoReloj`.

- `src/backend/nucleo/casos-uso/pagar-reserva.ts`
  - Implementar `PagarReservaUseCase`.
  - Validar primero reloj, vencimiento, hora de inicio, reserva `pagada` y pago `pendiente`.
  - Registrar de forma atómica un único pago `pendiente` antes de invocar la pasarela.
  - Procesar `aprobado`, `rechazado` o `pendiente` sin dejar estados inconsistentes.
  - Emitir exactamente una boleta por cantidad reservada, con código único y QR, solo si el cobro aprueba.

- `src/backend/adaptadores/entrada/http/controlador-comprador.ts`
  - Exponer `POST /reservas/{codigo}/pagos`.
  - Traducir el resultado a errores HTTP y respuestas DTO para 409, 402, 202 y 200 según el escenario.
  - Mostrar el monto exacto en COP antes de iniciar el cobro.

- `src/backend/adaptadores/salida/persistencia-postgres/`
  - Implementar los puertos mediante mapeadores explícitos y SQL parametrizado.
  - Ejecutar `BEGIN`, lectura con `SELECT ... FOR UPDATE` en el orden canónico `evento → localidades → reservas` (y pagos de la reserva), validaciones y cambios en una transacción corta.
  - Insertar el pago `pendiente` y liberar el bloqueo antes de llamar a la pasarela.
  - Actualizar pago, reserva y boletas según el resultado `aprobado` o `rechazado`.

- `src/backend/adaptadores/salida/pasarelas/`
  - Completar `AdaptadorPasarelaA` y `AdaptadorPasarelaB` con el mismo contrato de inicio de cobro.
  - Preservar el identificador configurado en `pasarelaId` y la referencia externa devuelta.

- `src/backend/adaptadores/salida/qr/`
  - Completar `AdaptadorGeneradorBoletaQR` para códigos criptográficos de al menos 128 bits, sin repetición ni consecutividad, y QR determinista por código.

- `src/backend/adaptadores/salida/mensajeria/`
  - Adaptar notificación de boletas aprobadas a consola o archivo según `MENSAJERIA_ACTIVA`.

- `src/backend/adaptadores/salida/reloj/`
  - Usar `AdaptadorRelojSistema` o `AdaptadorRelojControlable` según `MODO_RELOJ`.

- `src/backend/configuracion/contenedor.ts`
  - Cablear `PagarReservaUseCase`, controlador comprador, PostgreSQL, pasarela activa, mensajería activa, reloj, código y QR.
  - Mantener toda la selección de proveedores en el *Composition Root*.

- `src/frontend/`
  - Agregar o completar la experiencia de pago en la ruta `/` para presentar el total exacto antes de confirmar.
  - Mostrar rechazo, reserva vencida, venta cerrada, pago `pendiente` y boletas emitidas con código y QR.

## Flujo

Seguir el diagrama [`cu05-pagar-reserva.puml`](../../docs/diagramas/secuencias/cu05-pagar-reserva.puml):

1. La SPA muestra el monto final exacto y el comprador inicia `POST /reservas/{codigo}/pagos`.
2. El controlador traduce la petición a `PuertoPagarReserva`.
3. `PagarReservaUseCase` abre una transacción y bloquea con `SELECT ... FOR UPDATE` en el orden canónico `evento → localidades → reservas` (y los pagos asociados a la reserva).
4. Consulta `PuertoReloj.ahora()` y rechaza si la reserva venció, el evento inició o ya está `pagada`.
5. Si existe un pago `pendiente`, rechaza sin invocar la pasarela.
6. Si no existe bloqueo previo, registra un pago `pendiente` asociado a la pasarela activa y confirma la transacción.
7. Libera el bloqueo antes de invocar `PuertoPasarelaPago.iniciarCobro`.
8. Ante aprobación, genera códigos y QR, actualiza pago y reserva y crea exactamente las boletas emitidas en otra transacción corta.
9. `PuertoMensajeria` entrega o registra las boletas y QR; la API devuelve 200 a la SPA.
10. Ante rechazo, conserva la reserva `vigente` y registra el pago `rechazado`; devuelve 402 para permitir reintento dentro del plazo.
11. Ante `pendiente`, conserva el pago `pendiente` y devuelve 202; nuevos intentos quedan bloqueados hasta la confirmación asíncrona posterior.

## Fuera de alcance

- Confirmación tardía de pagos pendientes: corresponde a CU-06 y `ConfirmarPagoAsincronoUseCase`.
- Cambio de comportamiento o estado durante cancelación y reembolso masivo: corresponde a CU-09.
- Cambios de reserva, cupo o catálogo: corresponden a CU-03, CU-04 y CU-08.
- Implementación de autenticación administrativa.
- Suite automatizada de pruebas.
- Creación de un ADR nuevo: el diseño propuesto usa decisiones ya aprobadas en ADR-001 a ADR-006.