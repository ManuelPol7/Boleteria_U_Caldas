# Tareas: 007 Consultar reserva y boletas (CU-07)

> Prerrequisito: tareas de `specs/005-pagar-reserva/tasks.md` completadas (`pago.ts`, `boleta.ts`, `repositorio-pagos-y-boletas.ts`, `puerto-generador-qr.ts`, tablas `pagos`/`boletas`, `AdaptadorGeneradorBoletaQR`, `PagarReserva.tsx`), según `plan.md`.

Nombres de escenarios abreviados de `spec.md`:
- **E01** Reserva pagada por documento + código con boletas y QR (correo enmascarado, sin celular)
- **E02** Todas las reservas por documento + correo, sin distinguir mayúsculas ni espacios
- **E03** Documento + código + correo simultáneos exigen coincidencia de los tres
- **E04** Reserva vigente con pago rechazado habilita reintento
- **E05** Reserva con pago pendiente bloquea nuevo pago
- **E06** Reserva expirada sin pago se muestra vencida
- **E07** Reserva vencida con pago reembolsado
- **E08** Pago deshabilitado por inicio del evento (venta cerrada)
- **E09** Reserva cancelada con QR oculto en boletas anuladas
- **E10** Documento ajeno: respuesta genérica sin exponer datos
- **E11** Código o correo inexistentes: sin resultados
- **E12** Validación de entrada (documento vacío, sin código ni correo válido)
- **E13** EAC-04 Códigos únicos y QR determinista
- **E14** EAC-03 Vencimiento y cierre de venta con reloj controlable
- **E15** EAC-06 Pago bloqueado con pago pendiente, 0 cobros duplicados

- [x] T-01 Estado efectivo y regla de habilitación de pago en la entidad Reserva
      Archivos: src/backend/nucleo/dominio/reserva.ts
      Escenarios: E04, E05, E06, E07, E08, E09, E14, E15
      Depende de: ninguna

- [x] T-02 Normalización de criterios de consulta y correo enmascarado en Comprador
      Archivos: src/backend/nucleo/dominio/comprador.ts
      Escenarios: E01, E02, E03, E10, E12
      Depende de: ninguna

- [ ] T-03 Operación consultarReservasComprador y DTO explícitos en PuertoConsultaBoleteria
      Archivos: src/backend/nucleo/puertos/entrada/puerto-consulta-boleteria.ts
      Escenarios: E01, E02, E03, E04, E05, E09, E13
      Depende de: T-01, T-02

- [ ] T-04 Búsquedas por documento + código y por documento + correo en RepositorioReservas
      Archivos: src/backend/nucleo/puertos/salida/repositorio-reservas.ts
      Escenarios: E01, E02, E03, E10, E11
      Depende de: ninguna

- [ ] T-05 Listado de pagos y boletas por reservas en RepositorioPagosYBoletas
      Archivos: src/backend/nucleo/puertos/salida/repositorio-pagos-y-boletas.ts
      Escenarios: E01, E04, E05, E07, E09, E13
      Depende de: ninguna

- [ ] T-06 Caso de uso consultarReservasComprador en ConsultarBoleteriaUseCase
      Archivos: src/backend/nucleo/casos-uso/consultar-boleteria.ts
      Escenarios: E01, E02, E03, E04, E05, E06, E07, E08, E09, E10, E11, E12, E13, E14, E15
      Depende de: T-01, T-02, T-03, T-04, T-05

- [ ] T-07 Consultas SQL parametrizadas de búsqueda de reservas por titular en PostgreSQL
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/esquema.sql
      Escenarios: E01, E02, E03, E10, E11
      Depende de: T-04

- [ ] T-08 Lectura de pagos y boletas por reservas en PostgreSQL con mapeador
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/repositorio-pagos-y-boletas-postgres.ts, src/backend/adaptadores/salida/persistencia-postgres/mapeador-pago-boleta.ts
      Escenarios: E01, E04, E05, E07, E09, E13
      Depende de: T-05

- [ ] T-09 Endpoint POST /api/reservas/consulta en ControladorHTTPComprador con mapeo 200/400/404
      Archivos: src/backend/adaptadores/entrada/http/controlador-comprador.ts, src/backend/adaptadores/entrada/http/traductor-errores-http.ts
      Escenarios: E01, E02, E03, E10, E11, E12
      Depende de: T-03

- [ ] T-10 Ensamblaje de dependencias de consulta (repositorios, reloj, generador QR) en ContenedorComposicion
      Archivos: src/backend/configuracion/contenedor.ts
      Escenarios: E01, E13, E14
      Depende de: T-06, T-07, T-08, T-09

- [ ] T-11 Cliente consultarReservas en el servicio API del frontend
      Archivos: src/frontend/src/servicios/api.ts
      Escenarios: E01, E02, E03, E11, E12
      Depende de: T-09

- [ ] T-12 Pantalla PaginaConsultaReserva con boletas, QR, avisos y enlace a reintento de pago
      Archivos: src/frontend/src/paginas/PaginaConsultaReserva.tsx, src/frontend/src/estilos.css
      Escenarios: E01, E02, E04, E05, E06, E07, E08, E09, E10, E11, E12, E13, E15
      Depende de: T-11

- [ ] T-13 Navegación a la consulta y refresco tras cambiar el reloj demo en App
      Archivos: src/frontend/src/App.tsx
      Escenarios: E14
      Depende de: T-12

- [ ] T-14 Validación funcional y arquitectónica extremo a extremo de la spec 007
      Archivos: specs/007-consultar-reserva-boletas/validacion.md
      Escenarios: E01, E02, E03, E04, E05, E06, E07, E08, E09, E10, E11, E12, E13, E14, E15
      Depende de: T-10, T-13
