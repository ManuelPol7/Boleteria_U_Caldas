# language: es
# Traza: CU-03, EAC-03, OB-01, OB-02, RT-01, RT-02, RT-04, RT-05, RT-06, RN-02, RN-04, RN-05, S-03, S-06, PA-04, ADR-001, ADR-002, ADR-003, ADR-004, ADR-005
Característica: Consultar cartelera
  Como comprador (estudiante, egresado o público general) sin cuenta ni contraseña
  Quiero ver los eventos culturales publicados junto con sus localidades, precios en COP y cupo disponible actualizado
  Para conocer la oferta vigente en línea y elegir un evento y una localidad antes de reservar boletas

  Escenario: Consultar la cartelera pública con eventos publicados vigentes en orden cronológico y localidades en orden de registro
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y se registró primero el evento "Obra de Teatro Universitario" en estado "publicado" con fecha "2026-12-20", hora de inicio "18:30" (America/Bogota), lugar "Galpón de Bellas Artes" y la localidad "Única" (aforo 80, precio 12000 COP) sin reservas ni boletas emitidas
    Y se registró después el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y sus localidades registradas en el orden "Platea" (aforo 100, precio 30000 COP) seguido de "General" (aforo 250, precio 15000 COP) sin reservas ni boletas emitidas
    Cuando el comprador consulta la cartelera pública sin iniciar sesión ni ingresar datos personales
    Entonces el sistema lista los 2 eventos publicados en orden cronológico ascendente por fecha y hora de inicio en America/Bogota: primero "Concierto Sinfónico U. de Caldas" ("2026-12-15", "19:00", "Teatro 8 de Junio") y segundo "Obra de Teatro Universitario" ("2026-12-20", "18:30", "Galpón de Bellas Artes")
    Y dentro de "Concierto Sinfónico U. de Caldas" muestra sus localidades en el orden original en que fueron registradas: primero "Platea" (precio 30000 COP, cupo disponible 100) y segundo "General" (precio 15000 COP, cupo disponible 250)
    Y dentro de "Obra de Teatro Universitario" muestra la localidad "Única" (precio 12000 COP, cupo disponible 80)

  Escenario: Desempatar por identificador de registro cuando dos eventos publicados coinciden en fecha y hora de inicio
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y existen dos eventos en estado "publicado" con la misma fecha "2026-12-18" y hora de inicio "19:00" (America/Bogota): "Recital de Piano" con identificador de registro menor que "Recital de Cuerdas", cada uno con localidad "General" (aforo 60, precio 20000 COP)
    Cuando el comprador consulta la cartelera pública
    Entonces el sistema muestra ambos eventos ordenados de forma determinista por su identificador de registro ascendente: primero "Recital de Piano" y segundo "Recital de Cuerdas"

  Escenario: Mostrar cartelera vacía cuando no existen eventos publicados
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y no existe ningún evento en estado "publicado" (solo existe el evento "Ensayo Coral" en estado "borrador" y el evento "Festival de Jazz" en estado "cancelado")
    Cuando el comprador consulta la cartelera pública
    Entonces el sistema responde con 0 eventos en la cartelera e informa que no hay eventos publicados disponibles en ese momento

  Escenario: Ocultar en la cartelera pública únicamente los eventos en estado borrador y los eventos cancelados
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y existe el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y localidad "General" (aforo 250, precio 15000 COP)
    Y existe el evento "Conferencia de Patrimonio Cultural" en estado "borrador" con fecha "2026-12-18", hora de inicio "10:00" (America/Bogota), lugar "Auditorio Tulio Gómez Estrada" y localidad "Única" (aforo 80, precio 10000 COP)
    Y existe el evento "Festival de Jazz" en estado "cancelado" con fecha "2026-12-22", hora de inicio "20:00" (America/Bogota), lugar "Teatro 8 de Junio" y localidad "VIP" (aforo 50, precio 40000 COP)
    Cuando el comprador consulta la cartelera pública
    Entonces la cartelera muestra únicamente el evento "Concierto Sinfónico U. de Caldas"
    Y no muestra ni el evento en estado "borrador" ("Conferencia de Patrimonio Cultural") ni el evento en estado "cancelado" ("Festival de Jazz")

  Escenario: Calcular el cupo disponible por localidad descontando solo boletas pagadas y reservas vigentes no expiradas
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:15"
    Y existe el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "Platea" (aforo 100, precio 30000 COP)
    Y sobre la localidad "Platea" existen reservas en estado "pagada" que suman 10 boletas emitidas
    Y sobre la localidad "Platea" existe una reserva en estado "vigente" por 4 boletas creada en "2026-12-01 10:10" con expiración en "2026-12-01 10:20"
    Y sobre la localidad "Platea" existe una reserva por 3 boletas creada en "2026-12-01 10:00" cuya expiración "2026-12-01 10:10" ya se cumplió
    Y sobre la localidad "Platea" existe una reserva en estado "cancelada" por 2 boletas
    Cuando el comprador consulta la cartelera pública
    Entonces la localidad "Platea" del evento "Concierto Sinfónico U. de Caldas" muestra un cupo disponible exacto de 86 boletas y precio 30000 COP

  Escenario: Mantener visibles en la cartelera el evento y la localidad cuando el cupo disponible llega a cero
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:05"
    Y existe el evento "Recital de Guitarra" en estado "publicado" con fecha "2026-12-19", hora de inicio "17:00" (America/Bogota), lugar "Sala Carlos Pinzón" y una única localidad "General" (aforo 10, precio 15000 COP)
    Y sobre la localidad "General" existen 6 boletas en reservas con estado "pagada" y 4 boletas en una reserva en estado "vigente" con expiración en "2026-12-01 10:12"
    Cuando el comprador consulta la cartelera pública
    Entonces tanto el evento "Recital de Guitarra" como su localidad "General" permanecen visibles en la cartelera pública sin ocultarse
    Y la localidad "General" muestra explícitamente 0 cupos disponibles (estado agotado / sin cupo disponible para reservar) sin mostrar nunca un número negativo

  Escenario: Mantener visible con indicación de venta cerrada un evento publicado cuya hora de inicio ya llegó o pasó
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 18:00"
    Y existe el evento "Conversatorio de Cine" en estado "publicado" con fecha "2026-12-09", hora de inicio "19:00" (America/Bogota), lugar "Sala Alterna" y localidad "General" (aforo 40, precio 10000 COP)
    Y existe el evento "Foro de Literatura" en estado "publicado" con fecha "2026-12-10", hora de inicio "18:00" (America/Bogota), lugar "Auditorio Tulio Gómez Estrada" y localidad "Única" (aforo 60, precio 10000 COP)
    Y existe el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y localidad "General" (aforo 250, precio 15000 COP)
    Cuando el comprador consulta la cartelera pública
    Entonces los eventos "Conversatorio de Cine" y "Foro de Literatura" permanecen visibles en la cartelera pública indicando explícitamente "Venta cerrada" y con la opción de iniciar reservas deshabilitada
    Y el evento futuro "Concierto Sinfónico U. de Caldas" permanece visible con la opción de iniciar reservas habilitada

  Escenario: EAC-03 Reflejar de inmediato en la cartelera la liberación de cupo vencido y el cierre de venta adelantando el reloj controlable sin espera en tiempo real
    Dado que el sistema opera en modo demostración con el reloj controlable fijado en "2026-12-18 18:50" (America/Bogota, UTC-5)
    Y existe el evento "Muestra Escénica" en estado "publicado" con fecha "2026-12-18", hora de inicio "19:05" (America/Bogota), lugar "Teatro 8 de Junio" y localidad "Platea" (aforo 50, precio 25000 COP)
    Y existe una reserva en estado "vigente" por 4 boletas sobre "Platea" creada en "2026-12-18 18:50" con expiración en "2026-12-18 19:00", por lo que la cartelera muestra 46 cupos disponibles y venta habilitada en "Muestra Escénica"
    Cuando se adelanta el reloj controlable primero a "2026-12-18 19:00" (America/Bogota, UTC-5) y el comprador consulta la cartelera, y luego se adelanta a "2026-12-18 19:05" (America/Bogota, UTC-5) y el comprador vuelve a consultar la cartelera
    Entonces con 0 segundos de espera en tiempo real, en la primera consulta a las "19:00" el 100 % de las reservas expiradas liberan su cupo y "Platea" pasa de 46 a 50 cupos disponibles con reservas aún habilitadas, y en la segunda consulta a las "19:05" el evento pasa de inmediato a mostrar "Venta cerrada" con la opción de iniciar reservas deshabilitada
