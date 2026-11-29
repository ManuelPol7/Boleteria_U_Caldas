- [ ] T-01 Definir las invariantes de Reserva para pago
      Archivos: src/backend/nucleo/dominio/reserva.ts
      Escenarios: Rechazar el pago de una reserva vencida; Rechazar el pago después de iniciarse la hora del evento; Rechazar un intento aprobado o pendiente si la reserva ya está pagada
      Depende de: ninguna

- [ ] T-02 Definir estados e invariantes de Pago
      Archivos: src/backend/nucleo/dominio/pago.ts
      Escenarios: Rechazar el cobro y conservar la reserva vigente para reintentar; Mantener el pago pendiente y bloquear nuevos intentos; Rechazar un nuevo cobro mientras exista un pago pendiente; Evitar cobro duplicado ante cualquier pago pendiente
      Depende de: ninguna

- [ ] T-03 Definir la entidad Boleta y su asociación al comprador
      Archivos: src/backend/nucleo/dominio/boleta.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Generar códigos y QR seguros en cada boleta aprobada; Rechazar un intento aprobado o pendiente si la reserva ya está pagada
      Depende de: ninguna

- [ ] T-04 Crear el puerto de entrada para iniciar el pago
      Archivos: src/backend/nucleo/puertos/entrada/puerto-pagar-reserva.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el cobro y conservar la reserva vigente para reintentar; Mantener el pago pendiente y bloquear nuevos intentos; Información económica obligatoria antes de cobrar
      Depende de: ninguna

- [ ] T-05 Crear el puerto de lectura y escritura de reservas
      Archivos: src/backend/nucleo/puertos/salida/repositorio-reservas.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el pago de una reserva vencida; Impedir pagos simultáneos duplicados sobre la misma reserva
      Depende de: T-01

- [ ] T-06 Crear el puerto de pagos y boletas
      Archivos: src/backend/nucleo/puertos/salida/repositorio-pagos-y-boletas.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el cobro y conservar la reserva vigente para reintentar; Mantener el pago pendiente y bloquear nuevos intentos
      Depende de: T-02, T-03

- [ ] T-07 Crear el puerto de transacciones
      Archivos: src/backend/nucleo/puertos/salida/gestor-transacciones.ts
      Escenarios: Impedir pagos simultáneos duplicados sobre la misma reserva; Evitar cobro duplicado ante cualquier pago pendiente
      Depende de: ninguna

- [ ] T-08 Crear el puerto de pasarela de pago
      Archivos: src/backend/nucleo/puertos/salida/puerto-pasarela-pago.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el cobro y conservar la reserva vigente para reintentar; Mantener el pago pendiente y bloquear nuevos intentos; Cambiar pasarela y mensajería por configuración sin modificar el núcleo
      Depende de: T-02

- [ ] T-09 Crear el puerto de reloj
      Archivos: src/backend/nucleo/puertos/salida/puerto-reloj.ts
      Escenarios: Validar vencimiento y cierre de venta con reloj controlable sin espera real
      Depende de: ninguna

- [ ] T-10 Crear el puerto de generación de códigos
      Archivos: src/backend/nucleo/puertos/salida/puerto-generador-codigo.ts
      Escenarios: Generar códigos y QR seguros en cada boleta aprobada
      Depende de: T-03

- [ ] T-11 Crear el puerto de generación de QR
      Archivos: src/backend/nucleo/puertos/salida/puerto-generador-qr.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Generar códigos y QR seguros en cada boleta aprobada
      Depende de: T-03

- [ ] T-12 Crear el puerto de mensajería
      Archivos: src/backend/nucleo/puertos/salida/puerto-mensajeria.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Cambiar pasarela y mensajería por configuración sin modificar el núcleo
      Depende de: ninguna

- [ ] T-13 Implementar el caso de uso PagarReserva
      Archivos: src/backend/nucleo/casos-uso/pagar-reserva.ts
      Escenarios: Todos los escenarios funcionales y EAC-03, EAC-04, EAC-06 de la especificación
      Depende de: T-01, T-02, T-03, T-04, T-05, T-06, T-07, T-08, T-09, T-10, T-11, T-12

- [ ] T-14 Implementar el mapeador de reservas y pagos
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/mapeadores-pago-reserva.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el cobro y conservar la reserva vigente para reintentar
      Depende de: T-01, T-02, T-05, T-06

