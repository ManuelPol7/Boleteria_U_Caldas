# Tareas: 001 Registrar evento en borrador

- [x] T-01 Configuración inicial del backend Node.js y TypeScript estricto
      Archivos: package.json, tsconfig.json, .env.example, .gitignore
      Escenarios: Soporte transversal de compilación estricta y variables de entorno (.env) para todos los escenarios de spec.md
      Depende de: ninguna

- [x] T-02 Error de dominio y entidad Localidad con invariantes de aforo y precio en COP
      Archivos: src/backend/nucleo/dominio/errores.ts, src/backend/nucleo/dominio/localidad.ts
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "Registrar un evento en borrador con una única localidad válida", "Rechazar el registro cuando una localidad tiene datos incompletos o aforo no positivo", "Rechazar el registro cuando una localidad tiene un precio en COP igual a cero o negativo"
      Depende de: T-01

- [x] T-03 Entidad Evento y reglas de creación en estado borrador
      Archivos: src/backend/nucleo/dominio/evento.ts
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "Registrar un evento en borrador con una única localidad válida", "Permitir registrar un nuevo evento aunque coincida en nombre, fecha, hora y lugar con otro previo", "Rechazar el registro cuando faltan datos obligatorios del evento", "Rechazar el registro cuando el evento no incluye al menos una localidad", "Rechazar el registro cuando se repiten nombres de localidad en el mismo evento sin distinguir mayúsculas ni espacios extremos", "Rechazar el registro cuando la fecha y hora de inicio no son estrictamente posteriores a la fecha y hora actual", "EAC-03 Validar vigencia temporal al registrar borrador adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-02

- [x] T-04 Puertos secundarios PuertoReloj, GestorTransacciones y RepositorioEventos
      Archivos: src/backend/nucleo/puertos/salida/puerto-reloj.ts, src/backend/nucleo/puertos/salida/gestor-transacciones.ts, src/backend/nucleo/puertos/salida/repositorio-eventos.ts
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "Rechazar el registro cuando la fecha y hora de inicio no son estrictamente posteriores a la fecha y hora actual", "EAC-03 Validar vigencia temporal al registrar borrador adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-03

- [x] T-05 Puerto primario PuertoGestionEventos y DTO de entrada/salida
      Archivos: src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "Registrar un evento en borrador con una única localidad válida"
      Depende de: T-03

- [x] T-06 Caso de uso GestionEventosUseCase para registrar evento en borrador
      Archivos: src/backend/nucleo/casos-uso/gestion-eventos.ts
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "Registrar un evento en borrador con una única localidad válida", "Permitir registrar un nuevo evento aunque coincida en nombre, fecha, hora y lugar con otro previo", "Rechazar el registro cuando faltan datos obligatorios del evento", "Rechazar el registro cuando el evento no incluye al menos una localidad", "Rechazar el registro cuando una localidad tiene datos incompletos o aforo no positivo", "Rechazar el registro cuando una localidad tiene un precio en COP igual a cero o negativo", "Rechazar el registro cuando se repiten nombres de localidad en el mismo evento sin distinguir mayúsculas ni espacios extremos", "Rechazar el registro cuando la fecha y hora de inicio no son estrictamente posteriores a la fecha y hora actual", "EAC-03 Validar vigencia temporal al registrar borrador adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-04, T-05

- [ ] T-07 Adaptadores de reloj del sistema y reloj controlable de demostración
      Archivos: src/backend/adaptadores/salida/reloj/control-reloj-demo.ts, src/backend/adaptadores/salida/reloj/adaptador-reloj-sistema.ts, src/backend/adaptadores/salida/reloj/adaptador-reloj-controlable.ts
      Escenarios: "Rechazar el registro cuando la fecha y hora de inicio no son estrictamente posteriores a la fecha y hora actual", "EAC-03 Validar vigencia temporal al registrar borrador adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-04

