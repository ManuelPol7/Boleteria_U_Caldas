# language: es
# Traza: CU-01, EAC-03, OB-06, RT-01, RT-02, RT-04, RT-05, RT-06, RN-02, S-03, S-04, S-06, DT-01, ADR-001, ADR-002, ADR-003, ADR-004, ADR-005
Característica: Registrar evento en borrador
  Como organizador de eventos culturales de la Universidad de Caldas
  Quiero registrar un evento con sus datos básicos y sus localidades en un solo paso
  Para dejarlo guardado en estado borrador antes de publicarlo en la cartelera sin apoyo técnico

  Escenario: Registrar en un solo paso un evento en borrador con varias localidades válidas
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y el organizador se encuentra en la vista administrativa de gestión de eventos
    Cuando registra el evento "Concierto Sinfónico U. de Caldas" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota) y lugar "Teatro 8 de Junio", junto con las localidades "Platea" (aforo 100, precio 30000 COP) y "General" (aforo 250, precio 15000 COP)
    Entonces el evento queda registrado de forma persistente con su propio identificador y estado "borrador"
    Y el evento conserva exactamente las localidades "Platea" (aforo 100, precio 30000 COP) y "General" (aforo 250, precio 15000 COP)
    Y el evento no aparece en la cartelera pública visible para los compradores

  Escenario: Registrar un evento en borrador con una única localidad válida
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y el organizador se encuentra en la vista administrativa de gestión de eventos
    Cuando registra el evento "Conferencia de Patrimonio Cultural" con fecha "2026-12-18", hora de inicio "10:00" (America/Bogota) y lugar "Auditorio Tulio Gómez Estrada", con una sola localidad "Única" (aforo 80, precio 10000 COP)
    Entonces el evento queda registrado de forma persistente con estado "borrador" y 1 localidad asociada

  Escenario: Permitir registrar un nuevo evento aunque coincida en nombre, fecha, hora y lugar con otro previo
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Y ya existe un evento registrado en estado "borrador" llamado "Concierto Sinfónico U. de Caldas" con fecha "2026-12-15", hora de inicio "19:00", lugar "Teatro 8 de Junio" y localidad "General" (aforo 200, precio 15000 COP)
    Cuando el organizador registra otro evento llamado "Concierto Sinfónico U. de Caldas" con fecha "2026-12-15", hora de inicio "19:00", lugar "Teatro 8 de Junio" y localidad "General" (aforo 250, precio 18000 COP)
    Entonces el sistema registra el segundo evento en estado "borrador" con un identificador distinto al del primero
    Y ambos eventos conservan de forma independiente su respectiva localidad "General"

  Escenario: Rechazar el registro cuando faltan datos obligatorios del evento
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Cuando el organizador envía el registro con el nombre vacío "", fecha "2026-12-15", hora de inicio "19:00" y lugar "Teatro 8 de Junio", con la localidad "General" (aforo 100, precio 20000 COP)
    Entonces el sistema rechaza el registro informando que los datos básicos del evento (nombre, fecha, hora de inicio y lugar) son obligatorios
    Y no se guarda ningún evento ni localidad

  Escenario: Rechazar el registro cuando el evento no incluye al menos una localidad
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Cuando el organizador envía el evento "Obra de Teatro Universitario" con fecha "2026-12-20", hora de inicio "18:30" y lugar "Galpón de Bellas Artes", con 0 localidades
    Entonces el sistema rechaza el registro informando que el evento debe tener al menos una localidad
    Y no se guarda el evento

  Escenario: Rechazar el registro cuando una localidad tiene datos incompletos o aforo no positivo
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Cuando el organizador envía el evento "Festival de Jazz" con fecha "2026-12-22", hora de inicio "20:00" y lugar "Teatro 8 de Junio", incluyendo "VIP" (aforo 50, precio 40000 COP) y "General" (aforo 0, precio 20000 COP)
    Entonces el sistema rechaza el registro completo informando que cada localidad debe tener nombre no vacío y un aforo entero estrictamente mayor que 0
    Y no se guarda el evento ni ninguna de las dos localidades

  Escenario: Rechazar el registro cuando una localidad tiene un precio en COP igual a cero o negativo
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Cuando el organizador intenta registrar el evento "Recital de Guitarra" con fecha "2026-12-19", hora de inicio "17:00" y lugar "Sala Carlos Pinzón", primero con la localidad "General" (aforo 60, precio 0 COP) y luego con la localidad "General" (aforo 60, precio -5000 COP)
    Entonces el sistema rechaza ambos intentos informando que el precio en COP de cada localidad debe ser un número entero estrictamente mayor que 0
    Y no se guarda ningún evento ni localidad en ninguno de los dos intentos

  Escenario: Rechazar el registro cuando se repiten nombres de localidad en el mismo evento sin distinguir mayúsculas ni espacios extremos
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-01 10:00"
    Cuando el organizador envía el evento "Encuentro Coral" con fecha "2026-12-21", hora de inicio "18:00" y lugar "Teatro 8 de Junio", con dos localidades llamadas "General" (aforo 100, precio 15000 COP) y "  general  " (aforo 50, precio 25000 COP)
    Entonces el sistema rechaza el registro informando que el nombre de cada localidad debe ser único dentro del mismo evento
    Y no se guarda ningún evento ni localidad

  Escenario: Rechazar el registro cuando la fecha y hora de inicio no son estrictamente posteriores a la fecha y hora actual
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 18:00"
    Cuando el organizador intenta registrar primero el evento "Conversatorio de Cine" con fecha "2026-12-10", hora de inicio "18:00" y lugar "Sala Alterna" con localidad "General" (aforo 40, precio 10000 COP), y luego con fecha "2026-12-09" y hora de inicio "18:00"
    Entonces el sistema rechaza ambos intentos informando que la fecha y hora de inicio del evento (America/Bogota) deben ser estrictamente posteriores a la fecha y hora actual
    Y no se guarda ningún evento ni localidad

  Escenario: EAC-03 Validar vigencia temporal al registrar borrador adelantando el reloj controlable sin espera en tiempo real
    Dado que el sistema opera en modo demostración con el reloj controlable fijado en "2026-12-10 17:00" (America/Bogota, UTC-5)
    Cuando se adelanta el reloj controlable a "2026-12-10 18:05" (America/Bogota, UTC-5) y de inmediato el organizador intenta registrar el evento "Muestra Escénica" con fecha "2026-12-10", hora de inicio "18:00" y lugar "Teatro 8 de Junio", con localidad "General" (aforo 80, precio 12000 COP)
    Entonces con 0 segundos de espera en tiempo real el sistema rechaza el registro por tener fecha y hora de inicio no posteriores a la hora del reloj controlable
    Y no se guarda ningún evento ni localidad
