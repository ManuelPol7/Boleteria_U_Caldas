# language: es
# Traza: CU-01, OB-06, RT-01, RT-02, RT-04, RT-06, RN-02, S-04, S-06, ADR-001, ADR-002, ADR-003, ADR-004
# Nota de traza EAC: Ningún escenario EAC-01..EAC-06 de docs/drivers.md traza directamente a CU-01 (salvo que se acuerde validar fecha/hora futura con el reloj controlable de EAC-03/ADR-005).
Característica: Registrar evento en borrador
  Como organizador de eventos culturales de la Universidad de Caldas
  Quiero registrar un evento con sus datos básicos y sus localidades en un solo paso
  Para dejarlo guardado en estado borrador antes de publicarlo en la cartelera sin apoyo técnico

  Escenario: Registrar en un solo paso un evento en borrador con varias localidades válidas
    Dado que el organizador se encuentra en la vista administrativa de gestión de eventos
    Cuando registra el evento "Concierto Sinfónico U. de Caldas" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota) y lugar "Teatro 8 de Junio", junto con las localidades "Platea" (aforo 100, precio 30000 COP) y "General" (aforo 250, precio 15000 COP)
    # [NECESITA ACLARACIÓN: ¿Se permite registrar dos eventos con el mismo nombre, fecha, hora de inicio y lugar, o el sistema debe rechazar eventos duplicados?]
    Entonces el evento queda registrado de forma persistente con estado "borrador"
    Y el evento conserva exactamente las localidades "Platea" (aforo 100, precio 30000 COP) y "General" (aforo 250, precio 15000 COP)
    Y el evento no aparece en la cartelera pública visible para los compradores

  Escenario: Registrar un evento en borrador con una única localidad válida
    Dado que el organizador se encuentra en la vista administrativa de gestión de eventos
    Cuando registra el evento "Conferencia de Patrimonio Cultural" con fecha "2026-12-18", hora de inicio "10:00" (America/Bogota) y lugar "Auditorio Tulio Gómez Estrada", con una sola localidad "Única" (aforo 80, precio 10000 COP)
    Entonces el evento queda registrado de forma persistente con estado "borrador" y 1 localidad asociada

  Escenario: Rechazar el registro cuando faltan datos obligatorios del evento
    Dado que el organizador intenta registrar un nuevo evento
    Cuando envía el registro con el nombre vacío "", fecha "2026-12-15", hora de inicio "19:00" y lugar "Teatro 8 de Junio", con la localidad "General" (aforo 100, precio 20000 COP)
    Entonces el sistema rechaza el registro informando que los datos básicos del evento (nombre, fecha, hora de inicio y lugar) son obligatorios
    Y no se guarda ningún evento ni localidad

  Escenario: Rechazar el registro cuando el evento no incluye al menos una localidad
    Dado que el organizador intenta registrar un nuevo evento
    Cuando envía el evento "Obra de Teatro Universitario" con fecha "2026-12-20", hora de inicio "18:30" y lugar "Galpón de Bellas Artes", con 0 localidades
    Entonces el sistema rechaza el registro informando que el evento debe tener al menos una localidad
    Y no se guarda el evento

  Escenario: Rechazar el registro cuando una localidad tiene datos incompletos o aforo no positivo
    Dado que el organizador intenta registrar un nuevo evento con dos localidades
    Cuando envía el evento "Festival de Jazz" con fecha "2026-12-22", hora de inicio "20:00" y lugar "Teatro 8 de Junio", incluyendo "VIP" (aforo 50, precio 40000 COP) y "General" (aforo 0, precio 20000 COP)
    Entonces el sistema rechaza el registro completo informando que cada localidad debe tener nombre no vacío y un aforo entero mayor que 0
    Y no se guarda el evento ni ninguna de las dos localidades

  Escenario: Rechazar el registro cuando una localidad tiene un precio en COP inválido
    Dado que el organizador intenta registrar un nuevo evento
    Cuando envía el evento "Recital de Guitarra" con fecha "2026-12-19", hora de inicio "17:00" y lugar "Sala Carlos Pinzón", con la localidad "General" (aforo 60, precio -5000 COP)
    # [NECESITA ACLARACIÓN: ¿El precio en COP de cada localidad debe ser un entero estrictamente mayor que 0 (solo eventos pagos) o se permiten localidades gratuitas con precio 0 COP?]
    Entonces el sistema rechaza el registro informando que el precio de la localidad en COP no es válido
    Y no se guarda ningún evento ni localidad

  Escenario: Rechazar el registro cuando se repiten nombres de localidad en el mismo evento
    # [NECESITA ACLARACIÓN: ¿El nombre de cada localidad debe ser único dentro de un mismo evento (por ejemplo, impedir dos localidades llamadas "General" sin distinguir mayúsculas/minúsculas)?]
    Dado que el organizador intenta registrar un nuevo evento
    Cuando envía el evento "Encuentro Coral" con fecha "2026-12-21", hora de inicio "18:00" y lugar "Teatro 8 de Junio", con dos localidades llamadas "General" (aforo 100, precio 15000 COP) y "general" (aforo 50, precio 25000 COP)
    Entonces el sistema rechaza el registro informando que no pueden existir localidades con nombre repetido en el mismo evento
    Y no se guarda ningún evento ni localidad

  Escenario: Validar la fecha y hora de inicio al registrar el borrador
    # [NECESITA ACLARACIÓN: ¿Al registrar un evento en borrador la fecha y hora de inicio (America/Bogota) deben ser posteriores a la fecha y hora actual del reloj del sistema/controlable, o se permite registrar cualquier fecha y hora válida en el calendario y validar vigencia solo al publicar/vender?]
    Dado que la fecha y hora actual en Colombia (America/Bogota) es "2026-12-10 15:00"
    Cuando el organizador intenta registrar el evento "Conversatorio de Cine" con fecha "2026-12-09", hora de inicio "18:00" y lugar "Sala Alterna", con la localidad "General" (aforo 40, precio 10000 COP)
    Entonces el sistema rechaza el registro informando que la fecha y hora de inicio del evento deben ser futuras
    Y no se guarda ningún evento ni localidad
