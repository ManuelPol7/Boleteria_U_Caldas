# Tareas: 006 Procesar confirmación asíncrona de pago

- [x] T-01 ErrorPagoNoEncontrado y transiciones asíncronas y de reembolso en entidad Pago
      Archivos: src/backend/nucleo/dominio/errores.ts, src/backend/nucleo/dominio/pago.ts
      Escenarios: "Confirmar un pago aprobado dentro del plazo de vigencia y antes del inicio del evento", "Registrar un rechazo asíncrono con la reserva aún vigente y desbloquear el reintento de pago", "Reembolsar automáticamente un pago aprobado tardío cuando ya no hay cupo suficiente en la localidad", "Procesar confirmación asíncrona recibida después de que el organizador canceló el evento", "Ignorar de forma idempotente notificaciones asíncronas duplicadas sobre pagos ya resueltos", "Rechazar notificaciones asíncronas con referencia externa inexistente o pasarela no coincidente", "EAC-06 Impedir cobros duplicados mientras el pago permanece pendiente de confirmación asíncrona"
      Depende de: ninguna

- [x] T-02 Reglas de vencimiento, preservación de cancelación y reactivación tardía en entidad Reserva
      Archivos: src/backend/nucleo/dominio/reserva.ts
      Escenarios: "Registrar un rechazo asíncrono con la reserva aún vigente y desbloquear el reintento de pago", "Registrar un rechazo asíncrono cuando la reserva ya superó su tiempo de expiración", "Confirmar un pago aprobado tardío cuando la reserva ya venció pero aún hay cupo disponible y el evento no ha iniciado", "Reembolsar automáticamente un pago aprobado tardío cuando ya no hay cupo suficiente en la localidad", "Reembolsar automáticamente un pago aprobado recibido en o después de la hora de inicio del evento", "Reembolsar automáticamente un pago aprobado tardío cuando el mismo comprador ya superaría el tope de boletas o de descuento en el evento", "Procesar confirmación asíncrona recibida después de que el organizador canceló el evento"
      Depende de: ninguna

- [x] T-03 Puerto primario PuertoConfirmarPagoAsincrono y DTO explícitos de entrada y salida
      Archivos: src/backend/nucleo/puertos/entrada/puerto-confirmar-pago-asincrono.ts
      Escenarios: "Confirmar un pago aprobado dentro del plazo de vigencia y antes del inicio del evento", "Registrar un rechazo asíncrono con la reserva aún vigente y desbloquear el reintento de pago", "Ignorar de forma idempotente notificaciones asíncronas duplicadas sobre pagos ya resueltos", "Disparar la confirmación asíncrona desde los controles de demostración de la interfaz web en cualquier modo de reloj"
      Depende de: T-01, T-02

- [x] T-04 Contratos de reembolso por pasarelaId en PuertoPasarelaPago y aviso de reembolso en PuertoMensajeria
      Archivos: src/backend/nucleo/puertos/salida/puerto-pasarela-pago.ts, src/backend/nucleo/puertos/salida/puerto-mensajeria.ts
      Escenarios: "Reembolsar automáticamente un pago aprobado tardío cuando ya no hay cupo suficiente en la localidad", "Reembolsar automáticamente un pago aprobado recibido en o después de la hora de inicio del evento", "Reembolsar automáticamente un pago aprobado tardío cuando el mismo comprador ya superaría el tope de boletas o de descuento en el evento", "Procesar confirmación asíncrona recibida después de que el organizador canceló el evento", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo preservando reembolsos por el medio original"
      Depende de: T-01

- [x] T-05 Ampliación de RepositorioPagosYBoletas y RepositorioReservas para bloqueo canónico por webhook
      Archivos: src/backend/nucleo/puertos/salida/repositorio-pagos-y-boletas.ts, src/backend/nucleo/puertos/salida/repositorio-reservas.ts
      Escenarios: "Confirmar un pago aprobado tardío cuando la reserva ya venció pero aún hay cupo disponible y el evento no ha iniciado", "Reembolsar automáticamente un pago aprobado tardío cuando el mismo comprador ya superaría el tope de boletas o de descuento en el evento", "Ignorar de forma idempotente notificaciones asíncronas duplicadas sobre pagos ya resueltos", "Rechazar notificaciones asíncronas con referencia externa inexistente o pasarela no coincidente", "EAC-02 Garantizar cero sobreventa ante confirmaciones tardías y reservas concurrentes sobre el último cupo"
      Depende de: T-01, T-02

