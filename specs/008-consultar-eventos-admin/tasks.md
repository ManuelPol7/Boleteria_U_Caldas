# Tareas: 008 Consultar eventos, cupo y reservas

- [x] T-01 Puertos secundarios RepositorioEventos (listado de todos los eventos) y RepositorioReservas (desglose por localidad)
      Archivos: src/backend/nucleo/puertos/salida/repositorio-eventos.ts, src/backend/nucleo/puertos/salida/repositorio-reservas.ts
      Escenarios: "Listar en administración los eventos en estado borrador, publicado y cancelado en orden cronológico con sus localidades en orden de registro", "Mostrar por localidad el aforo, las boletas pagadas y las reservas vigentes no expiradas", "Desempatar por identificador de registro cuando dos eventos coinciden en fecha y hora de inicio", "Mostrar lista vacía cuando no existen eventos registrados", "Mostrar ceros en una localidad sin reservas ni boletas pagadas sin omitirla", "Mantener listado un evento publicado cuya hora de inicio ya llegó o pasó", "No contar reservas canceladas en un evento cancelado", "Consultar sin modificar el estado de reservas ni de eventos", "EAC-03 Reflejar de inmediato en la consulta administrativa el vencimiento de reservas adelantando el reloj controlable sin espera en tiempo real"
      Depende de: ninguna

- [x] T-02 Puerto primario PuertoGestionEventos ampliado con consultarEventosAdministracion y DTO explícitos sin datos personales
      Archivos: src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts
      Escenarios: "Listar en administración los eventos en estado borrador, publicado y cancelado en orden cronológico con sus localidades en orden de registro", "Mostrar por localidad el aforo, las boletas pagadas y las reservas vigentes no expiradas", "Mostrar lista vacía cuando no existen eventos registrados", "Mostrar ceros en una localidad sin reservas ni boletas pagadas sin omitirla", "No exponer datos personales de compradores en la consulta administrativa"
      Depende de: ninguna

- [x] T-03 Caso de uso GestionEventosUseCase.consultarEventosAdministracion con orden cronológico, desglose y solo lectura
      Archivos: src/backend/nucleo/casos-uso/gestion-eventos.ts
      Escenarios: "Listar en administración los eventos en estado borrador, publicado y cancelado en orden cronológico con sus localidades en orden de registro", "Mostrar por localidad el aforo, las boletas pagadas y las reservas vigentes no expiradas", "Desempatar por identificador de registro cuando dos eventos coinciden en fecha y hora de inicio", "Mostrar lista vacía cuando no existen eventos registrados", "Mostrar ceros en una localidad sin reservas ni boletas pagadas sin omitirla", "Mantener listado un evento publicado cuya hora de inicio ya llegó o pasó", "No contar reservas canceladas en un evento cancelado", "Consultar sin modificar el estado de reservas ni de eventos", "Mantener coherencia entre el desglose administrativo y el cupo disponible de la cartelera", "No exponer datos personales de compradores en la consulta administrativa", "EAC-03 Reflejar de inmediato en la consulta administrativa el vencimiento de reservas adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-01, T-02

- [x] T-04 Listado de todos los eventos en RepositorioEventosPostgres preservando el orden de localidades
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/mapeador-evento.ts
      Escenarios: "Listar en administración los eventos en estado borrador, publicado y cancelado en orden cronológico con sus localidades en orden de registro", "Desempatar por identificador de registro cuando dos eventos coinciden en fecha y hora de inicio", "Mostrar lista vacía cuando no existen eventos registrados", "Mostrar ceros en una localidad sin reservas ni boletas pagadas sin omitirla", "Mantener listado un evento publicado cuya hora de inicio ya llegó o pasó", "No contar reservas canceladas en un evento cancelado"
      Depende de: T-01

- [x] T-05 Desglose agregado de reservas por localidad con SQL parametrizado en RepositorioReservasPostgres
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts
      Escenarios: "Mostrar por localidad el aforo, las boletas pagadas y las reservas vigentes no expiradas", "Mostrar ceros en una localidad sin reservas ni boletas pagadas sin omitirla", "Mantener listado un evento publicado cuya hora de inicio ya llegó o pasó", "No contar reservas canceladas en un evento cancelado", "Consultar sin modificar el estado de reservas ni de eventos", "Mantener coherencia entre el desglose administrativo y el cupo disponible de la cartelera", "EAC-03 Reflejar de inmediato en la consulta administrativa el vencimiento de reservas adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-01

- [x] T-06 Endpoint GET /api/organizador/eventos en ControladorHTTPOrganizador
      Archivos: src/backend/adaptadores/entrada/http/controlador-organizador.ts
      Escenarios: "Listar en administración los eventos en estado borrador, publicado y cancelado en orden cronológico con sus localidades en orden de registro", "Mostrar lista vacía cuando no existen eventos registrados", "No exponer datos personales de compradores en la consulta administrativa"
      Depende de: T-02

- [x] T-07 Ensamblaje de RepositorioReservas en GestionEventosUseCase dentro de ContenedorComposicion
      Archivos: src/backend/configuracion/contenedor.ts
      Escenarios: "Listar en administración los eventos en estado borrador, publicado y cancelado en orden cronológico con sus localidades en orden de registro", "Mostrar por localidad el aforo, las boletas pagadas y las reservas vigentes no expiradas", "Mantener coherencia entre el desglose administrativo y el cupo disponible de la cartelera", "EAC-03 Reflejar de inmediato en la consulta administrativa el vencimiento de reservas adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-03, T-04, T-05, T-06

- [x] T-08 Cliente API tipado obtenerEventosAdministracion y DTO de administración en el frontend
      Archivos: src/frontend/src/servicios/api.ts
      Escenarios: "Listar en administración los eventos en estado borrador, publicado y cancelado en orden cronológico con sus localidades en orden de registro", "Mostrar por localidad el aforo, las boletas pagadas y las reservas vigentes no expiradas", "Mostrar lista vacía cuando no existen eventos registrados", "No exponer datos personales de compradores en la consulta administrativa"
      Depende de: T-07

- [x] T-09 Sección Eventos registrados en /organizador con recarga por Actualizar, registro, publicación y cambio de reloj demo
      Archivos: src/frontend/src/paginas/PaginaOrganizador.tsx, src/frontend/src/App.tsx
      Escenarios: "Listar en administración los eventos en estado borrador, publicado y cancelado en orden cronológico con sus localidades en orden de registro", "Mostrar por localidad el aforo, las boletas pagadas y las reservas vigentes no expiradas", "Desempatar por identificador de registro cuando dos eventos coinciden en fecha y hora de inicio", "Mostrar lista vacía cuando no existen eventos registrados", "Mostrar ceros en una localidad sin reservas ni boletas pagadas sin omitirla", "Mantener listado un evento publicado cuya hora de inicio ya llegó o pasó", "No contar reservas canceladas en un evento cancelado", "Consultar sin modificar el estado de reservas ni de eventos", "Mantener coherencia entre el desglose administrativo y el cupo disponible de la cartelera", "No exponer datos personales de compradores en la consulta administrativa", "EAC-03 Reflejar de inmediato en la consulta administrativa el vencimiento de reservas adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-08

- [x] T-10 Validación funcional y arquitectónica extremo a extremo de la spec 008
      Archivos: specs/008-consultar-eventos-admin/validacion.md
      Escenarios: Todos los 11 escenarios de specs/008-consultar-eventos-admin/spec.md y verificación de reglas arquitectónicas (RT-02, RT-05, ADR-001..ADR-006)
      Depende de: T-09
