# language: es
# Traza: CU-07, EAC-03, EAC-04, EAC-06, OB-01, OB-05, RT-01, RT-02, RT-04, RT-05, RT-06, RT-09, RN-02, RN-04, RN-05, PA-04, PA-07, S-03, S-06, S-08, R-07, ADR-001, ADR-002, ADR-003, ADR-004, ADR-005, ADR-006
Característica: Consultar reserva y boletas
  Como comprador identificado sin contraseña
  Quiero consultar en la interfaz web el estado de mi reserva ingresando mi número de documento junto con el código de reserva o mi correo registrado
  Para verificar el estado de mi apartado o pago, reintentar un cobro rechazado dentro del plazo y visualizar mis boletas emitidas con su código QR protegiendo mis datos personales

  Escenario: Consultar por documento y código una reserva pagada y visualizar sus boletas emitidas con QR
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 18:15"
    Y el evento "Concierto Sinfónico U. de Caldas" está en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota) y lugar "Teatro 8 de Junio"
    Y existe la reserva con código "RES-2026-0701" en estado "pagada" asociada al comprador con documento "1053123456", correo "carlos.perez@correo.com" y celular "3001234567" por 2 boletas en la localidad "Platea" (precio unitario 30000 COP), con descuento aplicado de 15000 COP y valor total de 45000 COP
    Y la reserva "RES-2026-0701" registra un pago en estado "aprobado" por 45000 COP y 2 boletas en estado "emitida" (1 con tarifa preferencial por 15000 COP y 1 a tarifa plena por 30000 COP)
    Cuando el comprador consulta en la interfaz web ingresando el documento "1053123456" y el código de reserva "RES-2026-0701"
    Entonces el sistema muestra la reserva "RES-2026-0701" en estado "pagada" junto con el evento "Concierto Sinfónico U. de Caldas" ("2026-12-15", "19:00", "Teatro 8 de Junio"), la localidad "Platea", la cantidad de 2 boletas, el descuento aplicado de 15000 COP, el valor total de 45000 COP y el estado del pago "aprobado"
    Y por minimización de datos personales (Ley 1581) muestra únicamente el documento "1053123456" y el correo enmascarado sin exponer el número de celular ni el correo completo en texto plano
    Y muestra las 2 boletas en estado "emitida", cada una con su código único aleatorio no consecutivo, su precio pagado en COP (15000 COP con tarifa preferencial y 30000 COP a tarifa plena) y su imagen QR visible
    Y no habilita la opción de iniciar un nuevo pago sobre la reserva "RES-2026-0701"

  Escenario: Consultar todas las reservas de un comprador ingresando documento y correo electrónico sin distinguir mayúsculas ni espacios extremos
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 18:15"
    Y el comprador con documento "1053789012" y correo "estudiante@ucaldas.edu.co" tiene dos reservas registradas: "RES-2026-0702A" creada a las "18:00" en estado "pagada" con 1 boleta "emitida" y "RES-2026-0702B" creada a las "18:10" en estado "vigente" con vencimiento "2026-12-15 18:20"
    Cuando el comprador realiza la consulta en la interfaz web ingresando el documento " 1053789012 " y el correo "  ESTUDIANTE@UCALDAS.EDU.CO  " sin diligenciar código de reserva
    Entonces el sistema lista todas las reservas del comprador ordenadas de la más reciente a la más antigua ("RES-2026-0702B" primero y "RES-2026-0702A" después)
    Y permite iniciar el pago sobre la reserva vigente "RES-2026-0702B" y visualizar la boleta en estado "emitida" con su imagen QR para "RES-2026-0702A"

  Escenario: Consultar con documento, código de reserva y correo simultáneos exigiendo coincidencia de los tres datos e ignorando mayúsculas
    Dado que la reserva "RES-2026-0701" pertenece al comprador con documento "1053123456" y correo "carlos.perez@correo.com"
    Cuando el comprador consulta ingresando simultáneamente documento "1053123456", código "  res-2026-0701  " y correo "CARLOS.PEREZ@CORREO.COM", y luego intenta con documento "1053123456", código "RES-2026-0701" y otro correo "otro@correo.com"
    Entonces el primer intento devuelve exitosamente la reserva "RES-2026-0701", mientras que el segundo intento informa que no se encontraron reservas asociadas a los datos ingresados

  Escenario: Consultar una reserva vigente con pago rechazado o sin cobros previos dentro del plazo para reintentar el pago
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 18:05"
    Y el evento "Concierto Sinfónico U. de Caldas" está en estado "publicado" con inicio "2026-12-15 19:00" (America/Bogota)
    Y existe la reserva "RES-2026-0703" en estado "vigente" del comprador con documento "1053123456" y correo "carlos.perez@correo.com" por 2 boletas en "General", valor total 40000 COP, descuento 0 COP y fecha de expiración "2026-12-15 18:10"
    Y el último intento de pago sobre "RES-2026-0703" quedó registrado en estado "rechazado"
    Cuando el comprador consulta la reserva ingresando el documento "1053123456" y el código "RES-2026-0703"
    Entonces el sistema muestra la reserva "RES-2026-0703" en estado "vigente" con vencimiento "2026-12-15 18:10", el precio final exacto a pagar de 40000 COP y el estado "rechazado" del intento previo
    Y habilita en la interfaz web la acción para reintentar el pago de "RES-2026-0703" antes de "2026-12-15 18:10"
    Y muestra 0 boletas emitidas y 0 códigos QR

  Escenario: Consultar una reserva con pago en estado pendiente manteniendo bloqueado el inicio de otro pago
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 18:06"
    Y el evento "Concierto Sinfónico U. de Caldas" está en estado "publicado" con inicio "2026-12-15 19:00" (America/Bogota)
    Y existe la reserva "RES-2026-0704" en estado "vigente" del comprador con documento "1053123456" con vencimiento "2026-12-15 18:10" y valor total 30000 COP
    Y la reserva "RES-2026-0704" tiene un pago registrado en estado "pendiente" esperando confirmación asíncrona de la pasarela
    Cuando el comprador consulta la reserva ingresando el documento "1053123456" y el código "RES-2026-0704"
    Entonces el sistema muestra la reserva "RES-2026-0704" indicando explícitamente que existe un pago en estado "pendiente" de confirmación
    Y mantiene deshabilitada la opción de iniciar un nuevo pago sobre "RES-2026-0704"
    Y muestra 0 boletas emitidas y 0 códigos QR hasta recibir confirmación aprobada

  Escenario: Consultar una reserva cuyo plazo de 10 minutos expiró sin pago aprobado ni pendiente
    Dado que existe la reserva "RES-2026-0705" del comprador con documento "1053123456" creada el "2026-12-15 18:00" con fecha de expiración "2026-12-15 18:10" y sin pagos aprobados ni pendientes
    Y la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 18:11"
    Cuando el comprador consulta la reserva ingresando el documento "1053123456" y el código "RES-2026-0705"
    Entonces el sistema presenta la reserva "RES-2026-0705" en estado "vencida"
    Y no habilita la opción de iniciar ni reintentar el pago
    Y muestra 0 boletas emitidas y 0 códigos QR

  Escenario: Consultar una reserva vencida cuyo pago tardío fue reembolsado automáticamente
    Dado que existe la reserva "RES-2026-0706" del comprador con documento "1053123456" que quedó en estado "vencida" tras procesarse una confirmación tardía sin cupo disponible
    Y el pago asociado por 60000 COP se encuentra en estado "reembolsado"
    Cuando el comprador consulta la reserva ingresando el documento "1053123456" y el código "RES-2026-0706"
    Entonces el sistema muestra la reserva "RES-2026-0706" en estado "vencida" e informa que su pago por 60000 COP está en estado "reembolsado"
    Y no habilita la opción de iniciar ni reintentar el pago y muestra 0 boletas emitidas y 0 códigos QR

  Escenario: Impedir iniciar o reintentar el pago desde la consulta cuando el evento ya alcanzó o superó su hora de inicio
    Dado que el evento "Obra Teatral Egresados" está en estado "publicado" con fecha "2026-12-15" y hora de inicio "19:00" (America/Bogota)
    Y existe la reserva "RES-2026-0707" del comprador con documento "1053654321" creada a las "2026-12-15 18:55" con vencimiento "2026-12-15 19:05" y un pago previo en estado "rechazado"
    Y la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 19:00"
    Cuando el comprador consulta la reserva ingresando el documento "1053654321" y el código "RES-2026-0707"
    Entonces el sistema informa que la venta del evento está cerrada por inicio del evento y mantiene deshabilitada la opción de reintentar el pago
    Y muestra 0 boletas emitidas y 0 códigos QR

  Escenario: Consultar una reserva cancelada por cancelación del evento ocultando el QR de boletas anuladas
    Dado que el organizador canceló el evento "Festival de Jazz", pasándolo a estado "cancelado"
    Y la reserva "RES-2026-0708" del comprador con documento "1053123456", que había sido pagada previamente por 40000 COP con 1 boleta emitida, pasó a estado "cancelada" con su pago en estado "reembolsado" y su boleta en estado "anulada"
    Cuando el comprador consulta la reserva ingresando el documento "1053123456" y el código "RES-2026-0708"
    Entonces el sistema muestra la reserva "RES-2026-0708" en estado "cancelada", indica que el evento está "cancelado" e informa que el pago de 40000 COP se encuentra en estado "reembolsado"
    Y muestra la boleta con su código único y estado "anulada", ocultando su imagen QR para impedir intentos de ingreso con una boleta invalidada
    Y no habilita ninguna opción de pago sobre "RES-2026-0708"

  Escenario: Proteger datos personales y boletas rechazando consultas donde el documento no coincide con el titular
    Dado que la reserva "RES-2026-0701" en estado "pagada" con 2 boletas emitidas pertenece al comprador con documento "1053123456" y correo "carlos.perez@correo.com"
    Cuando otro usuario intenta consultar ingresando primero el documento "9999999999" con el código "RES-2026-0701" y luego el documento "9999999999" con el correo "carlos.perez@correo.com"
    Entonces en ambos intentos el sistema responde informando que no se encontraron reservas asociadas a los datos ingresados, sin revelar que el código o el correo pertenecen a otro documento
    Y expone 0 datos personales, 0 detalles de reserva y 0 boletas o códigos QR del titular "1053123456"

  Escenario: Informar ausencia de resultados cuando el código de reserva o el correo no existen para el documento indicado
    Dado que no existe ninguna reserva registrada para el documento "1053000111"
    Cuando el comprador consulta ingresando el documento "1053000111" junto con el código "RES-INEXISTENTE" o junto con el correo "sin.reservas@correo.com"
    Entonces el sistema informa que no se encontraron reservas asociadas a los datos suministrados

  Escenario: Rechazar la consulta cuando se omite el documento o no se proporciona ni código de reserva ni correo válido
    Dado que un usuario accede al formulario de consulta de reserva y boletas en la interfaz web
    Cuando intenta consultar enviando primero el documento vacío "" con código "RES-2026-0701", luego el documento "1053123456" con código vacío "" y correo vacío "", y finalmente el documento "1053123456" con código vacío "" y correo con formato inválido "correo-sin-arroba"
    Entonces el sistema rechaza los tres intentos informando que debe ingresar el número de documento acompañado del código de reserva o de un correo electrónico válido

  Escenario: EAC-04 Verificar códigos únicos no consecutivos e imagen QR determinista al consultar boletas emitidas
    Dado que existe una reserva en estado "pagada" con código "RES-2026-0709" del comprador con documento "1053123456" que cuenta con 4 boletas en estado "emitida"
    Cuando el comprador consulta dos veces consecutivas la reserva ingresando el documento "1053123456" y el código "RES-2026-0709"
    Entonces en el 100 % de las 4 boletas consultadas se verifican 0 códigos repetidos y 0 códigos consecutivos, conservando cada código al menos 128 bits de entropía criptográfica
    Y el 100 % de las 4 boletas incluyen su imagen QR disponible generada de forma determinista, siendo la representación QR de cada boleta idéntica entre la primera y la segunda consulta

  Escenario: EAC-03 Reflejar de inmediato en la consulta el vencimiento de la reserva y el cierre de venta adelantando el reloj controlable sin espera real
    Dado que el sistema opera en modo demostración con el reloj controlable fijado en "2026-12-20 17:50" (America/Bogota, UTC-5)
    Y existe el evento publicado "Recital de Guitarra" con inicio "2026-12-20 18:05" (America/Bogota)
    Y existen dos reservas del comprador con documento "1053123456" sobre ese evento: "RES-2026-0710" creada a las "17:50" con vencimiento "2026-12-20 18:00" (con un intento previo "rechazado") y "RES-2026-0711" creada a las "17:58" con vencimiento "2026-12-20 18:08" (sin cobros previos)
    Cuando se adelanta el reloj controlable a "2026-12-20 18:00" y el comprador consulta "RES-2026-0710", y luego se adelanta el reloj controlable a "2026-12-20 18:05" y el comprador consulta "RES-2026-0711"
    Entonces con 0 segundos de espera en tiempo real en el 100 % de los casos, a las "18:00" la reserva "RES-2026-0710" se muestra de inmediato en estado "vencida" con el reintento de pago deshabilitado, y a las "18:05" la consulta de "RES-2026-0711" muestra de inmediato el cierre de venta por inicio del evento con la opción de pago deshabilitada

  Escenario: EAC-06 Mantener bloqueados cobros duplicados desde la consulta mientras la reserva tiene un pago pendiente
    Dado que la reserva "RES-2026-0712" del comprador con documento "1053123456" está vigente antes del inicio del evento y tiene exactamente 1 pago en estado "pendiente"
    Cuando el comprador consulta "RES-2026-0712" y se envían 20 intentos adicionales de cobro sobre esa reserva mientras el pago continúa en estado "pendiente"
    Entonces la vista de consulta mantiene bloqueada la opción de pago y el 100 % de los 20 intentos adicionales son rechazados con 0 cobros duplicados por reserva