- [ ] T-15 Implementar la persistencia PostgreSQL de reservas
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el pago de una reserva vencida; Impedir pagos simultáneos duplicados sobre la misma reserva
      Depende de: T-05, T-14

- [ ] T-16 Implementar la persistencia PostgreSQL de pagos y boletas
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-pagos-y-boletas-postgres.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el cobro y conservar la reserva vigente para reintentar; Mantener el pago pendiente y bloquear nuevos intentos
      Depende de: T-06, T-14

- [ ] T-17 Implementar el gestor de transacciones PostgreSQL
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/gestor-transacciones-postgres.ts
      Escenarios: Impedir pagos simultáneos duplicados sobre la misma reserva; Evitar cobro duplicado ante cualquier pago pendiente
      Depende de: T-07, T-15, T-16

- [ ] T-18 Completar el adaptador Pasarela A
      Archivos: src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-a.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el cobro y conservar la reserva vigente para reintentar; Mantener el pago pendiente y bloquear nuevos intentos
      Depende de: T-08

- [ ] T-19 Completar el adaptador Pasarela B
      Archivos: src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-b.ts
      Escenarios: Cambiar pasarela y mensajería por configuración sin modificar el núcleo
      Depende de: T-08

- [ ] T-20 Implementar el generador criptográfico de códigos y QR
      Archivos: src/backend/adaptadores/salida/qr/adaptador-generador-boleta-qr.ts
      Escenarios: Generar códigos y QR seguros en cada boleta aprobada
      Depende de: T-10, T-11

- [ ] T-21 Implementar mensajería por consola
      Archivos: src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-consola.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas
      Depende de: T-12

- [ ] T-22 Implementar mensajería por archivo
      Archivos: src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-archivo.ts
      Escenarios: Cambiar pasarela y mensajería por configuración sin modificar el núcleo
      Depende de: T-12

- [ ] T-23 Implementar los adaptadores de reloj
      Archivos: src/backend/adaptadores/salida/reloj/adaptador-reloj-sistema.ts, src/backend/adaptadores/salida/reloj/adaptador-reloj-controlable.ts
      Escenarios: Validar vencimiento y cierre de venta con reloj controlable sin espera real
      Depende de: T-09

- [ ] T-24 Exponer POST /reservas/{codigo}/pagos
      Archivos: src/backend/adaptadores/entrada/http/controlador-comprador.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el cobro y conservar la reserva vigente para reintentar; Mantener el pago pendiente y bloquear nuevos intentos; Rechazar el pago de una reserva vencida; Rechazar el pago después de iniciarse la hora del evento; Impedir pagos simultáneos duplicados sobre la misma reserva; Rechazar un intento aprobado o pendiente si la reserva ya está pagada; Información económica obligatoria antes de cobrar
      Depende de: T-13

- [ ] T-25 Registrar las rutas Fastify de pagos
      Archivos: src/backend/adaptadores/entrada/http/rutas-pago.ts
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el cobro y conservar la reserva vigente para reintentar; Mantener el pago pendiente y bloquear nuevos intentos
      Depende de: T-24

- [ ] T-26 Completar el Composition Root de pago
      Archivos: src/backend/configuracion/contenedor.ts
      Escenarios: Cambiar pasarela y mensajería por configuración sin modificar el núcleo; Todos los escenarios técnicos que requieren proveedores configurados
      Depende de: T-13, T-17, T-18, T-19, T-20, T-21, T-22, T-23

- [ ] T-27 Añadir el resumen económico previo al cobro
      Archivos: src/frontend/src/paginas/PagarReserva.tsx
      Escenarios: Información económica obligatoria antes de cobrar
      Depende de: T-24

- [ ] T-28 Mostrar resultados y errores del pago en la SPA
      Archivos: src/frontend/src/paginas/PagarReserva.tsx
      Escenarios: Aprobar el pago de una reserva vigente y emitir sus boletas; Rechazar el cobro y conservar la reserva vigente para reintentar; Mantener el pago pendiente y bloquear nuevos intentos; Rechazar el pago de una reserva vencida; Rechazar el pago después de iniciarse la hora del evento; Rechazar un intento aprobado o pendiente si la reserva ya está pagada
      Depende de: T-27

- [ ] T-29 Validar CU-05 y producir evidencia
      Archivos: specs/005-pagar-reserva/validacion.md
      Escenarios: Todos los escenarios de specs/005-pagar-reserva/spec.md
      Depende de: T-25, T-26, T-28
