# Tareas: 005 Pagar una reserva

- [x] T-01 Entidades Pago y Boleta y ampliación de invariantes de pago en Reserva
      Archivos: src/backend/nucleo/dominio/pago.ts, src/backend/nucleo/dominio/boleta.ts, src/backend/nucleo/dominio/reserva.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "Rechazar el cobro y conservar la reserva vigente para reintentar", "Mantener el pago pendiente y bloquear nuevos intentos", "Rechazar un nuevo cobro mientras exista un pago pendiente", "Rechazar el pago de una reserva vencida", "Rechazar el pago después de iniciarse la hora del evento", "Rechazar un intento aprobado o pendiente si la reserva ya está pagada", "EAC-06 Evitar cobro duplicado ante cualquier pago pendiente"
      Depende de: ninguna

- [ ] T-02 Puerto primario PuertoPagarReserva y DTO explícitos de resumen económico y cobro
      Archivos: src/backend/nucleo/puertos/entrada/puerto-pagar-reserva.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "Rechazar el cobro y conservar la reserva vigente para reintentar", "Mantener el pago pendiente y bloquear nuevos intentos", "Información económica obligatoria antes de cobrar"
      Depende de: T-01

- [ ] T-03 Puertos secundarios PuertoPasarelaPago, PuertoMensajeria y PuertoGeneradorCodigo/QR
      Archivos: src/backend/nucleo/puertos/salida/puerto-pasarela-pago.ts, src/backend/nucleo/puertos/salida/puerto-mensajeria.ts, src/backend/nucleo/puertos/salida/puerto-generador-qr.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo", "EAC-04 Generar códigos y QR seguros en cada boleta aprobada"
      Depende de: T-01

- [ ] T-04 Puerto RepositorioPagosYBoletas y ampliación de RepositorioReservas para bloqueo de pago
      Archivos: src/backend/nucleo/puertos/salida/repositorio-pagos-y-boletas.ts, src/backend/nucleo/puertos/salida/repositorio-reservas.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "Impedir pagos simultáneos duplicados sobre la misma reserva", "EAC-06 Evitar cobro duplicado ante cualquier pago pendiente"
      Depende de: T-01

- [ ] T-05 Caso de uso PagarReservaUseCase con bloqueo corto, cobro en pasarela, emisión QR y mensajería
      Archivos: src/backend/nucleo/casos-uso/pagar-reserva.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "Rechazar el cobro y conservar la reserva vigente para reintentar", "Mantener el pago pendiente y bloquear nuevos intentos", "Rechazar un nuevo cobro mientras exista un pago pendiente", "Rechazar el pago de una reserva vencida", "Rechazar el pago después de iniciarse la hora del evento", "Impedir pagos simultáneos duplicados sobre la misma reserva", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo", "EAC-03 Validar vencimiento y cierre de venta con reloj controlable sin espera real", "EAC-04 Generar códigos y QR seguros en cada boleta aprobada", "EAC-06 Evitar cobro duplicado ante cualquier pago pendiente", "Rechazar un intento aprobado o pendiente si la reserva ya está pagada", "Información económica obligatoria antes de cobrar"
      Depende de: T-02, T-03, T-04

- [ ] T-06 Tablas pagos y boletas en esquema.sql con restricción de pago pendiente único y mapeadores explícitos
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/esquema.sql, src/backend/adaptadores/salida/persistencia-postgres/mapeador-pago-boleta.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "Impedir pagos simultáneos duplicados sobre la misma reserva", "EAC-04 Generar códigos y QR seguros en cada boleta aprobada", "EAC-06 Evitar cobro duplicado ante cualquier pago pendiente"
      Depende de: T-04

- [ ] T-07 RepositorioPagosYBoletasPostgres y ampliación de bloqueo canónico SELECT ... FOR UPDATE en RepositorioReservasPostgres
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-pagos-y-boletas-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "Rechazar el cobro y conservar la reserva vigente para reintentar", "Mantener el pago pendiente y bloquear nuevos intentos", "Rechazar un nuevo cobro mientras exista un pago pendiente", "Impedir pagos simultáneos duplicados sobre la misma reserva", "EAC-06 Evitar cobro duplicado ante cualquier pago pendiente", "Rechazar un intento aprobado o pendiente si la reserva ya está pagada"
      Depende de: T-06

- [ ] T-08 Adaptadores simulados intercambiables AdaptadorPasarelaA y AdaptadorPasarelaB
      Archivos: src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-a.ts, src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-b.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "Rechazar el cobro y conservar la reserva vigente para reintentar", "Mantener el pago pendiente y bloquear nuevos intentos", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo"
      Depende de: T-03

- [ ] T-09 Adaptadores simulados intercambiables AdaptadorMensajeriaConsola y AdaptadorMensajeriaArchivo
      Archivos: src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-consola.ts, src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-archivo.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo"
      Depende de: T-03

- [ ] T-10 AdaptadorGeneradorBoletaQR con códigos criptográficos de 128 bits y renderizado determinista de QR
      Archivos: package.json, src/backend/adaptadores/salida/qr/adaptador-generador-boleta-qr.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "EAC-04 Generar códigos y QR seguros en cada boleta aprobada"
      Depende de: T-03

- [ ] T-11 Endpoints de resumen y POST /api/reservas/:codigo/pagos en ControladorHTTPComprador y cableado por .env en ContenedorComposicion
      Archivos: .env.example, src/backend/adaptadores/entrada/http/controlador-comprador.ts, src/backend/configuracion/contenedor.ts
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "Rechazar el cobro y conservar la reserva vigente para reintentar", "Mantener el pago pendiente y bloquear nuevos intentos", "Rechazar el pago de una reserva vencida", "Rechazar el pago después de iniciarse la hora del evento", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo", "EAC-06 Evitar cobro duplicado ante cualquier pago pendiente", "Información económica obligatoria antes de cobrar"
      Depende de: T-05, T-07, T-08, T-09, T-10

- [ ] T-12 Vista PagarReserva en React con información económica previa en COP, visualización de boletas QR y manejo de reintentos/pendiente
      Archivos: src/frontend/src/servicios/api.ts, src/frontend/src/paginas/PaginaReserva.tsx, src/frontend/src/paginas/PagarReserva.tsx, src/frontend/src/App.tsx
      Escenarios: "Aprobar el pago de una reserva vigente y emitir sus boletas", "Rechazar el cobro y conservar la reserva vigente para reintentar", "Mantener el pago pendiente y bloquear nuevos intentos", "Rechazar un nuevo cobro mientras exista un pago pendiente", "Rechazar el pago de una reserva vencida", "Rechazar el pago después de iniciarse la hora del evento", "EAC-03 Validar vencimiento y cierre de venta con reloj controlable sin espera real", "Rechazar un intento aprobado o pendiente si la reserva ya está pagada", "Información económica obligatoria antes de cobrar"
      Depende de: T-11

- [ ] T-13 Validación funcional y arquitectónica extremo a extremo de la spec 005
      Archivos: specs/005-pagar-reserva/validacion.md
      Escenarios: Todos los 13 escenarios de specs/005-pagar-reserva/spec.md (incluyendo cambio de PASARELA_ACTIVA y MENSAJERIA_ACTIVA en .env con 0 cambios en nucleo/)
      Depende de: T-12