- [ ] T-08 Esquema SQL de eventos/localidades, script db:setup y GestorTransaccionesPostgres
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/esquema.sql, src/backend/adaptadores/salida/persistencia-postgres/setup-db.ts, src/backend/adaptadores/salida/persistencia-postgres/gestor-transacciones-postgres.ts
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "Permitir registrar un nuevo evento aunque coincida en nombre, fecha, hora y lugar con otro previo", "Rechazar el registro cuando una localidad tiene datos incompletos o aforo no positivo", "Rechazar el registro cuando una localidad tiene un precio en COP igual a cero o negativo"
      Depende de: T-04

- [ ] T-09 Mapeador explícito y RepositorioEventosPostgres con SQL parametrizado
      Archivos: src/backend/adaptadores/salida/persistencia-postgres/mapeador-evento.ts, src/backend/adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres.ts
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "Registrar un evento en borrador con una única localidad válida", "Permitir registrar un nuevo evento aunque coincida en nombre, fecha, hora y lugar con otro previo"
      Depende de: T-08

- [ ] T-10 Controladores HTTP Fastify de organizador y reloj de demostración
      Archivos: src/backend/adaptadores/entrada/http/controlador-organizador.ts, src/backend/adaptadores/entrada/http/controlador-reloj-demo.ts
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "Rechazar el registro cuando faltan datos obligatorios del evento", "Rechazar el registro cuando el evento no incluye al menos una localidad", "Rechazar el registro cuando una localidad tiene datos incompletos o aforo no positivo", "Rechazar el registro cuando una localidad tiene un precio en COP igual a cero o negativo", "Rechazar el registro cuando se repiten nombres de localidad en el mismo evento sin distinguir mayúsculas ni espacios extremos", "Rechazar el registro cuando la fecha y hora de inicio no son estrictamente posteriores a la fecha y hora actual", "EAC-03 Validar vigencia temporal al registrar borrador adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-05, T-07

- [ ] T-11 Raíz de composición ContenedorComposicion y servidor Fastify
      Archivos: src/backend/configuracion/contenedor.ts, src/backend/servidor.ts
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "EAC-03 Validar vigencia temporal al registrar borrador adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-06, T-07, T-09, T-10

- [ ] T-12 Base SPA React + Vite, cliente API, barra de reloj demo y ruta de cartelera sin borradores
      Archivos: src/frontend/package.json, src/frontend/tsconfig.json, src/frontend/vite.config.ts, src/frontend/index.html, src/frontend/src/main.tsx, src/frontend/src/App.tsx, src/frontend/src/servicios/api.ts, src/frontend/src/componentes/BarraRelojDemo.tsx, src/frontend/src/paginas/PaginaCartelera.tsx
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "EAC-03 Validar vigencia temporal al registrar borrador adelantando el reloj controlable sin espera en tiempo real"
      Depende de: T-11

- [ ] T-13 Pantalla /organizador con formulario de registro de evento y localidades en un paso
      Archivos: src/frontend/src/paginas/PaginaOrganizador.tsx, src/frontend/src/App.tsx
      Escenarios: "Registrar en un solo paso un evento en borrador con varias localidades válidas", "Registrar un evento en borrador con una única localidad válida", "Permitir registrar un nuevo evento aunque coincida en nombre, fecha, hora y lugar con otro previo", "Rechazar el registro cuando faltan datos obligatorios del evento", "Rechazar el registro cuando el evento no incluye al menos una localidad", "Rechazar el registro cuando una localidad tiene datos incompletos o aforo no positivo", "Rechazar el registro cuando una localidad tiene un precio en COP igual a cero o negativo", "Rechazar el registro cuando se repiten nombres de localidad en el mismo evento sin distinguir mayúsculas ni espacios extremos", "Rechazar el registro cuando la fecha y hora de inicio no son estrictamente posteriores a la fecha y hora actual"
      Depende de: T-12

- [ ] T-14 Validación funcional y arquitectónica extremo a extremo de la spec 001
      Archivos: specs/001-registrar-evento/validacion.md
      Escenarios: Todos los 10 escenarios de specs/001-registrar-evento/spec.md y verificación de reglas arquitectónicas (RT-02, RT-05, ADR-001..ADR-006)
      Depende de: T-13
