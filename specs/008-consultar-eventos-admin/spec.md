# language: es
# Traza: CU-08, EAC-03, OB-02, OB-06, RT-01, RT-02, RT-04, RT-05, RT-06, RN-02, RN-04, S-03, S-04, S-06, PA-04, ADR-001, ADR-002, ADR-003, ADR-004, ADR-005
Característica: Consultar eventos, cupo y reservas
  Como organizador de eventos culturales de la Universidad de Caldas
  Quiero listar en la administración todos los eventos (borrador, publicado y cancelado) y ver, por localidad, el aforo, las boletas pagadas y las reservas vigentes
  Para conocer sin apoyo técnico el estado de la oferta y la ocupación de cada evento

  Escenario: Listar en administración los eventos en estado borrador, publicado y cancelado en orden cronológico con sus localidades en orden de registro
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y se registró primero el evento "Conferencia de Patrimonio Cultural" en estado "borrador" con fecha "2026-12-22", hora de inicio "18:00" (America/Bogota), lugar "Auditorio Tulio Gómez Estrada" y la localidad "General" (aforo 120, precio 10000 COP)
    Y se registró después el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y sus localidades registradas en el orden "Platea" (aforo 100, precio 30000 COP) seguido de "General" (aforo 250, precio 15000 COP)
    Y se registró por último el evento "Festival de Jazz" en estado "cancelado" con fecha "2026-12-18", hora de inicio "20:00" (America/Bogota), lugar "Plaza Principal" y la localidad "Única" (aforo 300, precio 20000 COP)
    Cuando el organizador consulta los eventos en la interfaz de administración
    Entonces la lista muestra los 3 eventos en el orden "Concierto Sinfónico U. de Caldas", "Festival de Jazz" y "Conferencia de Patrimonio Cultural"
    Y cada evento muestra su nombre, fecha, hora de inicio (America/Bogota), lugar y estado ("publicado", "cancelado" y "borrador" respectivamente)
    Y las localidades de "Concierto Sinfónico U. de Caldas" aparecen en el orden "Platea" y "General", cada una con su aforo (100 y 250)

  Escenario: Mostrar por localidad el aforo, las boletas pagadas y las reservas vigentes no expiradas
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:15"
    Y existe el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "Platea" (aforo 100, precio 30000 COP)
    Y sobre la localidad "Platea" existen tres reservas en estado "pagada" de 4, 4 y 2 boletas
    Y sobre la localidad "Platea" existe una reserva en estado "vigente" por 4 boletas creada en "2026-12-01 10:10" con expiración en "2026-12-01 10:20"
    Y sobre la localidad "Platea" existe una reserva por 3 boletas creada en "2026-12-01 10:00" cuya expiración "2026-12-01 10:10" ya se cumplió
    Y sobre la localidad "Platea" existen una reserva en estado "cancelada" por 2 boletas y una reserva en estado "vencida" por 1 boleta
    Cuando el organizador consulta los eventos en la interfaz de administración
    Entonces la localidad "Platea" muestra un aforo de 100, 10 boletas pagadas y 1 reserva vigente que suma 4 boletas
    Y la reserva de 3 boletas cuya expiración ya se cumplió, la reserva "cancelada" y la reserva "vencida" no se cuentan como reservas vigentes ni como boletas pagadas

  Escenario: Desempatar por identificador de registro cuando dos eventos coinciden en fecha y hora de inicio
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y se registró primero el evento "Recital de Cuerdas" en estado "borrador" con fecha "2026-12-18", hora de inicio "19:00" (America/Bogota), lugar "Sala Carlos Pinzón" y la localidad "General" (aforo 40, precio 10000 COP)
    Y se registró después el evento "Recital de Piano" en estado "publicado" con fecha "2026-12-18", hora de inicio "19:00" (America/Bogota), lugar "Sala Carlos Pinzón" y la localidad "General" (aforo 40, precio 10000 COP)
    Cuando el organizador consulta los eventos en la interfaz de administración
    Entonces la lista muestra "Recital de Cuerdas" antes de "Recital de Piano" (orden ascendente por identificador de registro)

  Escenario: Mostrar lista vacía cuando no existen eventos registrados
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y no existe ningún evento registrado en ningún estado
    Cuando el organizador consulta los eventos en la interfaz de administración
    Entonces la lista de eventos está vacía
    Y la interfaz muestra el mensaje "No hay eventos registrados."

  Escenario: Mostrar ceros en una localidad sin reservas ni boletas pagadas sin omitirla
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y existe el evento "Recital de Guitarra" en estado "publicado" con fecha "2026-12-19", hora de inicio "17:00" (America/Bogota), lugar "Sala Carlos Pinzón" y una única localidad "General" (aforo 10, precio 15000 COP) sin ninguna reserva registrada
    Cuando el organizador consulta los eventos en la interfaz de administración
    Entonces el evento "Recital de Guitarra" aparece en la lista con su localidad "General" mostrando un aforo de 10, 0 boletas pagadas y 0 reservas vigentes que suman 0 boletas

  Escenario: Mantener listado un evento publicado cuya hora de inicio ya llegó o pasó
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 18:00"
    Y existe el evento "Foro de Literatura" en estado "publicado" con fecha "2026-12-10", hora de inicio "18:00" (America/Bogota), lugar "Auditorio Tulio Gómez Estrada" y la localidad "Única" (aforo 60, precio 10000 COP)
    Y sobre la localidad "Única" existe una reserva en estado "pagada" por 4 boletas
    Cuando el organizador consulta los eventos en la interfaz de administración
    Entonces el evento "Foro de Literatura" permanece en la lista con estado "publicado"
    Y su localidad "Única" muestra un aforo de 60, 4 boletas pagadas y 0 reservas vigentes

  Escenario: No contar reservas canceladas en un evento cancelado
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y existe el evento "Festival de Jazz" en estado "cancelado" con fecha "2026-12-18", hora de inicio "20:00" (America/Bogota), lugar "Plaza Principal" y la localidad "Única" (aforo 300, precio 20000 COP)
    Y sobre la localidad "Única" existen reservas en estado "cancelada" que suman 4 boletas
    Cuando el organizador consulta los eventos en la interfaz de administración
    Entonces el evento "Festival de Jazz" aparece en la lista con estado "cancelado"
    Y su localidad "Única" muestra un aforo de 300, 0 boletas pagadas y 0 reservas vigentes

  Escenario: Consultar sin modificar el estado de reservas ni de eventos
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:15"
    Y existe el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "Platea" (aforo 100, precio 30000 COP)
    Y sobre la localidad "Platea" existe una reserva almacenada en estado "vigente" por 3 boletas con expiración en "2026-12-01 10:10", ya cumplida
    Cuando el organizador consulta los eventos en la interfaz de administración
    Entonces la localidad "Platea" muestra 0 reservas vigentes
    Y la reserva sigue almacenada en estado "vigente" y el evento sigue en estado "publicado", sin que la consulta modifique ningún dato

  Escenario: Mantener coherencia entre el desglose administrativo y el cupo disponible de la cartelera
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:15"
    Y existe el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "Platea" (aforo 100, precio 30000 COP)
    Y sobre la localidad "Platea" existen reservas en estado "pagada" que suman 10 boletas y una reserva en estado "vigente" por 4 boletas con expiración en "2026-12-01 10:20"
    Cuando el organizador consulta los eventos en la interfaz de administración y el comprador consulta la cartelera pública
    Entonces la consulta administrativa muestra para "Platea" un aforo de 100, 10 boletas pagadas y 4 boletas en reservas vigentes
    Y la cartelera pública muestra para "Platea" un cupo disponible de 86 boletas (100 menos 10 menos 4)

  Escenario: No exponer datos personales de compradores en la consulta administrativa
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:15"
    Y existe el evento "Concierto Sinfónico U. de Caldas" en estado "publicado" con una localidad "Platea" (aforo 100, precio 30000 COP) que tiene una reserva "vigente" del comprador con documento "1053789012", correo "ana.gomez@ucaldas.edu.co" y celular "3105550101"
    Cuando el organizador consulta los eventos en la interfaz de administración
    Entonces la respuesta y la pantalla muestran únicamente cifras agregadas por localidad
    Y no muestran el documento, el correo, el celular ni el código de ninguna reserva

  Escenario: EAC-03 Reflejar de inmediato en la consulta administrativa el vencimiento de reservas adelantando el reloj controlable sin espera en tiempo real
    Dado que el sistema opera en modo demostración con el reloj controlable fijado en "2026-12-18 18:50" (America/Bogota, UTC-5)
    Y existe el evento "Muestra Escénica" en estado "publicado" con fecha "2026-12-18", hora de inicio "19:05" (America/Bogota), lugar "Teatro 8 de Junio" y localidad "Platea" (aforo 50, precio 25000 COP)
    Y existe una reserva en estado "vigente" por 4 boletas sobre "Platea" creada en "2026-12-18 18:50" con expiración en "2026-12-18 19:00", por lo que la consulta administrativa muestra para "Platea" 1 reserva vigente que suma 4 boletas
    Cuando se adelanta el reloj controlable a "2026-12-18 19:00" (America/Bogota, UTC-5) y el organizador consulta de nuevo los eventos en la interfaz de administración
    Entonces con 0 segundos de espera en tiempo real "Platea" muestra 0 reservas vigentes que suman 0 boletas
    Y el 100 % de las reservas con expiración menor o igual a la hora del reloj dejan de contarse como vigentes
