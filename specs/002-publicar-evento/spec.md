# language: es
# Traza: CU-02, EAC-03, OB-06, RT-01, RT-02, RT-04, RT-05, RT-06, RN-02, S-03, S-04, S-06, DT-01, PA-04, ADR-001, ADR-002, ADR-003, ADR-004, ADR-005
Característica: Publicar evento
  Como organizador de eventos culturales de la Universidad de Caldas
  Quiero cambiar un evento registrado en estado borrador a estado publicado
  Para que aparezca en la cartelera pública y quede habilitado para recibir reservas de boletas sin apoyo técnico

  Escenario: Publicar un evento en estado borrador con fecha y hora de inicio vigentes
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y existe el evento "Concierto Sinfónico U. de Caldas" en estado "borrador" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y las localidades "Platea" (aforo 100, precio 30000 COP) y "General" (aforo 250, precio 15000 COP)
    Y el organizador se encuentra en la vista administrativa de gestión de eventos
    Cuando el organizador publica el evento "Concierto Sinfónico U. de Caldas"
    Entonces el evento cambia de forma persistente de estado "borrador" a estado "publicado"
    Y el evento conserva exactamente las localidades "Platea" (aforo 100, precio 30000 COP) y "General" (aforo 250, precio 15000 COP)
    Y el evento aparece disponible en la cartelera pública visible para los compradores y habilitado para recibir reservas

  Escenario: Rechazar la publicación cuando el evento no existe
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y no existe ningún evento registrado con el identificador "evt-inexistente-999"
    Cuando el organizador intenta publicar el evento con identificador "evt-inexistente-999"
    Entonces el sistema rechaza la operación informando que el evento indicado no existe
    Y no se modifica ningún otro evento registrado

  Escenario: Rechazar la publicación de un evento que ya está publicado
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y existe el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y las localidades "Platea" (aforo 100, precio 30000 COP) y "General" (aforo 250, precio 15000 COP)
    Cuando el organizador intenta publicar nuevamente el evento "Concierto Sinfónico U. de Caldas"
    Entonces el sistema rechaza la operación informando que solo se pueden publicar eventos en estado "borrador"
    Y el evento permanece en estado "publicado" con sus localidades intactas

  Escenario: Rechazar la publicación de un evento cancelado
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y existe el evento "Festival de Jazz" en estado "cancelado" con fecha "2026-12-22", hora de inicio "20:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "General" (aforo 120, precio 20000 COP)
    Cuando el organizador intenta publicar el evento "Festival de Jazz"
    Entonces el sistema rechaza la operación informando que un evento en estado "cancelado" no puede publicarse
    Y el evento permanece en estado "cancelado" y no aparece en la cartelera pública

  Escenario: Garantizar que las localidades no se modifican tras publicar el evento
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y el evento "Concierto Sinfónico U. de Caldas" fue publicado con las localidades "Platea" (aforo 100, precio 30000 COP) y "General" (aforo 250, precio 15000 COP)
    Cuando el organizador consulta el evento publicado en la vista administrativa o intenta alterar el aforo, el precio o el conjunto de localidades del evento
    Entonces la vista administrativa no ofrece opciones para modificar, agregar ni eliminar localidades del evento publicado y cualquier intento de alteración es rechazado
    Y el evento conserva exactamente las localidades "Platea" (aforo 100, precio 30000 COP) y "General" (aforo 250, precio 15000 COP)

  Escenario: Rechazar la publicación cuando la fecha y hora de inicio del evento ya llegaron o pasaron
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 18:00"
    Y existe el evento "Recital de Guitarra" en estado "borrador" con fecha "2026-12-10", hora de inicio "18:00" (America/Bogota), lugar "Sala Carlos Pinzón" y localidad "General" (aforo 60, precio 15000 COP)
    Cuando el organizador intenta publicar el evento "Recital de Guitarra"
    Entonces el sistema rechaza la publicación informando que la fecha y hora de inicio del evento (America/Bogota) deben ser estrictamente posteriores a la fecha y hora actual
    Y el evento permanece en estado "borrador" y no aparece en la cartelera pública

  Escenario: EAC-03 Validar vigencia temporal al publicar adelantando el reloj controlable sin espera en tiempo real
    Dado que el sistema opera en modo demostración con el reloj controlable fijado en "2026-12-10 17:00" (America/Bogota, UTC-5)
    Y existe el evento "Muestra Escénica" en estado "borrador" con fecha "2026-12-10", hora de inicio "18:00" (America/Bogota), lugar "Teatro 8 de Junio" y localidad "General" (aforo 80, precio 12000 COP)
    Cuando se adelanta el reloj controlable a "2026-12-10 18:05" (America/Bogota, UTC-5) y de inmediato el organizador intenta publicar el evento "Muestra Escénica"
    Entonces con 0 segundos de espera en tiempo real el sistema rechaza la publicación por tener fecha y hora de inicio no posteriores a la hora del reloj controlable
    Y el evento permanece en estado "borrador" y no aparece en la cartelera pública
