# Tareas: 004 Reservar boletas

- [ ] T-01 Entidad Comprador, TipoPublico y validación de contacto y consentimiento Ley 1581
      Archivos: src/backend/nucleo/dominio/comprador.ts, src/backend/nucleo/dominio/errores.ts
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581", "Rechazar la reserva cuando los datos de contacto del comprador son incompletos o inválidos", "EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo"
      Depende de: ninguna

- [ ] T-02 Entidad Reserva e invariantes de cantidad (1..4), vigencia de 10 minutos y liquidación de tarifas en COP
      Archivos: src/backend/nucleo/dominio/reserva.ts
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta", "Reservar boletas aplicando el 30 % de descuento a egresado verificado en el SIA en máximo 1 boleta", "Reservar boletas con doble vínculo estudiante y egresado aplicando el beneficio mayor (50 %) en 1 boleta", "No aplicar descuento en una segunda reserva del mismo evento si el comprador ya usó el beneficio", "Rechazar la reserva cuando la cantidad de boletas por reserva está fuera del rango permitido de 1 a 4", "EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real"
      Depende de: T-01

- [ ] T-03 Ampliación de invariantes en Evento para elegibilidad de reserva, tope de 4 boletas y 1 descuento por evento
      Archivos: src/backend/nucleo/dominio/evento.ts
      Escenarios: "No aplicar descuento en una segunda reserva del mismo evento si el comprador ya usó el beneficio", "Rechazar la reserva cuando supera el tope acumulado de 4 boletas por comprador en el mismo evento", "Rechazar la reserva por falta de cupo disponible en la localidad", "Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento", "Rechazar la reserva si el evento no está en estado publicado"
      Depende de: T-02

- [ ] T-04 Puerto primario PuertoReservarBoletas y DTO explícitos de entrada y salida
      Archivos: src/backend/nucleo/puertos/entrada/puerto-reservar-boletas.ts
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta", "Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581", "Rechazar la reserva cuando los datos de contacto del comprador son incompletos o inválidos"
      Depende de: T-01, T-02

- [ ] T-05 Puerto secundario PuertoSIA y ampliación de RepositorioEventos y RepositorioReservas para reserva atómica
      Archivos: src/backend/nucleo/puertos/salida/puerto-sia.ts, src/backend/nucleo/puertos/salida/repositorio-eventos.ts, src/backend/nucleo/puertos/salida/repositorio-reservas.ts
      Escenarios: "Liberar automáticamente el cupo de reservas expiradas al evaluar la disponibilidad", "EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo", "EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real", "EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo"
      Depende de: T-01, T-02, T-03

- [ ] T-06 Caso de uso ReservarBoletasUseCase con consulta SIA, expiración de vencidas y control transaccional
      Archivos: src/backend/nucleo/casos-uso/reservar-boletas.ts
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta", "Reservar boletas aplicando el 30 % de descuento a egresado verificado en el SIA en máximo 1 boleta", "Reservar boletas con doble vínculo estudiante y egresado aplicando el beneficio mayor (50 %) en 1 boleta", "No aplicar descuento en una segunda reserva del mismo evento si el comprador ya usó el beneficio", "Rechazar la reserva cuando supera el tope acumulado de 4 boletas por comprador en el mismo evento", "Rechazar la reserva cuando la cantidad de boletas por reserva está fuera del rango permitido de 1 a 4", "Rechazar la reserva por falta de cupo disponible en la localidad", "Liberar automáticamente el cupo de reservas expiradas al evaluar la disponibilidad", "Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento", "Rechazar la reserva si el evento no está en estado publicado", "Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581", "Rechazar la reserva cuando los datos de contacto del comprador son incompletos o inválidos", "EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo", "EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real", "EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo"
      Depende de: T-04, T-05

- [ ] T-07 AdaptadorSIASimulado con datos semilla de estudiantes, egresados y doble vínculo
      Archivos: src/backend/adaptadores/salida/sia/datos-semilla-sia.ts, src/backend/adaptadores/salida/sia/adaptador-sia-simulado.ts
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta", "Reservar boletas aplicando el 30 % de descuento a egresado verificado en el SIA en máximo 1 boleta", "Reservar boletas con doble vínculo estudiante y egresado aplicando el beneficio mayor (50 %) en 1 boleta", "EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo"
      Depende de: T-05

- [ ] T-08 Restricciones e índices de compradores/reservas en esquema.sql y mapeadores explícitos de Comprador y Reserva
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/esquema.sql, src/backend/adaptadores/salida/persistencia-postgres/mapeador-comprador.ts, src/backend/adaptadores/salida/persistencia-postgres/mapeador-reserva.ts
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581"
      Depende de: T-05

- [ ] T-09 Bloqueo canónico SELECT ... FOR UPDATE en RepositorioEventosPostgres y persistencia atómica en RepositorioReservasPostgres
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "No aplicar descuento en una segunda reserva del mismo evento si el comprador ya usó el beneficio", "Rechazar la reserva cuando supera el tope acumulado de 4 boletas por comprador en el mismo evento", "Rechazar la reserva por falta de cupo disponible en la localidad", "Liberar automáticamente el cupo de reservas expiradas al evaluar la disponibilidad", "EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo"
      Depende de: T-08

- [ ] T-10 Endpoint POST /api/reservas en ControladorHTTPComprador y traducción de errores HTTP
      Archivos: src/backend/adaptadores/entrada/http/controlador-comprador.ts
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "Rechazar la reserva cuando la cantidad de boletas por reserva está fuera del rango permitido de 1 a 4", "Rechazar la reserva por falta de cupo disponible en la localidad", "Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento", "Rechazar la reserva si el evento no está en estado publicado", "Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581", "Rechazar la reserva cuando los datos de contacto del comprador son incompletos o inválidos"
      Depende de: T-04, T-06

- [ ] T-11 Ensamblaje de AdaptadorSIASimulado y ReservarBoletasUseCase en ContenedorComposicion
      Archivos: src/backend/configuracion/contenedor.ts
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo", "EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real", "EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo"
      Depende de: T-07, T-09, T-10

- [ ] T-12 Flujo y formulario de reserva en React conectado desde PaginaCartelera con autorización Ley 1581 y resumen en COP
      Archivos: src/frontend/src/servicios/api.ts, src/frontend/src/paginas/PaginaCartelera.tsx, src/frontend/src/componentes/FormularioReserva.tsx, src/frontend/src/paginas/PaginaReserva.tsx, src/frontend/src/App.tsx
      Escenarios: "Reservar boletas exitosamente para comprador externo a tarifa plena", "Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta", "Reservar boletas aplicando el 30 % de descuento a egresado verificado en el SIA en máximo 1 boleta", "Reservar boletas con doble vínculo estudiante y egresado aplicando el beneficio mayor (50 %) en 1 boleta", "Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581", "Rechazar la reserva por falta de cupo disponible en la localidad", "Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento", "EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real"
      Depende de: T-11

- [ ] T-13 Validación funcional y arquitectónica extremo a extremo de la spec 004
      Archivos: specs/004-reservar-boletas/validacion.md
      Escenarios: Todos los 16 escenarios de specs/004-reservar-boletas/spec.md y verificación de reglas arquitectónicas (RT-02, RT-05, ADR-001..ADR-006)
      Depende de: T-12
