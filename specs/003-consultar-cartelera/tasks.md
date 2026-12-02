# Tareas: 003 Consultar cartelera

- [x] T-01 Cálculo de cupo disponible en Localidad y reglas de cierre de venta y orden cronológico en Evento
      Archivos: src/backend/nucleo/dominio/localidad.ts, src/backend/nucleo/dominio/evento.ts
      Escenarios: "Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro", "Desempatar por identificador de registro cuando dos eventos publicados coinciden en fecha y hora de inicio", "Calcular el cupo disponible por localidad descontando solo boletas pagadas y reservas vigentes no expiradas", "Mantener visibles en la cartelera el evento y la localidad cuando el cupo disponible llega a cero", "Mantener visible con indicación de venta cerrada un evento publicado cuya hora de inicio ya llegó o pasó", "EAC-03 Reflejar de inmediato en la cartelera la liberación de cupo vencido y el cierre de venta adelantando el reloj controlable sin espera en tiempo real"
      Depende de: ninguna

- [x] T-02 Puertos secundarios RepositorioEventos (listado de publicados) y RepositorioReservas (ocupación por localidad)
      Archivos: src/backend/nucleo/puertos/salida/repositorio-eventos.ts, src/backend/nucleo/puertos/salida/repositorio-reservas.ts
      Escenarios: "Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro", "Mostrar cartelera vacía cuando no existen eventos publicados", "Ocultar en la cartelera pública únicamente los eventos en estado borrador y los eventos cancelados", "Calcular el cupo disponible por localidad descontando solo boletas pagadas y reservas vigentes no expiradas", "EAC-03 Reflejar de inmediato en la cartelera la liberación de cupo vencido y el cierre de venta adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-01

- [x] T-03 Puerto primario PuertoConsultaBoleteria y DTO explícitos de entrada/salida de cartelera
      Archivos: src/backend/nucleo/puertos/entrada/puerto-consulta-boleteria.ts
      Escenarios: "Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro", "Mostrar cartelera vacía cuando no existen eventos publicados", "Mantener visibles en la cartelera el evento y la localidad cuando el cupo disponible llega a cero", "Mantener visible con indicación de venta cerrada un evento publicado cuya hora de inicio ya llegó o pasó"
      Depende de: T-01

- [x] T-04 Caso de uso ConsultarBoleteriaUseCase para consultar cartelera pública
      Archivos: src/backend/nucleo/casos-uso/consultar-boleteria.ts
      Escenarios: "Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro", "Desempatar por identificador de registro cuando dos eventos publicados coinciden en fecha y hora de inicio", "Mostrar cartelera vacía cuando no existen eventos publicados", "Ocultar en la cartelera pública únicamente los eventos en estado borrador y los eventos cancelados", "Calcular el cupo disponible por localidad descontando solo boletas pagadas y reservas vigentes no expiradas", "Mantener visibles en la cartelera el evento y la localidad cuando el cupo disponible llega a cero", "Mantener visible con indicación de venta cerrada un evento publicado cuya hora de inicio ya llegó o pasó", "EAC-03 Reflejar de inmediato en la cartelera la liberación de cupo vencido y el cierre de venta adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-02, T-03

- [ ] T-05 Consulta de eventos publicados y preservación del orden de localidades en RepositorioEventosPostgres
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/mapeador-evento.ts
      Escenarios: "Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro", "Desempatar por identificador de registro cuando dos eventos publicados coinciden en fecha y hora de inicio", "Mostrar cartelera vacía cuando no existen eventos publicados", "Ocultar en la cartelera pública únicamente los eventos en estado borrador y los eventos cancelados"
      Depende de: T-02

- [ ] T-06 Tablas idempotentes de reservas en esquema SQL y RepositorioReservasPostgres con SQL parametrizado
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/esquema.sql, src/backend/adaptadores/salida/persistencia-postgres/setup-db.ts, src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts
      Escenarios: "Calcular el cupo disponible por localidad descontando solo boletas pagadas y reservas vigentes no expiradas", "Mantener visibles en la cartelera el evento y la localidad cuando el cupo disponible llega a cero", "EAC-03 Reflejar de inmediato en la cartelera la liberación de cupo vencido y el cierre de venta adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-02

- [ ] T-07 ControladorHTTPComprador con endpoint público GET /api/cartelera
      Archivos: src/backend/adaptadores/entrada/http/controlador-comprador.ts
      Escenarios: "Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro", "Mostrar cartelera vacía cuando no existen eventos publicados", "Ocultar en la cartelera pública únicamente los eventos en estado borrador y los eventos cancelados", "Mantener visibles en la cartelera el evento y la localidad cuando el cupo disponible llega a cero", "Mantener visible con indicación de venta cerrada un evento publicado cuya hora de inicio ya llegó o pasó"
      Depende de: T-03

- [ ] T-08 Ensamblaje de ConsultarBoleteriaUseCase, RepositorioReservasPostgres y ControladorHTTPComprador en ContenedorComposicion
      Archivos: src/backend/configuracion/contenedor.ts
      Escenarios: "Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro", "EAC-03 Reflejar de inmediato en la cartelera la liberación de cupo vencido y el cierre de venta adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-04, T-05, T-06, T-07

- [ ] T-09 Vista pública PaginaCartelera en ruta raíz /, cliente API y sincronización inmediata con BarraRelojDemo
      Archivos: src/frontend/src/servicios/api.ts, src/frontend/src/paginas/PaginaCartelera.tsx, src/frontend/src/componentes/BarraRelojDemo.tsx, src/frontend/src/App.tsx
      Escenarios: "Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro", "Desempatar por identificador de registro cuando dos eventos publicados coinciden en fecha y hora de inicio", "Mostrar cartelera vacía cuando no existen eventos publicados", "Ocultar en la cartelera pública únicamente los eventos en estado borrador y los eventos cancelados", "Calcular el cupo disponible por localidad descontando solo boletas pagadas y reservas vigentes no expiradas", "Mantener visibles en la cartelera el evento y la localidad cuando el cupo disponible llega a cero", "Mantener visible con indicación de venta cerrada un evento publicado cuya hora de inicio ya llegó o pasó", "EAC-03 Reflejar de inmediato en la cartelera la liberación de cupo vencido y el cierre de venta adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-08

- [ ] T-10 Validación funcional y arquitectónica extremo a extremo de la spec 003
      Archivos: specs/003-consultar-cartelera/validacion.md
      Escenarios: Todos los 8 escenarios de specs/003-consultar-cartelera/spec.md y verificación de reglas arquitectónicas (RT-02, RT-05, ADR-001..ADR-006)
      Depende de: T-09
