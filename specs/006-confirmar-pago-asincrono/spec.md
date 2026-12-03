# language: es
# Traza: CU-06, ESC-03, EAC-01, EAC-02, EAC-03, EAC-04, EAC-06, OB-02, OB-03, OB-04, OB-05, RT-01, RT-02, RT-03, RT-04, RT-05, RT-06, RT-09, RN-02, RN-04, RN-05, PA-03, PA-04, PA-05, PA-06, PA-07, S-01, S-03, S-05, S-06, S-09, R-01, R-04, R-05, ADR-001, ADR-002, ADR-003, ADR-004, ADR-005, ADR-006
Característica: Procesar confirmación asíncrona de pago
  Como pasarela de pago integrada (o simulador en demostración)
  Quiero notificar de forma asíncrona la aprobación o el rechazo de un pago en estado pendiente
  Para resolver definitivamente la reserva emitiendo las boletas con QR cuando corresponda o ejecutando el reembolso automático cuando ya no haya cupo, se supere el límite del comprador o el evento haya iniciado o sido cancelado, sin sobreventa ni retención indebida de dinero

  Escenario: Confirmar un pago aprobado dentro del plazo de vigencia y antes del inicio del evento
    Dado que el evento "Concierto Sinfónico U. de Caldas" está en estado "publicado" con fecha "2026-12-15" y hora de inicio "19:00" (America/Bogota, UTC-5)
    Y existe la reserva "RES-2026-0601" en estado "vigente" del comprador con documento "1053123456" por 2 boletas en la localidad "Platea" (aforo 50, cupo disponible 48), valor total 60000 COP y vencimiento "2026-12-15 18:10"
    Y la reserva "RES-2026-0601" tiene un pago en estado "pendiente" por 60000 COP registrado con la pasarela "pasarela_a" y referencia externa "REF-A-0601"
    Y la fecha y hora actual del reloj es "2026-12-15 18:06" (America/Bogota)
    Cuando la pasarela "pasarela_a" envía la confirmación asíncrona con estado "aprobado" para la referencia externa "REF-A-0601"
    Entonces el pago cambia a estado "aprobado" conservando la pasarela "pasarela_a" y la referencia "REF-A-0601"
    Y la reserva "RES-2026-0601" cambia a estado "pagada"
    Y el sistema genera exactamente 2 boletas en estado "emitida" asociadas al comprador con código único aleatorio no consecutivo y QR
    Y el comprador recibe una notificación con sus 2 boletas y sus QR por el servicio de mensajería configurado

  Escenario: Registrar un rechazo asíncrono con la reserva aún vigente y desbloquear el reintento de pago
    Dado que el evento "Concierto Sinfónico U. de Caldas" está en estado "publicado" con inicio "2026-12-15 19:00" (America/Bogota)
    Y existe la reserva "RES-2026-0602" en estado "vigente" por 2 boletas con vencimiento "2026-12-15 18:10"
    Y la reserva "RES-2026-0602" tiene un pago en estado "pendiente" con pasarela "pasarela_a" y referencia externa "REF-A-0602"
    Y la fecha y hora actual del reloj es "2026-12-15 18:07" (America/Bogota)
    Cuando la pasarela "pasarela_a" envía la confirmación asíncrona con estado "rechazado" para la referencia externa "REF-A-0602"
    Entonces el pago cambia a estado "rechazado"
    Y la reserva "RES-2026-0602" conserva el estado "vigente" hasta "2026-12-15 18:10"
    Y queda desbloqueada la posibilidad de iniciar un nuevo intento de pago sobre "RES-2026-0602" antes de "2026-12-15 18:10"
    Y no se emiten boletas ni se solicita ningún reembolso

  Escenario: Registrar un rechazo asíncrono cuando la reserva ya superó su tiempo de expiración
    Dado que el evento "Concierto Sinfónico U. de Caldas" está en estado "publicado" con inicio "2026-12-15 19:00" (America/Bogota)
    Y existe la reserva "RES-2026-0603" por 3 boletas en la localidad "General" (aforo 100, sin otras reservas ni ventas) cuyo vencimiento fue "2026-12-15 18:10"
    Y la reserva "RES-2026-0603" tiene un pago en estado "pendiente" con pasarela "pasarela_a" y referencia externa "REF-A-0603"
    Y la fecha y hora actual del reloj es "2026-12-15 18:15" (America/Bogota)
    Cuando la pasarela "pasarela_a" envía la confirmación asíncrona con estado "rechazado" para la referencia externa "REF-A-0603"
    Entonces el pago cambia a estado "rechazado"
    Y la reserva "RES-2026-0603" queda en estado "vencida" manteniendo liberados los 100 cupos en la localidad "General"
    Y el comprador no puede iniciar un nuevo intento de pago sobre "RES-2026-0603"
    Y no se emiten boletas ni se solicita ningún reembolso

  Escenario: Confirmar un pago aprobado tardío cuando la reserva ya venció pero aún hay cupo disponible y el evento no ha iniciado
    Dado que el evento "Festival de Danza Contemporánea" está en estado "publicado" con inicio "2026-12-15 19:00" (America/Bogota)
    Y la localidad "VIP" tiene aforo 10 y cuenta con 7 boletas en otras reservas ya pagadas
    Y existe la reserva "RES-2026-0604" por 2 boletas en "VIP" por valor de 80000 COP cuyo vencimiento fue "2026-12-15 18:10", dejando 3 cupos disponibles en "VIP" tras expirar
    Y la reserva "RES-2026-0604" tiene un pago en estado "pendiente" con pasarela "pasarela_a" y referencia externa "REF-A-0604"
    Y la fecha y hora actual del reloj es "2026-12-15 18:20" (America/Bogota)
    Cuando la pasarela "pasarela_a" envía la confirmación asíncrona con estado "aprobado" para la referencia externa "REF-A-0604"
    Entonces el pago cambia a estado "aprobado"
    Y la reserva "RES-2026-0604" pasa a estado "pagada"
    Y la localidad "VIP" pasa a tener exactamente 1 cupo disponible (9 boletas pagadas sobre aforo 10)
    Y el sistema genera exactamente 2 boletas en estado "emitida" con código único y QR
    Y el comprador recibe una notificación con sus 2 boletas y sus QR por el servicio de mensajería configurado

  Escenario: Reembolsar automáticamente un pago aprobado tardío cuando ya no hay cupo suficiente en la localidad
    Dado que el evento "Festival de Danza Contemporánea" está en estado "publicado" con inicio "2026-12-15 19:00" (America/Bogota)
    Y la localidad "VIP" tiene aforo 10
    Y existe la reserva "RES-2026-0605" por 2 boletas en "VIP" por valor de 80000 COP cuyo vencimiento fue "2026-12-15 18:10", con un pago en estado "pendiente" cobrado por "pasarela_a" y referencia externa "REF-A-0605"
    Y después de las "18:10" otros compradores adquirieron boletas en "VIP" acumulando 9 boletas pagadas y dejando solo 1 cupo disponible
    Y la fecha y hora actual del reloj es "2026-12-15 18:25" (America/Bogota)
    Cuando la pasarela "pasarela_a" envía la confirmación asíncrona con estado "aprobado" para la referencia externa "REF-A-0605"
    Entonces el pago transiciona de "pendiente" a "aprobado" y de inmediato a estado "reembolsado"
    Y la reserva "RES-2026-0605" queda en estado "vencida"
    Y no se emite ninguna boleta para "RES-2026-0605" y la localidad "VIP" conserva 1 cupo disponible con 0 sobreventa
    Y el sistema solicita automáticamente el reembolso íntegro de 80000 COP a través de "pasarela_a" para la referencia "REF-A-0605"
    Y el comprador recibe una notificación de reembolso indicando la falta de cupo disponible por el servicio de mensajería configurado

  Escenario: Reembolsar automáticamente un pago aprobado recibido en o después de la hora de inicio del evento
    Dado que el evento "Obra Teatral Egresados" está en estado "publicado" con fecha "2026-12-15" y hora de inicio "19:00" (America/Bogota)
    Y su localidad "General" tiene 40 cupos disponibles
    Y existe la reserva "RES-2026-0606" por 1 boleta de 25000 COP creada a las "2026-12-15 18:55" con vencimiento "2026-12-15 19:05" y un pago en estado "pendiente" en "pasarela_a" con referencia "REF-A-0606"
    Y la fecha y hora actual del reloj es "2026-12-15 19:00" (America/Bogota)
    Cuando la pasarela "pasarela_a" envía la confirmación asíncrona con estado "aprobado" para la referencia externa "REF-A-0606"
    Entonces el pago transiciona de "pendiente" a "aprobado" y de inmediato a estado "reembolsado" por cierre de venta
    Y la reserva "RES-2026-0606" queda en estado "vencida"
    Y no se emite ninguna boleta
    Y el sistema solicita automáticamente el reembolso íntegro de 25000 COP a través de "pasarela_a" para la referencia "REF-A-0606"
    Y el comprador recibe una notificación de reembolso indicando que el evento ya inició por el servicio de mensajería configurado

  Escenario: Reembolsar automáticamente un pago aprobado tardío cuando el mismo comprador ya superaría el tope de boletas o de descuento en el evento
    Dado que el comprador estudiante con documento "1053789012" dejó vencer a las "2026-12-15 18:10" la reserva "RES-2026-0607" de 3 boletas por 75000 COP (con 1 descuento del 50 % aplicado) cuyo pago "REF-A-0607" en "pasarela_a" quedó en estado "pendiente"
    Y a las "2026-12-15 18:12" el mismo comprador creó y pagó otra reserva de 2 boletas (con 1 descuento del 50 % aplicado) en el mismo evento antes de su inicio "19:00"
    Y la localidad aún cuenta con 10 cupos generales disponibles a las "2026-12-15 18:15"
    Cuando la pasarela "pasarela_a" envía la confirmación asíncrona con estado "aprobado" para "REF-A-0607" a las "2026-12-15 18:15"
    Entonces el sistema detecta que reactivar "RES-2026-0607" superaría el máximo de 4 boletas y de 1 boleta con descuento por comprador en el evento
    Y el pago "REF-A-0607" transiciona de "pendiente" a "aprobado" y de inmediato a estado "reembolsado"
    Y la reserva "RES-2026-0607" permanece en estado "vencida" sin emitir boletas adicionales
    Y el sistema solicita automáticamente el reembolso íntegro de 75000 COP por "pasarela_a" y notifica el reembolso al comprador

  Escenario: Procesar confirmación asíncrona recibida después de que el organizador canceló el evento
    Dado que existen dos reservas ("RES-2026-0608A" y "RES-2026-0608B") que tenían pagos en estado "pendiente" por 30000 COP con pasarela "pasarela_b" y referencias "REF-B-0608A" y "REF-B-0608B"
    Y antes de recibir respuesta de la pasarela el organizador canceló el evento pasándolo a estado "cancelado" y dejando ambas reservas en estado "cancelada"
    Cuando la pasarela "pasarela_b" envía confirmación "aprobado" para "REF-B-0608A" y confirmación "rechazado" para "REF-B-0608B"
    Entonces el pago "REF-B-0608A" transiciona de "pendiente" a "aprobado" y de inmediato a "reembolsado" solicitando el reembolso íntegro por "pasarela_b" y notificando al comprador
    Y el pago "REF-B-0608B" cambia a estado "rechazado" sin solicitar reembolso
    Y ambas reservas conservan el estado "cancelada" y no se emite ninguna boleta

  Escenario: Ignorar de forma idempotente notificaciones asíncronas duplicadas sobre pagos ya resueltos
    Dado que el pago con referencia externa "REF-A-0601" de "pasarela_a" ya fue procesado previamente y se encuentra en estado "aprobado", "rechazado" o "reembolsado"
    Cuando "pasarela_a" envía una segunda notificación asíncrona para la misma referencia externa "REF-A-0601"
    Entonces el sistema responde de forma idempotente confirmando la recepción sin alterar el estado del pago ni de la reserva
    Y no reemite boletas, no duplica reembolsos ni reenvía notificaciones al comprador

  Escenario: Rechazar notificaciones asíncronas con referencia externa inexistente o pasarela no coincidente
    Dado que existe un pago en estado "pendiente" con referencia externa "REF-A-0614" registrado con "pasarela_a"
    Cuando se recibe una notificación asíncrona para una referencia inexistente "REF-INEXISTENTE" o para "REF-A-0614" indicando la pasarela "pasarela_b"
    Entonces el sistema rechaza ambas solicitudes informando que el pago indicado no existe para esa pasarela
    Y el pago "REF-A-0614" permanece intacto en estado "pendiente"

  Escenario: Disparar la confirmación asíncrona desde los controles de demostración de la interfaz web en cualquier modo de reloj
    Dado que en la interfaz web existe una reserva con un pago registrado en estado "pendiente" (tanto con reloj del sistema como con reloj controlable activo)
    Cuando el evaluador utiliza el simulador de confirmación asíncrona visible en la interfaz web seleccionando el resultado "aprobado" o "rechazado" para dicho pago pendiente
    Entonces la aplicación envía la notificación al webhook de la pasarela original del pago y procesa la confirmación asíncrona
    Y actualiza en pantalla el estado de la reserva, del pago y, según corresponda, las boletas emitidas con QR o el aviso de reembolso

  Escenario: EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo preservando reembolsos por el medio original
    Dado que la reserva "RES-2026-0609" dejó un pago "pendiente" por 40000 COP iniciado con "pasarela_a" (referencia "REF-A-0609") mientras la mensajería estaba configurada en consola
    Y el gerente de soporte edita únicamente el archivo ".env" cambiando la pasarela activa a "pasarela_b" y la mensajería activa a archivo de log, y reinicia el servicio
    Cuando llega una confirmación tardía "aprobado" sin cupo disponible para "REF-A-0609" y además se confirma un nuevo pago pendiente "REF-B-0610" iniciado con "pasarela_b"
    Entonces el reembolso automático de "REF-A-0609" se ejecuta sobre el medio original "pasarela_a" y la confirmación de "REF-B-0610" se procesa con "pasarela_b"
    Y ambas notificaciones quedan registradas mediante el adaptador de mensajería en archivo
    Y existen 0 archivos modificados dentro de "nucleo/" en el historial de Git y el cambio de configuración se completa en menos de 5 minutos

  Escenario: EAC-02 Garantizar cero sobreventa ante confirmaciones tardías y reservas concurrentes sobre el último cupo
    Dado que la localidad "Cámara" de un evento publicado antes de su hora de inicio tiene aforo 10 y 8 boletas ya pagadas, quedando un cupo disponible C = 2
    Y existen múltiples reservas vencidas con pagos en estado "pendiente" de 1 boleta sobre "Cámara"
    Cuando llegan hasta 20 solicitudes concurrentes combinando confirmaciones asíncronas tardías con estado "aprobado" y nuevas solicitudes de reserva sobre "Cámara"
    Entonces el sistema serializa la verificación de disponibilidad y asigna como máximo los 2 cupos restantes
    Y toda confirmación tardía aprobada que no alcance cupo pasa a estado "reembolsado" con reembolso automático y notificación al comprador
    Y se verifican 0 boletas reservadas o vendidas por encima del aforo 10 en el 100 % de las ejecuciones concurrentes

  Escenario: EAC-03 Validar confirmación tardía y reembolso por inicio del evento con reloj controlable sin espera en tiempo real
    Dado que el sistema opera en modo demostración con el reloj controlable fijado en "2026-12-20 17:00" (America/Bogota, UTC-5)
    Y el evento "Recital de Guitarra" está publicado con inicio "2026-12-20 18:00" y localidad "General" con 10 cupos disponibles
    Y existen dos reservas de 1 boleta ("RES-2026-0611" y "RES-2026-0612") creadas a las "17:00" con vencimiento "2026-12-20 17:10" y pagos en estado "pendiente" ("REF-A-0611" y "REF-A-0612")
    Cuando se adelanta el reloj controlable a "2026-12-20 17:11" y se confirma como "aprobado" el pago "REF-A-0611", y luego se adelanta el reloj controlable a "2026-12-20 18:00" y se confirma como "aprobado" el pago "REF-A-0612"
    Entonces con 0 segundos de espera en tiempo real en el 100 % de los casos, a las "17:11" las reservas expiradas liberan su cupo y "RES-2026-0611" se confirma como "pagada" por haber cupo disponible, mientras que a las "18:00" el pago "REF-A-0612" pasa de inmediato a "reembolsado" por cierre de venta sin emitir boletas

  Escenario: EAC-04 Emitir boletas con códigos únicos criptográficos y QR determinista en confirmaciones asíncronas aprobadas
    Dado que una reserva de 4 boletas con pago en estado "pendiente" recibe confirmación asíncrona con estado "aprobado" (dentro de plazo o tardía con cupo disponible antes del inicio del evento)
    Cuando el sistema completa la emisión de las 4 boletas
    Entonces se verifican 0 códigos repetidos y 0 códigos consecutivos en el 100 % de las boletas emitidas, cada una con al menos 128 bits de entropía criptográfica
    Y el 100 % de las 4 boletas tienen su imagen QR generada de forma determinista a partir de su código único

  Escenario: EAC-06 Impedir cobros duplicados mientras el pago permanece pendiente de confirmación asíncrona
    Dado que la reserva "RES-2026-0613" permanece vigente antes del inicio del evento y tiene exactamente 1 pago en estado "pendiente" esperando confirmación asíncrona
    Cuando se envían 20 solicitudes adicionales de inicio de cobro sobre "RES-2026-0613" antes de recibir la confirmación asíncrona de la pasarela
    Entonces el 100 % de las 20 solicitudes adicionales son rechazadas manteniendo 0 cobros duplicados por reserva hasta que la confirmación asíncrona resuelva el pago pendiente
