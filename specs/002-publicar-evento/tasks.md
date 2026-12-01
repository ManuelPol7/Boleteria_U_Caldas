# Tareas: 002 Publicar evento

- [x] T-01 Regla de publicación en entidad Evento, inmutabilidad de Localidad y error de evento no encontrado
      Archivos: src/backend/nucleo/dominio/errores.ts, src/backend/nucleo/dominio/localidad.ts, src/backend/nucleo/dominio/evento.ts
      Escenarios: "Publicar un evento en estado borrador con fecha y hora de inicio vigentes", "Rechazar la publicación cuando el evento no existe", "Rechazar la publicación de un evento que ya está publicado", "Rechazar la publicación de un evento cancelado", "Garantizar que las localidades no se modifican tras publicar el evento", "Rechazar la publicación cuando la fecha y hora de inicio del evento ya llegaron o pasaron", "EAC-03 Validar vigencia temporal al publicar adelantando el reloj controlable sin espera en tiempo real"
      Depende de: ninguna

- [x] T-02 Ampliación de puertos PuertoGestionEventos y RepositorioEventos para publicar evento
      Archivos: src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts, src/backend/nucleo/puertos/salida/repositorio-eventos.ts
      Escenarios: "Publicar un evento en estado borrador con fecha y hora de inicio vigentes", "Rechazar la publicación cuando el evento no existe"
      Depende de: T-01

- [x] T-03 Caso de uso GestionEventosUseCase para publicar evento
      Archivos: src/backend/nucleo/casos-uso/gestion-eventos.ts
      Escenarios: "Publicar un evento en estado borrador con fecha y hora de inicio vigentes", "Rechazar la publicación cuando el evento no existe", "Rechazar la publicación de un evento que ya está publicado", "Rechazar la publicación de un evento cancelado", "Rechazar la publicación cuando la fecha y hora de inicio del evento ya llegaron o pasaron", "EAC-03 Validar vigencia temporal al publicar adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-02

- [x] T-04 Búsqueda con bloqueo y actualización de estado en RepositorioEventosPostgres
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/mapeador-evento.ts
      Escenarios: "Publicar un evento en estado borrador con fecha y hora de inicio vigentes", "Rechazar la publicación cuando el evento no existe", "Garantizar que las localidades no se modifican tras publicar el evento"
      Depende de: T-02

- [ ] T-05 Endpoint HTTP de publicación en ControladorHTTPOrganizador y verificación en ContenedorComposicion
      Archivos: src/backend/adaptadores/entrada/http/controlador-organizador.ts, src/backend/configuracion/contenedor.ts
      Escenarios: "Publicar un evento en estado borrador con fecha y hora de inicio vigentes", "Rechazar la publicación cuando el evento no existe", "Rechazar la publicación de un evento que ya está publicado", "Rechazar la publicación de un evento cancelado", "Garantizar que las localidades no se modifican tras publicar el evento", "Rechazar la publicación cuando la fecha y hora de inicio del evento ya llegaron o pasaron", "EAC-03 Validar vigencia temporal al publicar adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-03, T-04

- [ ] T-06 Acción de publicación y visualización de localidades en solo lectura en /organizador
      Archivos: src/frontend/src/servicios/api.ts, src/frontend/src/paginas/PaginaOrganizador.tsx
      Escenarios: "Publicar un evento en estado borrador con fecha y hora de inicio vigentes", "Rechazar la publicación cuando el evento no existe", "Rechazar la publicación de un evento que ya está publicado", "Rechazar la publicación de un evento cancelado", "Garantizar que las localidades no se modifican tras publicar el evento", "Rechazar la publicación cuando la fecha y hora de inicio del evento ya llegaron o pasaron", "EAC-03 Validar vigencia temporal al publicar adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-05

- [ ] T-07 Validación funcional y arquitectónica extremo a extremo de la spec 002
      Archivos: specs/002-publicar-evento/validacion.md
      Escenarios: Todos los 7 escenarios de specs/002-publicar-evento/spec.md y verificación de reglas arquitectónicas (RT-02, RT-05, ADR-001..ADR-006)
      Depende de: T-06