- [x] T-06 Caso de uso ConfirmarPagoAsincronoUseCase con idempotencia, emisión QR y reembolso automático
      Archivos: src/backend/nucleo/casos-uso/confirmar-pago-asincrono.ts
      Escenarios: "Confirmar un pago aprobado dentro del plazo de vigencia y antes del inicio del evento", "Registrar un rechazo asíncrono con la reserva aún vigente y desbloquear el reintento de pago", "Registrar un rechazo asíncrono cuando la reserva ya superó su tiempo de expiración", "Confirmar un pago aprobado tardío cuando la reserva ya venció pero aún hay cupo disponible y el evento no ha iniciado", "Reembolsar automáticamente un pago aprobado tardío cuando ya no hay cupo suficiente en la localidad", "Reembolsar automáticamente un pago aprobado recibido en o después de la hora de inicio del evento", "Reembolsar automáticamente un pago aprobado tardío cuando el mismo comprador ya superaría el tope de boletas o de descuento en el evento", "Procesar confirmación asíncrona recibida después de que el organizador canceló el evento", "Ignorar de forma idempotente notificaciones asíncronas duplicadas sobre pagos ya resueltos", "Rechazar notificaciones asíncronas con referencia externa inexistente o pasarela no coincidente", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo preservando reembolsos por el medio original", "EAC-02 Garantizar cero sobreventa ante confirmaciones tardías y reservas concurrentes sobre el último cupo", "EAC-03 Validar confirmación tardía y reembolso por inicio del evento con reloj controlable sin espera en tiempo real", "EAC-04 Emitir boletas con códigos únicos criptográficos y QR determinista en confirmaciones asíncronas aprobadas", "EAC-06 Impedir cobros duplicados mientras el pago permanece pendiente de confirmación asíncrona"
      Depende de: T-03, T-04, T-05

- [x] T-07 Índice único de referencia externa por pasarela en esquema.sql y mapeo en mapeador-pago-boleta
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/esquema.sql, src/backend/adaptadores/salida/persistencia-postgres/mapeador-pago-boleta.ts
      Escenarios: "Ignorar de forma idempotente notificaciones asíncronas duplicadas sobre pagos ya resueltos", "Rechazar notificaciones asíncronas con referencia externa inexistente o pasarela no coincidente", "EAC-04 Emitir boletas con códigos únicos criptográficos y QR determinista en confirmaciones asíncronas aprobadas", "EAC-06 Impedir cobros duplicados mientras el pago permanece pendiente de confirmación asíncrona"
      Depende de: T-05

- [x] T-08 Consultas y bloqueo canónico SELECT ... FOR UPDATE para confirmación asíncrona en repositorios PostgreSQL
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-pagos-y-boletas-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts
      Escenarios: "Confirmar un pago aprobado dentro del plazo de vigencia y antes del inicio del evento", "Registrar un rechazo asíncrono con la reserva aún vigente y desbloquear el reintento de pago", "Registrar un rechazo asíncrono cuando la reserva ya superó su tiempo de expiración", "Confirmar un pago aprobado tardío cuando la reserva ya venció pero aún hay cupo disponible y el evento no ha iniciado", "Reembolsar automáticamente un pago aprobado tardío cuando ya no hay cupo suficiente en la localidad", "Reembolsar automáticamente un pago aprobado tardío cuando el mismo comprador ya superaría el tope de boletas o de descuento en el evento", "Procesar confirmación asíncrona recibida después de que el organizador canceló el evento", "EAC-02 Garantizar cero sobreventa ante confirmaciones tardías y reservas concurrentes sobre el último cupo"
      Depende de: T-07

