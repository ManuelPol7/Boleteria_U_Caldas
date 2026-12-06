# language: es
# Traza: CU-09, ESC-04, EAC-01, EAC-03, OB-05, RT-01, RT-02, RT-03, RT-04, RT-05, RT-06, RN-02, RN-04, RN-05, PA-03, PA-04, PA-05, PA-06, S-01, S-03, S-09, R-08, ADR-001, ADR-002, ADR-003, ADR-004, ADR-005, ADR-006
Característica: Cancelar un evento
  Como organizador de eventos culturales de la Universidad de Caldas
  Quiero cancelar un evento publicado retirándolo de la cartelera, anulando sus reservas vigentes, reembolsando las boletas pagadas por el mismo medio de pago original y notificando a cada comprador afectado
  Para poder desistir de un evento garantizando que ningún comprador quede sin reembolso ni sin aviso

  Escenario: Cancelar un evento publicado sin reservas ni boletas
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 10:00"
    Y existe el evento "Taller de Cerámica" en estado "publicado" con fecha "2026-12-20", hora de inicio "14:00" (America/Bogota), lugar "Sala de Artes" y la localidad "General" (aforo 30, precio 10000 COP) sin ninguna reserva registrada
    Cuando el organizador solicita cancelar el evento "Taller de Cerámica"
    Entonces el evento "Taller de Cerámica" cambia a estado "cancelado"
    Y el evento ya no aparece en la cartelera pública
    Y no se ejecuta ningún reembolso ni se envía ninguna notificación

  Escenario: Cancelar un evento publicado con reservas vigentes que aún no fueron pagadas
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 10:00"
    Y existe el evento "Recital de Flauta" en estado "publicado" con fecha "2026-12-18", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "Platea" (aforo 50, precio 20000 COP)
    Y existe la reserva "RES-2026-0901" en estado "vigente" del comprador con documento "1053111222" por 2 boletas en la localidad "Platea" con expiración en "2026-12-10 10:10"
    Y existe la reserva "RES-2026-0902" en estado "vigente" del comprador con documento "1053333444" por 3 boletas en la localidad "Platea" con expiración en "2026-12-10 10:10"
    Y ninguna de las dos reservas tiene pagos asociados
    Cuando el organizador solicita cancelar el evento "Recital de Flauta"
    Entonces el evento "Recital de Flauta" cambia a estado "cancelado"
    Y la reserva "RES-2026-0901" cambia a estado "cancelada"
    Y la reserva "RES-2026-0902" cambia a estado "cancelada"
    Y no se ejecuta ningún reembolso porque no hubo pagos
    Y ambos compradores reciben una notificación de cancelación del evento por el servicio de mensajería configurado

  Escenario: Cancelar un evento publicado con reservas pagadas reembolsando por el medio de pago original
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 10:00"
    Y existe el evento "Concierto de Navidad" en estado "publicado" con fecha "2026-12-22", hora de inicio "20:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "VIP" (aforo 80, precio 50000 COP)
    Y existe la reserva "RES-2026-0903" en estado "pagada" del comprador con documento "1053500100" por 2 boletas en la localidad "VIP" con valor total 100000 COP
    Y la reserva "RES-2026-0903" tiene un pago en estado "aprobado" por 100000 COP registrado con la pasarela "pasarela_a" y referencia externa "REF-A-0903"
    Y existen 2 boletas en estado "emitida" asociadas a la reserva "RES-2026-0903"
    Y existe la reserva "RES-2026-0904" en estado "pagada" del comprador con documento "1053600200" por 1 boleta en la localidad "VIP" con valor total 50000 COP
    Y la reserva "RES-2026-0904" tiene un pago en estado "aprobado" por 50000 COP registrado con la pasarela "pasarela_b" y referencia externa "REF-B-0904"
    Y existe 1 boleta en estado "emitida" asociada a la reserva "RES-2026-0904"
    Cuando el organizador solicita cancelar el evento "Concierto de Navidad"
    Entonces el evento "Concierto de Navidad" cambia a estado "cancelado"
    Y la reserva "RES-2026-0903" cambia a estado "cancelada"
    Y las 2 boletas de "RES-2026-0903" cambian a estado "anulada"
    Y el sistema solicita el reembolso íntegro de 100000 COP a través de la pasarela original "pasarela_a" para la referencia "REF-A-0903"
    Y el pago "REF-A-0903" cambia a estado "reembolsado"
    Y la reserva "RES-2026-0904" cambia a estado "cancelada"
    Y la boleta de "RES-2026-0904" cambia a estado "anulada"
    Y el sistema solicita el reembolso íntegro de 50000 COP a través de la pasarela original "pasarela_b" para la referencia "REF-B-0904"
    Y el pago "REF-B-0904" cambia a estado "reembolsado"
    Y ambos compradores reciben una notificación de cancelación y reembolso por el servicio de mensajería configurado

  Escenario: Cancelar un evento con mezcla de reservas vigentes, pagadas, vencidas y ya canceladas
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 11:00"
    Y existe el evento "Festival de Cine" en estado "publicado" con fecha "2026-12-19", hora de inicio "18:00" (America/Bogota), lugar "Auditorio Tulio Gómez Estrada" y la localidad "General" (aforo 200, precio 15000 COP)
    Y existe la reserva "RES-2026-0905" en estado "vigente" del comprador con documento "1053700300" por 2 boletas con expiración en "2026-12-10 11:10"
    Y existe la reserva "RES-2026-0906" en estado "pagada" del comprador con documento "1053800400" por 3 boletas con valor total 45000 COP, pago "aprobado" por "pasarela_a" con referencia "REF-A-0906" y 3 boletas en estado "emitida"
    Y existe la reserva "RES-2026-0907" en estado "vencida" del comprador con documento "1053900500" por 1 boleta
    Y existe la reserva "RES-2026-0908" en estado "cancelada" del comprador con documento "1054000600" por 2 boletas
    Cuando el organizador solicita cancelar el evento "Festival de Cine"
    Entonces el evento "Festival de Cine" cambia a estado "cancelado"
    Y la reserva "RES-2026-0905" cambia de "vigente" a "cancelada"
    Y la reserva "RES-2026-0906" cambia de "pagada" a "cancelada" y sus 3 boletas cambian a "anulada"
    Y el sistema solicita el reembolso íntegro de 45000 COP por "pasarela_a" para la referencia "REF-A-0906" y el pago cambia a "reembolsado"
    Y la reserva "RES-2026-0907" conserva el estado "vencida" sin cambios
    Y la reserva "RES-2026-0908" conserva el estado "cancelada" sin cambios ni reembolso duplicado
    Y los compradores de "RES-2026-0905" y "RES-2026-0906" reciben notificación de cancelación por el servicio de mensajería configurado
    Y los compradores de "RES-2026-0907" y "RES-2026-0908" no reciben notificación porque sus reservas ya no estaban activas

  Escenario: Dejar pagos pendientes sin resolver para que CU-06 los procese al recibir la confirmación asíncrona
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 10:00"
    Y existe el evento "Muestra de Teatro" en estado "publicado" con fecha "2026-12-17", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "Platea" (aforo 60, precio 25000 COP)
    Y existe la reserva "RES-2026-0909" en estado "vigente" del comprador con documento "1054100700" por 2 boletas con expiración en "2026-12-10 10:10"
    Y la reserva "RES-2026-0909" tiene un pago en estado "pendiente" por 50000 COP registrado con la pasarela "pasarela_b" y referencia externa "REF-B-0909"
    Cuando el organizador solicita cancelar el evento "Muestra de Teatro"
    Entonces el evento "Muestra de Teatro" cambia a estado "cancelado"
    Y la reserva "RES-2026-0909" cambia a estado "cancelada"
    Y el pago "REF-B-0909" conserva el estado "pendiente" sin ejecutar reembolso ni cambiar su estado
    Y no se emiten boletas
    Y cuando la pasarela "pasarela_b" responda asincrónicamente con "aprobado" para "REF-B-0909", el caso de uso CU-06 ejecutará automáticamente el reembolso íntegro por "pasarela_b" y notificará al comprador

  Escenario: Rechazar la cancelación de un evento en estado borrador
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 10:00"
    Y existe el evento "Seminario de Historia" en estado "borrador" con fecha "2026-12-25", hora de inicio "10:00" (America/Bogota), lugar "Aula Magna" y la localidad "General" (aforo 100, precio 5000 COP)
    Cuando el organizador solicita cancelar el evento "Seminario de Historia"
    Entonces el sistema rechaza la operación indicando que solo se pueden cancelar eventos en estado "publicado"
    Y el evento "Seminario de Historia" conserva el estado "borrador"

  Escenario: Rechazar la cancelación de un evento que ya está cancelado
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 10:00"
    Y existe el evento "Festival de Jazz" en estado "cancelado" con fecha "2026-12-18", hora de inicio "20:00" (America/Bogota), lugar "Plaza Principal" y la localidad "Única" (aforo 300, precio 20000 COP)
    Cuando el organizador solicita cancelar el evento "Festival de Jazz"
    Entonces el sistema rechaza la operación indicando que el evento ya se encuentra cancelado
    Y el evento "Festival de Jazz" conserva el estado "cancelado"

  Escenario: Rechazar la cancelación de un evento que no existe
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 10:00"
    Y no existe ningún evento con el identificador solicitado
    Cuando el organizador solicita cancelar el evento con dicho identificador
    Entonces el sistema rechaza la operación indicando que el evento no fue encontrado

  Escenario: Cancelar un evento publicado cuya hora de inicio ya pasó con reservas pagadas pendientes de reembolso
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-15 20:00"
    Y existe el evento "Gala de Fin de Año" en estado "publicado" con fecha "2026-12-15", hora de inicio "19:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "VIP" (aforo 40, precio 60000 COP)
    Y existe la reserva "RES-2026-0910" en estado "pagada" del comprador con documento "1054200800" por 2 boletas con valor total 120000 COP, pago "aprobado" por "pasarela_a" con referencia "REF-A-0910" y 2 boletas en estado "emitida"
    Cuando el organizador solicita cancelar el evento "Gala de Fin de Año"
    Entonces el evento "Gala de Fin de Año" cambia a estado "cancelado"
    Y la reserva "RES-2026-0910" cambia a "cancelada" y sus boletas cambian a "anulada"
    Y el sistema solicita el reembolso íntegro de 120000 COP por "pasarela_a" para la referencia "REF-A-0910"
    Y el comprador recibe notificación de cancelación y reembolso por el servicio de mensajería configurado

  Escenario: Reembolsar cada reserva por su pasarela original incluso cuando PASARELA_ACTIVA cambió en .env
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 10:00"
    Y existe el evento "Exposición de Pintura" en estado "publicado" con fecha "2026-12-20", hora de inicio "16:00" (America/Bogota), lugar "Galería Central" y la localidad "General" (aforo 60, precio 30000 COP)
    Y existe la reserva "RES-2026-0911" en estado "pagada" del comprador con documento "1054300900" por 2 boletas con valor total 60000 COP, pago "aprobado" registrado con la pasarela "pasarela_a" y referencia "REF-A-0911" y 2 boletas en estado "emitida"
    Y existe la reserva "RES-2026-0912" en estado "pagada" del comprador con documento "1054401000" por 1 boleta con valor total 30000 COP, pago "aprobado" registrado con la pasarela "pasarela_b" y referencia "REF-B-0912" y 1 boleta en estado "emitida"
    Y la variable de entorno PASARELA_ACTIVA tiene el valor "pasarela_b" (distinta a la usada en "RES-2026-0911")
    Cuando el organizador solicita cancelar el evento "Exposición de Pintura"
    Entonces el reembolso de "REF-A-0911" se ejecuta sobre la pasarela original "pasarela_a" (no sobre "pasarela_b" que es la activa)
    Y el reembolso de "REF-B-0912" se ejecuta sobre la pasarela original "pasarela_b"
    Y ambos compradores reciben notificación de reembolso por el servicio de mensajería configurado

  Escenario: EAC-01 Cambiar pasarela y mensajería por configuración sin modificar el núcleo durante la cancelación
    Dado que el sistema procesa cancelaciones y reembolsos usando la pasarela y mensajería configuradas exclusivamente por variables de entorno en .env
    Cuando se revisa el historial de Git tras implementar CU-09
    Entonces existen 0 archivos modificados dentro de src/backend/nucleo/ que importen directamente adaptadores de pasarela, mensajería, pg, node:crypto, node:fs o qrcode
    Y el cambio de PASARELA_ACTIVA o MENSAJERIA_ACTIVA en .env y reinicio del servidor basta para que los nuevos reembolsos y notificaciones utilicen los adaptadores recién configurados sin editar código

  Escenario: EAC-03 Cancelar evento y verificar ausencia de reservas vigentes con reloj controlable sin espera en tiempo real
    Dado que el sistema opera en modo demostración con el reloj controlable fijado en "2026-12-10 10:00" (America/Bogota, UTC-5)
    Y existe el evento "Ciclo de Poesía" en estado "publicado" con fecha "2026-12-18", hora de inicio "17:00" (America/Bogota), lugar "Sala Carlos Pinzón" y la localidad "General" (aforo 20, precio 12000 COP)
    Y existe la reserva "RES-2026-0913" en estado "vigente" del comprador con documento "1054501100" por 2 boletas con expiración en "2026-12-10 10:10"
    Y existe la reserva "RES-2026-0914" en estado "pagada" del comprador con documento "1054601200" por 1 boleta con valor total 12000 COP, pago "aprobado" por "pasarela_a" con referencia "REF-A-0914" y 1 boleta en estado "emitida"
    Cuando el organizador solicita cancelar el evento "Ciclo de Poesía"
    Entonces con 0 segundos de espera en tiempo real el evento cambia a estado "cancelado"
    Y la reserva "RES-2026-0913" cambia a "cancelada" evaluando su vigencia contra el reloj controlable
    Y la reserva "RES-2026-0914" cambia a "cancelada", su boleta cambia a "anulada" y se reembolsan 12000 COP por "pasarela_a"
    Y la consulta administrativa (CU-08) muestra 0 reservas vigentes y 0 boletas pagadas en el evento "Ciclo de Poesía"

  Escenario: No cancelar ni notificar una reserva vigente cuyo vencimiento ya se cumplió aunque todavía nadie la haya marcado como vencida
    Dado que la fecha y hora actual en Colombia (America/Bogota, UTC-5) es "2026-12-10 10:30"
    Y existe el evento "Noche de Boleros" en estado "publicado" con fecha "2026-12-20", hora de inicio "20:00" (America/Bogota), lugar "Teatro 8 de Junio" y la localidad "General" (aforo 40, precio 15000 COP)
    Y existe la reserva "RES-2026-0915" que conserva el estado "vigente" en la base de datos del comprador con documento "1054701300" por 2 boletas cuyo vencimiento "2026-12-10 10:10" ya se cumplió sin que ninguna operación previa la haya marcado todavía como "vencida"
    Cuando el organizador solicita cancelar el evento "Noche de Boleros"
    Entonces el evento "Noche de Boleros" cambia a estado "cancelado"
    Y la reserva "RES-2026-0915" pasa a estado "vencida" sin pasar por "cancelada", aplicando el mismo criterio de vencimiento perezoso contra el reloj que ya usan CU-04 ("vencerReservasExpiradasPorEvento") y CU-06 ("contarBoletasOcupadasEnLocalidad", "evaluarConfirmacionAprobada")
    Y el comprador de "RES-2026-0915" no recibe ninguna notificación de cancelación por tratarse de una reserva que ya no estaba activa
