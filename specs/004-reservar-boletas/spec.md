# language: es
# Traza: CU-04, EAC-02, EAC-03, EAC-05, OB-02, OB-04, RT-02, RT-04, RT-05, RT-06, RN-02, RN-04, PA-03, PA-04, PA-06, S-02, S-10, ADR-001, ADR-002, ADR-003, ADR-004, ADR-005, ADR-006
Característica: Reservar boletas
  Como comprador identificado sin contraseña
  Quiero seleccionar un evento publicado, una localidad y una cantidad de boletas aceptando el tratamiento de datos personales
  Para apartar temporalmente mi cupo durante 10 minutos con mi descuento aplicado según mi vinculación universitaria

  Escenario: Reservar boletas exitosamente para comprador externo a tarifa plena
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 10:00"
    Y existe un evento publicado "Festival de Danza Contemporánea" cuya hora de inicio es "2026-12-15 19:00" (America/Bogota)
    Y el evento tiene la localidad "General" con aforo 100, precio 20000 COP y 100 cupos disponibles
    Cuando el comprador con documento "1053123456", correo "carlos.perez@correo.com", celular "3001234567" y autorización de datos personales Ley 1581 solicita reservar 2 boletas en "General"
    Y la consulta al SIA determina que el comprador tiene vínculo "EXTERNO"
    Entonces el sistema registra una reserva en estado "vigente" con un código único generado
    Y la reserva conserva 2 boletas asociadas al comprador en la localidad "General"
    Y el valor total es 40000 COP y el descuento aplicado es 0 COP
    Y la reserva tiene fecha de expiración fijada exactamente en "2026-12-15 10:10" (10 minutos después)
    Y la localidad "General" pasa a tener 98 cupos disponibles

  Escenario: Reservar boletas aplicando el 50 % de descuento a estudiante verificado en el SIA en máximo 1 boleta
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 10:00"
    Y existe un evento publicado "Concierto de Jazz Universitario" con inicio "2026-12-15 20:00"
    Y tiene la localidad "Platea" con aforo 50, precio 30000 COP y 50 cupos disponibles
    Cuando el comprador con documento "1053789012", correo "estudiante@ucaldas.edu.co", celular "3109876543" y autorización Ley 1581 solicita 3 boletas en "Platea"
    Y la consulta al SIA determina que el comprador tiene vínculo "ESTUDIANTE"
    Y el comprador no tiene reservas vigentes ni boletas pagadas previas en ese evento
    Entonces el sistema registra la reserva en estado "vigente" con vencimiento a las "10:10"
    Y aplica un descuento del 50 % (15000 COP) sobre exactamente 1 boleta
    Y las 2 boletas restantes se liquidan a tarifa plena (30000 COP cada una)
    Y el descuento aplicado total de la reserva es 15000 COP y el valor total a pagar es 75000 COP
    Y la localidad "Platea" reduce su cupo disponible a 47

  Escenario: Reservar boletas aplicando el 30 % de descuento a egresado verificado en el SIA en máximo 1 boleta
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 10:00"
    Y existe un evento publicado "Obra Teatral Egresados" con inicio "2026-12-15 18:00"
    Y tiene la localidad "Balcón" con precio 25000 COP y 30 cupos disponibles
    Cuando el comprador con documento "1053654321", correo "egresado@alumni.ucaldas.edu.co", celular "3124567890" y autorización Ley 1581 solicita 2 boletas en "Balcón"
    Y la consulta al SIA determina que el comprador tiene vínculo "EGRESADO"
    Y el comprador no tiene reservas vigentes ni boletas pagadas previas en ese evento
    Entonces el sistema registra la reserva en estado "vigente" con vencimiento a las "10:10"
    Y aplica un descuento del 30 % (7500 COP) sobre exactamente 1 boleta
    Y la segunda boleta se liquida a tarifa plena (25000 COP)
    Y el descuento aplicado es 7500 COP y el valor total a pagar es 42500 COP

  Escenario: Reservar boletas con doble vínculo estudiante y egresado aplicando el beneficio mayor (50 %) en 1 boleta
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 10:00"
    Y existe un evento publicado "Recital de Poesía" con inicio "2026-12-15 19:30"
    Y tiene la localidad "General" con precio 16000 COP y 40 cupos disponibles
    Cuando el comprador con documento "1053999888", correo "doble.vinculo@ucaldas.edu.co", celular "3156789012" y autorización Ley 1581 solicita 1 boleta en "General"
    Y la consulta al SIA determina que el comprador tiene vínculo "AMBOS" (estudiante y egresado)
    Entonces el sistema aplica el beneficio mayor correspondiente a estudiante del 50 % (8000 COP)
    Y el descuento aplicado es 8000 COP y el valor total a pagar de la reserva es 8000 COP

  Escenario: No aplicar descuento en una segunda reserva del mismo evento si el comprador ya usó el beneficio
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 10:00"
    Y el comprador estudiante con documento "1053789012" ya posee una reserva vigente de 1 boleta con descuento aplicado en el evento "Concierto de Jazz Universitario"
    Cuando el mismo comprador solicita una segunda reserva de 2 boletas en la localidad "General" (precio 20000 COP) del mismo evento
    Y la consulta al SIA confirma su condición de "ESTUDIANTE"
    Entonces el sistema aprueba la reserva acumulando 3 boletas en total para el comprador en ese evento
    Y aplica 0 COP de descuento a esta segunda reserva por haberse agotado el beneficio de 1 boleta con descuento por evento
    Y el valor total de la segunda reserva es 40000 COP (2 boletas a tarifa plena)

  Escenario: Rechazar la reserva cuando supera el tope acumulado de 4 boletas por comprador en el mismo evento
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 10:00"
    Y el comprador con documento "1053123456" ya tiene 3 boletas acumuladas (entre reservas vigentes y boletas pagadas) en el evento "Festival de Danza Contemporánea"
    Cuando el comprador intenta reservar 2 boletas adicionales en cualquier localidad del mismo evento
    Entonces el sistema rechaza la solicitud informando que supera el límite máximo de 4 boletas por comprador en el evento
    Y no se aparta ningún cupo ni se crea ninguna reserva

  Escenario: Rechazar la reserva cuando la cantidad de boletas por reserva está fuera del rango permitido de 1 a 4
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 10:00"
    Y existe un evento publicado con localidad "General" disponible
    Cuando un comprador intenta reservar primero 0 boletas y luego 5 boletas en una sola solicitud
    Entonces el sistema rechaza ambos intentos informando que la cantidad de boletas por reserva debe estar entre 1 y 4
    Y no se crea ninguna reserva ni se modifica el cupo

  Escenario: Rechazar la reserva por falta de cupo disponible en la localidad
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 10:00"
    Y la localidad "VIP" de un evento publicado tiene aforo 20 y actualmente cuenta con 19 cupos comprometidos (entre reservas vigentes y pagadas), dejando 1 cupo disponible
    Cuando un comprador solicita reservar 2 boletas en la localidad "VIP"
    Entonces el sistema rechaza la reserva informando que no hay cupo disponible suficiente
    Y no se crea la reserva ni se aparta cupo adicional

  Escenario: Liberar automáticamente el cupo de reservas expiradas al evaluar la disponibilidad
    Dado que la localidad "Cámara" tiene aforo 5 y 5 boletas en una reserva con código "RES-EXP-01" cuyo vencimiento fue "2026-12-15 10:00"
    Y el reloj del sistema marca "2026-12-15 10:05" (America/Bogota)
    Y el evento inicia a las "2026-12-15 19:00"
    Cuando un nuevo comprador solicita reservar 3 boletas en la localidad "Cámara"
    Entonces el sistema reconoce como vencida la reserva "RES-EXP-01" y libera sus 5 cupos
    Y aprueba la nueva reserva de 3 boletas en estado "vigente" con vencimiento a las "10:15"
    Y la localidad "Cámara" pasa a tener 2 cupos disponibles restantes

  Escenario: Rechazar la reserva por cierre de venta al llegar o superar la hora de inicio del evento
    Dado que un evento publicado tiene fecha "2026-12-15" y hora de inicio "19:00" (America/Bogota)
    Y el reloj del sistema marca "2026-12-15 19:00" o posterior
    Cuando un comprador intenta reservar 1 boleta en cualquier localidad de ese evento
    Entonces el sistema rechaza la solicitud informando que la venta está cerrada por inicio del evento
    Y no se crea ninguna reserva

  Escenario: Rechazar la reserva si el evento no está en estado publicado
    Dado que existe un evento en estado "borrador" o "cancelado"
    Y el reloj marca una hora anterior a la hora de inicio del evento
    Cuando un comprador intenta enviar una reserva de boletas para dicho evento
    Entonces el sistema rechaza la solicitud indicando que el evento no está habilitado para reservas
    Y no se registra ninguna reserva

  Escenario: Rechazar la reserva si el comprador no autoriza el tratamiento de datos personales Ley 1581
    Dado que un comprador diligencia documento, correo y celular válidos para un evento publicado
    Cuando envía la solicitud de reserva sin aceptar la autorización de tratamiento de datos personales (consentimiento en falso)
    Entonces el sistema rechaza la solicitud informando que la aceptación de la política de datos es obligatoria
    Y no se crea la reserva ni se almacenan los datos del comprador

  Escenario: Rechazar la reserva cuando los datos de contacto del comprador son incompletos o inválidos
    Dado que un evento publicado tiene cupo disponible
    Cuando un comprador intenta reservar enviando documento vacío "", o correo con formato inválido "correo-invalido", o celular vacío ""
    Entonces el sistema rechaza la solicitud informando que el documento, correo válido y celular son obligatorios
    Y no se crea ninguna reserva ni se afecta el cupo

  Escenario: EAC-02 Garantizar cero sobreventa ante solicitudes concurrentes sobre el último cupo
    Dado que la localidad "Exclusiva" de un evento publicado tiene exactamente 2 cupos disponibles
    Cuando 20 compradores concurrentes envían solicitudes simultáneas para reservar boletas sobre dicha localidad
    Entonces el sistema serializa el acceso transaccional en PostgreSQL mediante bloqueo pesimista por fila (SELECT ... FOR UPDATE)
    Y se apartan exactamente 2 cupos sin exceder el aforo total
    Y el 100 % de las solicitudes que exceden el cupo disponible son rechazadas
    Y se comprueban 0 boletas reservadas o vendidas por encima del aforo en el 100 % de las ejecuciones

  Escenario: EAC-03 Validar vencimiento de reservas y cierre de venta con reloj controlable sin espera real
    Dado que el sistema opera en modo demostración con el reloj controlable fijado en "2026-12-20 14:00" (America/Bogota, UTC-5)
    Y existe una reserva de 2 boletas creada a las "14:00" con vencimiento "2026-12-20 14:10"
    Y el evento asociado inicia el "2026-12-20 18:00"
    Cuando el evaluador adelanta el reloj controlable a "2026-12-20 14:11"
    Entonces con 0 segundos de espera en tiempo real la reserva previa queda vencida y sus 2 cupos quedan inmediatamente disponibles para nuevas reservas
    Y al adelantar el reloj a "2026-12-20 18:00" con 0 segundos de espera en tiempo real el sistema rechaza de inmediato cualquier intento de reserva en el evento

  Escenario: EAC-05 Consulta al SIA y aplicación estricta del descuento en el núcleo
    Dado que el núcleo hexagonal se comunica con el SIA exclusivamente a través de la interfaz PuertoSIA
    Cuando se procesan reservas para compradores con vínculos ESTUDIANTE (50 %), EGRESADO (30 %) y AMBOS (50 %)
    Entonces el núcleo mantiene 0 tipos o esquemas externos del SIA importados
    Y el 100 % de los descuentos se aplican exactamente a máximo 1 boleta por comprador y evento
