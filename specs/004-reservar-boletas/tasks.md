# Tareas: 004 Reservar boletas

- [ ] T-01 Entidad Comprador, errores de dominio y validación de datos de contacto
      Archivos: src/backend/nucleo/dominio/comprador.ts, src/backend/nucleo/dominio/errores.ts
      Escenarios: Reservar boletas exitosamente para comprador externo a tarifa plena; Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581; Rechazar la reserva cuando los datos de contacto del comprador son incompletos o inválidos; EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo
      Depende de: ninguna

- [ ] T-02 Entidad Reserva e invariantes de cantidad (1..4), ventana de 10 min y tarifas
      Archivos: src/backend/nucleo/dominio/reserva.ts
      Escenarios: Reservar boletas exitosamente para comprador externo a tarifa plena; Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta; Reservar boletas aplicando el 30 % de descuento a egresado verificado en el SIA en máximo 1 boleta; Reservar boletas con doble vínculo estudiante y egresado aplicando el beneficio mayor (50 %) en 1 boleta; Rechazar la reserva cuando la cantidad de boletas por reserva está fuera del rango permitido de 1 a 4; Liberar automáticamente el cupo de reservas expiradas al evaluar la disponibilidad; EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real
      Depende de: T-01

- [ ] T-03 Invariantes en Evento y Localidad para cupo atómico, cierre de venta y tope de 4 boletas
      Archivos: src/backend/nucleo/dominio/evento.ts, src/backend/nucleo/dominio/localidad.ts
      Escenarios: No aplicar descuento en una segunda reserva del mismo evento si el comprador ya usó el beneficio; Rechazar la reserva cuando supera el tope acumulado de 4 boletas por comprador en el mismo evento; Rechazar la reserva por falta de cupo disponible en la localidad; Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento; Rechazar la reserva si el evento no está en estado publicado; EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo
      Depende de: T-02

- [ ] T-04 Puerto de entrada PuertoReservarBoletas y DTOs de comando y resultado
      Archivos: src/backend/nucleo/puertos/entrada/puerto-reservar-boletas.ts
      Escenarios: Reservar boletas exitosamente para comprador externo a tarifa plena; Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta; Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581; Rechazar la reserva cuando los datos de contacto del comprador son incompletos o inválidos
      Depende de: T-01, T-02

- [ ] T-05 Puertos secundarios PuertoSIA, PuertoReloj, GestorTransacciones, RepositorioEventos y RepositorioReservas
      Archivos: src/backend/nucleo/puertos/salida/puerto-sia.ts, src/backend/nucleo/puertos/salida/puerto-reloj.ts, src/backend/nucleo/puertos/salida/gestor-transacciones.ts, src/backend/nucleo/puertos/salida/repositorio-eventos.ts, src/backend/nucleo/puertos/salida/repositorio-reservas.ts
      Escenarios: EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo; EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real; EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo; Liberar automáticamente el cupo de reservas expiradas al evaluar la disponibilidad
      Depende de: T-01, T-02, T-03

- [ ] T-06 Caso de uso ReservarBoletasUseCase con orquestación transaccional y reglas de negocio
      Archivos: src/backend/nucleo/casos-uso/reservar-boletas.ts
      Escenarios: Reservar boletas exitosamente para comprador externo a tarifa plena; Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta; Reservar boletas aplicando el 30 % de descuento a egresado verificado en el SIA en máximo 1 boleta; Reservar boletas con doble vínculo estudiante y egresado aplicando el beneficio mayor (50 %) en 1 boleta; No aplicar descuento en una segunda reserva del mismo evento si el comprador ya usó el beneficio; Rechazar la reserva cuando supera el tope acumulado de 4 boletas por comprador en el mismo evento; Rechazar la reserva cuando la cantidad de boletas por reserva está fuera del rango permitido de 1 a 4; Rechazar la reserva por falta de cupo disponible en la localidad; Liberar automáticamente el cupo de reservas expiradas al evaluar la disponibilidad; Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento; Rechazar la reserva si el evento no está en estado publicado; Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581; Rechazar la reserva cuando los datos de contacto del comprador son incompletos o inválidos; EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo; EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real; EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo
      Depende de: T-04, T-05

