# language: es
# Traza: CU-05, EAC-01, EAC-03, EAC-04, EAC-06, OB-03, OB-05, RT-01, RT-02, RT-03, RT-04, RT-05, RT-06, RT-09, RN-02, RN-04, RN-05, PA-03, PA-04, PA-05, PA-06, PA-07, S-01, S-05, S-09, ADR-001, ADR-002, ADR-003, ADR-004, ADR-005, ADR-006
Característica: Pagar una reserva
  Como comprador identificado sin contraseña
  Quiero iniciar y completar el pago de una reserva vigente
  Para obtener boletas válidas con QR sin pagar dos veces ni pagar fuera del plazo

  Escenario: Aprobar el pago de una reserva vigente y emitir sus boletas
    Dado que existe una reserva vigente del comprador con documento "123456789", código "RES-2026-0501", 3 boletas de una localidad cuyo precio final total es 45000 COP y vencimiento "2026-12-15 18:10"
    Y el reloj del sistema marca "2026-12-15 18:05" (America/Bogota)
    Y el evento inicia el "2026-12-15" a las "19:00" (America/Bogota)
    Cuando el comprador inicia el pago de la reserva antes de su vencimiento
    Entonces la pasarela configurada registra el cobro aprobado por 45000 COP
    Y el pago conserva el identificador de la pasarela que realizó el cobro
    Y la reserva cambia a estado "pagada"
    Y el sistema genera exactamente 3 boletas con estado "emitida"
    Y las 3 boletas quedan asociadas al comprador y tienen código único y QR
    Y el comprador recibe una notificación con sus boletas por el servicio de mensajería configurado

  Escenario: Rechazar el cobro y conservar la reserva vigente para reintentar
    Dado que existe una reserva vigente con código "RES-2026-0502", 2 boletas y vencimiento "2026-12-16 12:10"
    Y el reloj del sistema marca "2026-12-16 12:05" (America/Bogota)
    Y el evento asociado inicia el "2026-12-16" a las "13:00"
    Cuando la pasarela rechaza el cobro de esa reserva
    Entonces el pago queda registrado en estado "rechazado"
    Y la reserva conserva el estado "vigente"
    Y el comprador puede iniciar otro intento antes de "2026-12-16 12:10"
    Y no se generan boletas ni códigos QR

  Escenario: Mantener el pago pendiente y bloquear nuevos intentos
    Dado que existe una reserva vigente con código "RES-2026-0503", 1 boleta y vencimiento "2026-12-17 15:10"
    Y el reloj del sistema marca "2026-12-17 15:06" (America/Bogota)
    Y el evento asociado inicia el "2026-12-17" a las "16:00"
    Cuando la pasarela responde que el cobro queda pendiente
    Entonces el pago queda registrado en estado "pendiente"
    Y la reserva conserva el estado "vigente"
    Y el plazo de vencimiento continúa hasta "2026-12-17 15:10"
    Y el sistema confirma al comprador que el cobro está pendiente

  Escenario: Rechazar un nuevo cobro mientras exista un pago pendiente
    Dado que la reserva "RES-2026-0503" tiene un pago en estado "pendiente"
    Y su vencimiento aún no ha llegado y el evento todavía no ha iniciado
    Cuando el comprador intenta iniciar un segundo pago de esa reserva
    Entonces el sistema rechaza el segundo intento
    Y conserva un único pago "pendiente" asociado a la reserva
    Y no inicia un segundo cobro en la pasarela
    Y no genera boletas

  Escenario: Rechazar el pago de una reserva vencida
    Dado que existe una reserva con código "RES-2026-0504", estado "vigente" y vencimiento "2026-12-18 10:10"
    Y el reloj del sistema marca "2026-12-18 10:11" (America/Bogota)
    Cuando el comprador intenta pagar esa reserva
    Entonces el sistema rechaza el intento
    Y no inicia ningún cobro en la pasarela
    Y no genera boletas ni códigos QR

  Escenario: Rechazar el pago después de iniciarse la hora del evento
    Dado que existe una reserva vigente con código "RES-2026-0505" y vencimiento posterior a la hora de inicio
    Y el evento inicia el "2026-12-19" a las "20:00" (America/Bogota)
    Y el reloj del sistema marca "2026-12-19 20:00" (America/Bogota)
    Cuando el comprador intenta pagar esa reserva
    Entonces el sistema rechaza el intento por cierre de venta
    Y no inicia ningún cobro en la pasarela
    Y no genera boletas ni códigos QR

  Escenario: Impedir pagos simultáneos duplicados sobre la misma reserva
    Dado que la reserva "RES-2026-0506" está vigente y no tiene pagos pendientes
    Y dos compradores o solicitudes usan simultáneamente el mismo código de reserva
    Y el reloj marca una hora anterior al vencimiento y al inicio del evento
    Cuando las dos solicitudes intentan iniciar el cobro al mismo tiempo
    Entonces exactamente una solicitud queda registrada como pago "pendiente" y el sistema inicia exactamente un cobro
    Y la segunda solicitud es rechazada sin iniciar otro cobro
    Y existe 0 duplicidad de cobros para la reserva

  Escenario: EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo
    Dado que una reserva vigente puede pagarse con Pasarela A y el servicio de mensajería está configurado en consola
    Y el gerente de soporte cambia únicamente la configuración a Pasarela B y mensajería a archivo
    Cuando reinicia el servicio y paga una reserva aprobada
    Entonces el cobro se procesa con Pasarela B
    Y las boletas aprobadas se registran y se notifican mediante el adaptador de archivo
    Y el historial de cambios contiene 0 archivos modificados dentro de "nucleo/"
    Y el cambio queda aplicado en menos de 5 minutos

  Escenario: EAC-03 Validar vencimiento y cierre de venta con reloj controlable sin espera real
    Dado que el modo demostración usa el reloj controlable fijado en "2026-12-20 17:00" (America/Bogota)
    Y existe una reserva creada a las "16:55" con vencimiento "2026-12-20 17:05"
    Y su evento inicia el "2026-12-20" a las "18:00"
    Cuando el reloj se adelanta a "2026-12-20 17:06"
    Entonces con 0 segundos de espera en tiempo real el intento de pago de esa reserva es rechazado por vencimiento
    Y al fijar el reloj en "2026-12-20 18:00" sin esperar el sistema rechaza de inmediato el pago de cualquier reserva del evento iniciado

  Escenario: EAC-04 Generar códigos y QR seguros en cada boleta aprobada
    Dado que una reserva aprueba el pago de 4 boletas
    Cuando el sistema completa la emisión de las boletas
    Entonces las 4 boletas tienen 0 códigos repetidos y 0 códigos consecutivos
    Y cada código conserva al menos 128 bits de entropía criptográfica
    Y las 4 boletas tienen una imagen QR disponible
    Y el contenido del QR corresponde de forma determinista a su código único

  Escenario: EAC-06 Evitar cobro duplicado ante cualquier pago pendiente
    Dado que una reserva tiene exactamente un pago en estado "pendiente"
    Cuando se intentan realizar 20 solicitudes adicionales de pago sobre esa reserva
    Entonces el 100 % de las 20 solicitudes son rechazadas
    Y existe 0 cobros adicionales iniciados por esas solicitudes

  Escenario: Rechazar un intento aprobado o pendiente si la reserva ya está pagada
    Dado que la reserva "RES-2026-0507" ya está en estado "pagada"
    Y tiene 2 boletas emitidas
    Cuando el comprador intenta iniciar nuevamente el pago
    Entonces el sistema rechaza el intento
    Y no cambia el estado de la reserva
    Y no genera boletas adicionales ni inicia un cobro duplicado

  Escenario: Información económica obligatoria antes de cobrar
    Dado que el comprador inicia el pago de una reserva con 2 boletas cuyo precio final exacto total es 30000 COP
    Cuando el comprador revisa la información previa al cobro
    Entonces el sistema informa el precio final exacto en COP antes de iniciar la pasarela
    Y el monto presentado coincide con el monto enviado a la pasarela