- [x] T-09 Reembolso simulado en AdaptadorPasarelaA/B y CatalogoPasarelas enrutado por pasarelaId
      Archivos: src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-a.ts, src/backend/adaptadores/salida/pasarelas/adaptador-pasarela-b.ts, src/backend/adaptadores/salida/pasarelas/catalogo-pasarelas.ts
      Escenarios: "Reembolsar automáticamente un pago aprobado tardío cuando ya no hay cupo suficiente en la localidad", "Reembolsar automáticamente un pago aprobado recibido en o después de la hora de inicio del evento", "Reembolsar automáticamente un pago aprobado tardío cuando el mismo comprador ya superaría el tope de boletas o de descuento en el evento", "Procesar confirmación asíncrona recibida después de que el organizador canceló el evento", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo preservando reembolsos por el medio original"
      Depende de: T-04

- [ ] T-10 Notificación de reembolso automático en AdaptadorMensajeriaConsola y AdaptadorMensajeriaArchivo
      Archivos: src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-consola.ts, src/backend/adaptadores/salida/mensajeria/adaptador-mensajeria-archivo.ts
      Escenarios: "Reembolsar automáticamente un pago aprobado tardío cuando ya no hay cupo suficiente en la localidad", "Reembolsar automáticamente un pago aprobado recibido en o después de la hora de inicio del evento", "Reembolsar automáticamente un pago aprobado tardío cuando el mismo comprador ya superaría el tope de boletas o de descuento en el evento", "Procesar confirmación asíncrona recibida después de que el organizador canceló el evento", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo preservando reembolsos por el medio original"
      Depende de: T-04

- [ ] T-11 ControladorWebhookPasarela (POST /api/webhooks/pagos/:pasarelaId) y mapeo HTTP de ErrorPagoNoEncontrado
      Archivos: src/backend/adaptadores/entrada/http/controlador-webhook.ts, src/backend/adaptadores/entrada/http/traductor-errores-http.ts
      Escenarios: "Confirmar un pago aprobado dentro del plazo de vigencia y antes del inicio del evento", "Registrar un rechazo asíncrono con la reserva aún vigente y desbloquear el reintento de pago", "Ignorar de forma idempotente notificaciones asíncronas duplicadas sobre pagos ya resueltos", "Rechazar notificaciones asíncronas con referencia externa inexistente o pasarela no coincidente"
      Depende de: T-03

- [ ] T-12 Ensamblaje de CatalogoPasarelas, ConfirmarPagoAsincronoUseCase y ControladorWebhookPasarela en ContenedorComposicion
      Archivos: src/backend/configuracion/contenedor.ts
      Escenarios: "Confirmar un pago aprobado dentro del plazo de vigencia y antes del inicio del evento", "EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo preservando reembolsos por el medio original", "EAC-03 Validar confirmación tardía y reembolso por inicio del evento con reloj controlable sin espera en tiempo real"
      Depende de: T-06, T-08, T-09, T-10, T-11

- [ ] T-13 Simulador web de confirmación asíncrona en React disponible en cualquier modo de reloj
      Archivos: src/frontend/src/servicios/api.ts, src/frontend/src/componentes/SimuladorWebhookDemo.tsx, src/frontend/src/paginas/PagarReserva.tsx, src/frontend/src/App.tsx
      Escenarios: "Confirmar un pago aprobado dentro del plazo de vigencia y antes del inicio del evento", "Registrar un rechazo asíncrono con la reserva aún vigente y desbloquear el reintento de pago", "Reembolsar automáticamente un pago aprobado tardío cuando ya no hay cupo suficiente en la localidad", "Reembolsar automáticamente un pago aprobado recibido en o después de la hora de inicio del evento", "Disparar la confirmación asíncrona desde los controles de demostración de la interfaz web en cualquier modo de reloj", "EAC-03 Validar confirmación tardía y reembolso por inicio del evento con reloj controlable sin espera en tiempo real"
      Depende de: T-12

- [ ] T-14 Validación funcional y arquitectónica extremo a extremo de la spec 006
      Archivos: specs/006-confirmar-pago-asincrono/validacion.md
      Escenarios: Todos los 16 escenarios de specs/006-confirmar-pago-asincrono/spec.md (incluyendo concurrencia sobre último cupo, reloj controlable y cambio de PASARELA_ACTIVA y MENSAJERIA_ACTIVA en .env con 0 cambios en nucleo/)
      Depende de: T-13
