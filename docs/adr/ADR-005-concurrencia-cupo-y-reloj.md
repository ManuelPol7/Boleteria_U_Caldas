# ADR-005: Controlar la concurrencia de cupo con bloqueo pesimista por fila y abstraer el tiempo en un puerto de reloj

## Estado

Aceptado (2026-11-28)

## Contexto

El sistema enfrenta dos preocupaciones estrechamente ligadas (`PA-04` y `PA-06`): primero, garantizar cero sobreventa cuando múltiples compradores intentan reservar simultáneamente las últimas boletas de una localidad (`OB-02`, `EAC-02`, `R-01`) o cuando llega una confirmación tardía de pago (`CU-06`), impidiendo además pagos duplicados mientras una transacción está `pendiente` (`OB-05`, `EAC-06`, `R-04`). Segundo, cumplir `RT-05` y `EAC-03`: el tiempo debe ser un puerto con un reloj del sistema y un reloj controlable que permita demostrar sin esperar en tiempo real tanto el vencimiento de reservas a los 10 minutos como el cierre de venta a la hora de inicio del evento (`RN-02`).

## Alternativas consideradas

- **A) Bloqueo pesimista por fila (`SELECT ... FOR UPDATE`) en PostgreSQL combinado con puerto `Reloj` y evaluación de vencimiento por marca de tiempo (`expiraEn`).** Al reservar (`CU-04`) o confirmar un pago tardío (`CU-06`), la transacción bloquea únicamente la fila de la localidad afectada, obtiene la hora actual desde el puerto `Reloj`, descarta o marca como vencidas las reservas cuyo `expiraEn <= reloj.ahora()` y verifica `aforo - pagadas - vigentes_activas >= solicitadas` antes de confirmar. Para pagos, bloquea la fila de la reserva e impide iniciar otro cobro si ya tiene un pago en estado `pendiente`. Al adelantar el `RelojControlable`, el cupo liberado se refleja de inmediato en la siguiente consulta o reserva sin esperar tareas programadas.
- **B) Bloqueo optimista con columna de versión y tarea programada (`cron`) cada minuto para vencer reservas.** Evita bloqueos en lectura, pero ante alta contención rechaza peticiones legítimas aunque aún quede cupo, y un `cron` atado al temporizador del sistema operativo no reacciona instantáneamente cuando se adelanta el `RelojControlable`, entorpeciendo `EAC-03`.
- **C) Semáforos o colas de cupo en memoria de Node.js.** Rápido para un proceso único, pero puede perder consistencia frente a fallos a mitad de transacción y traslada responsabilidad de integridad fuera del motor relacional (`RT-04`).

## Decisión

Se elige la opción **A)**. Se define en el núcleo el puerto de salida `PuertoReloj` (`ahora(): Date`), implementado por dos adaptadores: `AdaptadorRelojSistema` (usa la hora real) y `AdaptadorRelojControlable` (permite fijar o adelantar minutos en modo demostración `S-03`). Queda prohibido invocar `new Date()` o `Date.now()` dentro de `nucleo/`. El control de cupo y pagos se ejecuta dentro de una unidad transaccional en PostgreSQL que aplica `SELECT ... FOR UPDATE` sobre la localidad en `CU-04` y `CU-06`, y sobre la reserva en `CU-05` y `CU-06`, evaluando la vigencia de los 10 minutos y el cierre de venta siempre contra `PuertoReloj.ahora()`.

## Consecuencias

### Positivas

- Cumple `EAC-02` y `OB-02`: serializa únicamente las operaciones concurrentes sobre una misma localidad sin bloquear eventos ni localidades distintas.
- Cumple `RT-05` y `EAC-03`: adelantar el reloj controlable +11 minutos libera el cupo y cierra ventas de manera determinista e instantánea sin esperar procesos en segundo plano.
- Cumple `EAC-06` y `RN-05`: la verificación atómica sobre la reserva bloquea cualquier intento de doble cobro mientras exista un pago `pendiente`.

### Negativas y costos aceptados

- Las transacciones con `FOR UPDATE` deben mantenerse estrictamente cortas: las llamadas a adaptadores externos (como cobrar en pasarela o enviar mensajería) no deben quedar abiertas reteniendo el bloqueo de la localidad. Por ello, `CU-04` aparta el cupo en una transacción rápida y `CU-05` bloquea la reserva solo para registrar el estado `pendiente` antes de invocar la pasarela.

### Riesgos asumidos

- Interbloqueos (*deadlocks*) si una operación bloquea varias tablas en distinto orden (por ejemplo, en `CU-09` al cancelar un evento). Mitigación: establecer un orden canónico fijo de bloqueo (`evento → localidades → reservas`) en todos los métodos transaccionales del adaptador PostgreSQL.

### Vistas que modifica

[Lógica](../vistas/01-logica.md) (estados y vigencia de reserva y pago), [Procesos](../vistas/02-procesos.md) (transacciones con bloqueo por fila entre API Backend y PostgreSQL y evaluación de tiempo sin procesos `cron`), [Desarrollo](../vistas/03-desarrollo.md) (`PuertoReloj`, `AdaptadorRelojSistema`, `AdaptadorRelojControlable` y manejo transaccional en persistencia) y los diagramas de secuencia de `CU-02` a `CU-07` y `CU-09`.