- [ ] T-07 Adaptador del SIA simulado con catálogo semilla y traducción de tipos
      Archivos: src/backend/adaptadores/salida/sia/adaptador-sia-simulado.ts, src/backend/adaptadores/salida/sia/datos-semilla-sia.ts
      Escenarios: Reservar boletas exitosamente para comprador externo a tarifa plena; Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta; Reservar boletas aplicando el 30 % de descuento a egresado verificado en el SIA en máximo 1 boleta; Reservar boletas con doble vínculo estudiante y egresado aplicando el beneficio mayor (50 %) en 1 boleta; EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo
      Depende de: T-05

- [ ] T-08 Adaptadores de reloj del sistema y reloj controlable de demostración
      Archivos: src/backend/adaptadores/salida/reloj/adaptador-reloj-sistema.ts, src/backend/adaptadores/salida/reloj/adaptador-reloj-controlable.ts, src/backend/adaptadores/salida/reloj/control-reloj-demo.ts
      Escenarios: EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real; Liberar automáticamente el cupo de reservas expiradas al evaluar la disponibilidad; Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento
      Depende de: T-05

- [ ] T-09 Esquema SQL, mapeadores explícitos y repositorios PostgreSQL con SELECT ... FOR UPDATE
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/esquema.sql, src/backend/adaptadores/salida/persistencia-postgres/mapeador-reserva.ts, src/backend/adaptadores/salida/persistencia-postgres/mapeador-comprador.ts, src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/gestor-transacciones-postgres.ts
      Escenarios: Reservar boletas exitosamente para comprador externo a tarifa plena; Liberar automáticamente el cupo de reservas expiradas al evaluar la disponibilidad; EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo
      Depende de: T-05

- [ ] T-10 Controlador HTTP Fastify del comprador (POST /reservas) y mapeo de errores
      Archivos: src/backend/adaptadores/entrada/http/controlador-comprador.ts
      Escenarios: Reservar boletas exitosamente para comprador externo a tarifa plena; Rechazar la reserva cuando la cantidad de boletas por reserva está fuera del rango permitido de 1 a 4; Rechazar la reserva por falta de cupo disponible en la localidad; Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento; Rechazar la reserva si el evento no está en estado publicado; Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581; Rechazar la reserva cuando los datos de contacto del comprador son incompletos o inválidos
      Depende de: T-04, T-06

- [ ] T-11 Raíz de composición ContenedorComposicion y registro de ruta en el servidor Fastify
      Archivos: src/backend/configuracion/contenedor.ts, src/backend/servidor.ts
      Escenarios: Reservar boletas exitosamente para comprador externo a tarifa plena; EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo; EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real; EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo
      Depende de: T-07, T-08, T-09, T-10

- [ ] T-12 Formulario de reserva en la SPA React con cálculo de tarifas, temporizador de 10 min y autorización Ley 1581
      Archivos: src/frontend/src/paginas/PaginaReserva.tsx, src/frontend/src/componentes/FormularioReserva.tsx, src/frontend/src/servicios/api.ts, src/frontend/src/App.tsx
      Escenarios: Reservar boletas exitosamente para comprador externo a tarifa plena; Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta; Reservar boletas aplicando el 30 % de descuento a egresado verificado en el SIA en máximo 1 boleta; Reservar boletas con doble vínculo estudiante y egresado aplicando el beneficio mayor (50 %) en 1 boleta; Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581; Rechazar la reserva por falta de cupo disponible en la localidad; Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento; EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real
      Depende de: T-10, T-11

- [ ] T-13 Validación integral de todos los escenarios con evidencia real en validacion.md
      Archivos: specs/004-reservar-boletas/validacion.md
      Escenarios: Todos los escenarios de spec.md
      Depende de: T-12
