# Vista de desarrollo: diagrama de componentes

> Nivel 3 de C4 (diagrama de componentes): se abre la **API Backend** y se hace zoom sobre sus bloques internos, puertos y adaptadores siguiendo la Arquitectura Hexagonal (`ADR-001`, `PA-01`). Diagrama: [03-desarrollo.puml](../diagramas/03-desarrollo.puml). Para programadores y revisores de pull requests.

## 1. Presentación principal

Diagrama de componentes internos de la **API Backend** (`Node.js + TypeScript + Fastify`, `ADR-002`). Organiza el código en tres grandes zonas: **Adaptadores de entrada** (primarios, que reciben peticiones HTTP y webhooks), **Núcleo** (casos de uso, puertos de entrada/salida segregados y entidades de dominio puras con cero dependencias externas) y **Adaptadores de salida** (secundarios intercambiables para PostgreSQL, pasarelas A/B, mensajería consola/archivo, SIA, reloj sistema/controlable y generador de código/QR), articulados únicamente desde el módulo externo `configuracion/` (`ADR-006`, `PA-05`).

Diagrama: [diagramas/03-desarrollo.puml](../diagramas/03-desarrollo.puml)

### Estructura de carpetas en `src/`

```text
src/
├── backend/
│   ├── nucleo/
│   │   ├── dominio/              # Entidades y reglas puras (Evento, Localidad, Comprador, Reserva, Pago, Boleta)
│   │   ├── puertos/
│   │   │   ├── entrada/          # Interfaces de casos de uso y DTO de entrada/salida
│   │   │   └── salida/           # Interfaces segregadas (repositorios, transacción, pasarela, mensajería, SIA, reloj, QR)
│   │   └── casos-uso/            # Implementación de los 5 módulos de casos de uso
│   ├── adaptadores/
│   │   ├── entrada/
│   │   │   └── http/             # Rutas Fastify (organizador, comprador, webhook, reloj demo)
│   │   └── salida/
│   │       ├── persistencia-postgres/  # pg, mappers explícitos, transacciones FOR UPDATE, migraciones y seed
│   │       ├── pasarelas/        # EnrutadorPasarelas, AdaptadorPasarelaA y AdaptadorPasarelaB
│   │       ├── mensajeria/       # AdaptadorMensajeriaConsola y AdaptadorMensajeriaArchivo
│   │       ├── sia/              # AdaptadorSIASimulado y datos semilla de estudiantes/egresados
│   │       ├── reloj/            # AdaptadorRelojSistema, AdaptadorRelojControlable e interfaz ControlRelojDemo
│   │       └── qr/               # AdaptadorGeneradorBoletaQR (node:crypto + qrcode)
│   └── configuracion/
│       └── contenedor.ts         # Composition Root: lee .env, valida valores e inyecta adaptadores
└── frontend/                     # SPA React + Vite + TypeScript (rutas /, /organizador y barra demo)
```

### Vista de usos (quién necesita a quién)

```text
ControladorHTTPOrganizador ──usa──> PuertoGestionEventos ──implementa──> GestionEventosUseCase (CU-01, CU-02, CU-08, CU-09)
ControladorHTTPComprador   ──usa──> PuertoConsultaBoleteria / PuertoReservarBoletas / PuertoPagarReserva
                                      ──implementan──> ConsultarBoleteriaUseCase (CU-03, CU-07), ReservarBoletasUseCase (CU-04), PagarReservaUseCase (CU-05)
ControladorWebhookPasarela ──usa──> PuertoConfirmarPagoTardio ──implementa──> ConfirmarPagoTardioUseCase (CU-06)
ControladorRelojDemo       ──usa──> ControlRelojDemo (interfaz fuera de nucleo/, implementada por AdaptadorRelojControlable si MODO_RELOJ=controlable, S-03)

Todos los Casos de Uso ──usan──> nucleo/dominio (Evento, Localidad, Comprador, Reserva, Pago, Boleta)
Todos los Casos de Uso ──dependen solo de──> nucleo/puertos/salida (interfaces segregadas por ISP)
Todos los Adaptadores de Salida ──implementan──> nucleo/puertos/salida
ContenedorComposicion (configuracion/contenedor.ts) ──cablea──> Adaptadores de salida, Casos de Uso y Controladores HTTP

Prohibido: cualquier importación desde nucleo/ hacia adaptadores/, configuracion/, fastify, pg, qrcode o node:fs (RT-02).
Prohibido: ciclos entre casos de uso o entre adaptadores de salida.
```

*Nota sobre `ControladorRelojDemo`:* adelantar la hora simulada es una capacidad exclusiva del entorno de demostración (`S-03`), no una regla del negocio. Por eso `ControlRelojDemo` vive fuera de `nucleo/` (en `adaptadores/salida/reloj/`) y `ControladorRelojDemo` se registra únicamente cuando `MODO_RELOJ=controlable`, manteniendo a `PuertoReloj.ahora()` limpio y de solo lectura para los casos de uso.

### Vista de capas hexagonales (regla de dependencia hacia adentro)

| Zona / Carpeta | Contenido | Puede importar |
|---|---|---|
| `nucleo/dominio/` | Entidades, objetos de valor, estados y reglas de negocio | Solo TypeScript estándar (cero dependencias externas) |
| `nucleo/puertos/` | Puertos de entrada/salida y DTO del dominio | `nucleo/dominio/` |
| `nucleo/casos-uso/` | Orquestación de `CU-01` a `CU-09` | `nucleo/dominio/` y `nucleo/puertos/` |
| `adaptadores/entrada/http/` | Controladores Fastify, validación JSON Schema y mapeo de errores HTTP | `nucleo/puertos/entrada/`, `fastify` *(y `ControlRelojDemo` solo en `ControladorRelojDemo`)* |
| `adaptadores/salida/` | Adaptadores PostgreSQL, pasarelas A/B, mensajería, SIA, reloj y QR | `nucleo/puertos/salida/`, `nucleo/dominio/` y sus librerías técnicas (`pg`, `qrcode`, `node:crypto`, `node:fs`) |
| `configuracion/contenedor.ts` | Raíz de composición que lee `.env` y cablea toda la aplicación | Todas las capas (es el único punto autorizado del backend) |

## 2. Catálogo de elementos

| Componente | Tipo | Ruta en `src/backend/` | Responsabilidad | Depende de |
|---|---|---|---|---|
| `ControladorHTTPOrganizador` | Adaptador de entrada | `adaptadores/entrada/http/controlador-organizador.ts` | Recibe HTTP para crear borrador (`CU-01`), publicar (`CU-02`), consultar eventos/cupos (`CU-08`) y cancelar (`CU-09`) | `PuertoGestionEventos` |
| `ControladorHTTPComprador` | Adaptador de entrada | `adaptadores/entrada/http/controlador-comprador.ts` | Recibe HTTP para cartelera (`CU-03`), reservar (`CU-04`), pagar (`CU-05`) y consultar reserva/boletas (`CU-07`) | `PuertoConsultaBoleteria`, `PuertoReservarBoletas`, `PuertoPagarReserva` |
| `ControladorWebhookPasarela` | Adaptador de entrada | `adaptadores/entrada/http/controlador-webhook.ts` | Traduce confirmaciones de pago tardío (`CU-06`) al comando del núcleo | `PuertoConfirmarPagoTardio` |
| `ControladorRelojDemo` | Adaptador de entrada (demo) | `adaptadores/entrada/http/controlador-reloj-demo.ts` | Expone endpoint para fijar o adelantar minutos en demostración (`RT-05`, `S-03`) | `ControlRelojDemo` |
| `Puertos de entrada` | Puertos primarios | `nucleo/puertos/entrada/` | Contratos y DTO de entrada/salida de los 5 módulos de casos de uso | `nucleo/dominio/` |
| `GestionEventosUseCase` | Caso de uso | `nucleo/casos-uso/gestion-eventos.ts` | Ejecuta `CU-01`, `CU-02`, `CU-08` y `CU-09` (incluyendo anulación y reembolsos masivos en orden canónico) | `nucleo/dominio/`, `RepositorioEventos`, `RepositorioReservas`, `RepositorioPagosYBoletas`, `GestorTransacciones`, `PuertoPasarelaPago`, `PuertoMensajeria`, `PuertoReloj` |
| `ConsultarBoleteriaUseCase` | Caso de uso | `nucleo/casos-uso/consultar-boleteria.ts` | Ejecuta `CU-03` (cartelera descontando reservas vencidas) y `CU-07` (consulta protegida con QR bajo `S-08`) | `nucleo/dominio/`, `RepositorioEventos`, `RepositorioReservas`, `RepositorioPagosYBoletas`, `PuertoReloj`, `PuertoGeneradorQR` |
| `ReservarBoletasUseCase` | Caso de uso | `nucleo/casos-uso/reservar-boletas.ts` | Ejecuta `CU-04`: verifica cierre de venta, cupo atómico, límite de 4 boletas y descuento SIA en 1 boleta por evento | `nucleo/dominio/`, `RepositorioEventos`, `RepositorioReservas`, `GestorTransacciones`, `PuertoSIA`, `PuertoReloj` |
| `PagarReservaUseCase` | Caso de uso | `nucleo/casos-uso/pagar-reserva.ts` | Ejecuta `CU-05`: bloquea pago `pendiente` duplicado, cobra vía pasarela activa, emite boletas QR y notifica | `nucleo/dominio/`, `RepositorioReservas`, `RepositorioPagosYBoletas`, `GestorTransacciones`, `PuertoPasarelaPago`, `PuertoGeneradorCodigo`, `PuertoGeneradorQR`, `PuertoMensajeria`, `PuertoReloj` |
| `ConfirmarPagoTardioUseCase` | Caso de uso | `nucleo/casos-uso/confirmar-pago-tardio.ts` | Ejecuta `CU-06`: confirma pago si el evento sigue publicado con cupo y antes del inicio, o reembolsa automáticamente por el mismo `pasarelaId` (respetando estado `cancelada` si el evento se canceló) | `nucleo/dominio/`, `RepositorioEventos`, `RepositorioReservas`, `RepositorioPagosYBoletas`, `GestorTransacciones`, `PuertoPasarelaPago`, `PuertoGeneradorCodigo`, `PuertoGeneradorQR`, `PuertoMensajeria`, `PuertoReloj` |
| `Entidades de Dominio` | Dominio | `nucleo/dominio/` | Entidades `Evento`, `Localidad`, `Comprador`, `Reserva`, `Pago`, `Boleta` y sus invariantes | Nada externo |
| `RepositorioEventos` / `RepositorioReservas` / `RepositorioPagosYBoletas` | Puertos secundarios (ISP) | `nucleo/puertos/salida/` | Contratos de persistencia segregados para no acoplar cada caso de uso a operaciones ajenas | `nucleo/dominio/` |
| `GestorTransacciones` | Puerto secundario | `nucleo/puertos/salida/gestor-transacciones.ts` | Ejecuta bloques atómicos en el repositorio con bloqueo por fila sin exponer tipos de `pg` al núcleo | `nucleo/dominio/` |
| `PuertoPasarelaPago` | Puerto secundario | `nucleo/puertos/salida/puerto-pasarela-pago.ts` | Contrato de cobro (`aprobado \| rechazado \| pendiente`) y reembolso enrutado por `pasarelaId` (`S-09`) | `nucleo/dominio/` |
| `PuertoMensajeria` | Puerto secundario | `nucleo/puertos/salida/puerto-mensajeria.ts` | Envío de boletas con QR y notificaciones de reembolso o cancelación | `nucleo/dominio/` |
| `PuertoSIA` | Puerto secundario | `nucleo/puertos/salida/puerto-sia.ts` | Consulta del vínculo académico por documento devolviendo `TipoPublico` del dominio | `nucleo/dominio/` |
| `PuertoReloj` | Puerto secundario | `nucleo/puertos/salida/puerto-reloj.ts` | Provee `ahora(): Date` (`RT-05`) | Nada externo |
| `PuertoGeneradorCodigo` / `PuertoGeneradorQR` | Puertos secundarios | `nucleo/puertos/salida/puerto-generador-qr.ts` | Generación de códigos aleatorios no consecutivos e imágenes QR deterministas (`RT-09`) | Nada externo |
| `AdaptadorPostgres` | Adaptador de salida | `adaptadores/salida/persistencia-postgres/` | Implementa los 3 repositorios y `GestorTransacciones` con `pg`, SQL parametrizado y `SELECT ... FOR UPDATE` (`ADR-004`, `ADR-005`) | Puertos de repositorio y transacción, `pg` |
| `EnrutadorPasarelas` | Adaptador de salida (compuesto) | `adaptadores/salida/pasarelas/enrutador-pasarelas.ts` | Implementa `PuertoPasarelaPago`: delega cobros nuevos al adaptador de `PASARELA_ACTIVA` y enruta reembolsos según `pago.pasarelaId` (`S-09`, `ADR-006`) | `PuertoPasarelaPago`, `AdaptadorPasarelaA`, `AdaptadorPasarelaB` |
| `AdaptadorPasarelaA` / `AdaptadorPasarelaB` | Adaptadores de salida | `adaptadores/salida/pasarelas/` | Dos pasarelas simuladas concretas registradas en `EnrutadorPasarelas` para cobros y reembolsos históricos (`ADR-006`) | Contratos de proveedor en `pasarelas/` |
| `AdaptadorMensajeriaConsola` / `AdaptadorMensajeriaArchivo` | Adaptadores de salida | `adaptadores/salida/mensajeria/` | Dos canales simulados intercambiables por `MENSAJERIA_ACTIVA` (`stdout` o archivo `.log`) | `PuertoMensajeria`, `node:fs` |
| `AdaptadorSIASimulado` | Adaptador de salida | `adaptadores/salida/sia/` | Consulta estudiantes, egresados y dobles vínculos definidos en datos semilla (`RT-08`, `EAC-05`) | `PuertoSIA` |
| `AdaptadorRelojSistema` / `AdaptadorRelojControlable` | Adaptadores de salida | `adaptadores/salida/reloj/` | Implementan `PuertoReloj` según `MODO_RELOJ` (`sistema` o `controlable`) (`RT-05`) | `PuertoReloj` |
| `AdaptadorGeneradorBoletaQR` | Adaptador de salida | `adaptadores/salida/qr/` | Genera códigos con `node:crypto` (128+ bits) e imágenes QR Data URL con `qrcode` (`ADR-002`, `ADR-004`) | `PuertoGeneradorCodigo`, `PuertoGeneradorQR`, `node:crypto`, `qrcode` |
| `ContenedorComposicion` | Composición | `configuracion/contenedor.ts` | Lee `.env`, valida nombres de adaptadores y ensambla el grafo completo al iniciar (`ADR-006`) | Todas las capas |

## 3. Justificación

- `ADR-001`, `PA-01` y `RT-02`: la Arquitectura Hexagonal separa limpiamente adaptadores conductores (`entrada/http`), el `nucleo/` sin dependencias externas y adaptadores conducidos (`salida/`).
- `RT-03`, `EAC-01`, `PA-05` y `ADR-006`: al incluir implementaciones duales explícitas (`AdaptadorPasarelaA` / `AdaptadorPasarelaB`, `AdaptadorMensajeriaConsola` / `AdaptadorMensajeriaArchivo`, `AdaptadorRelojSistema` / `AdaptadorRelojControlable`), el cambio por `.env` ocurre únicamente en `ContenedorComposicion`.
- `RT-08` (SOLID — ISP y DIP): dividir la persistencia en `RepositorioEventos`, `RepositorioReservas` y `RepositorioPagosYBoletas` evita interfaces gigantes que obliguen a casos de uso como `ReservarBoletasUseCase` a depender de métodos de `Boleta` o `Pago`.
- `ADR-005` y `PA-06`: `GestorTransacciones` encapsula `BEGIN / SELECT ... FOR UPDATE / COMMIT` en PostgreSQL sin filtrar `PoolClient` de `pg` al dominio ni a los casos de uso.
- `RN-01` y `RN-03`: cinco módulos de casos de uso con fronteras claras permiten dividir trabajo en paralelo entre los cinco integrantes del equipo y revisar cada `plan.md` y cada PR verificando el grafo de imports.

## 4. Comportamiento

- [cu01-registrar-evento.puml](../diagramas/secuencias/cu01-registrar-evento.puml) y [cu02-publicar-evento.puml](../diagramas/secuencias/cu02-publicar-evento.puml): `ControladorHTTPOrganizador` → `GestionEventosUseCase` → `PuertoReloj` y `AdaptadorPostgres` (`RepositorioEventos` + `GestorTransacciones`).
- [cu03-consultar-cartelera.puml](../diagramas/secuencias/cu03-consultar-cartelera.puml): `ControladorHTTPComprador` → `ConsultarBoleteriaUseCase` → `PuertoReloj` y `AdaptadorPostgres`.
- [cu04-reservar-boletas.puml](../diagramas/secuencias/cu04-reservar-boletas.puml): `ControladorHTTPComprador` → `ReservarBoletasUseCase` → `PuertoSIA`, `PuertoReloj` y `AdaptadorPostgres` (`GestorTransacciones` + `RepositorioReservas`).
- [cu05-pagar-reserva.puml](../diagramas/secuencias/cu05-pagar-reserva.puml): `ControladorHTTPComprador` → `PagarReservaUseCase` → `AdaptadorPostgres`, `EnrutadorPasarelas` (`PuertoPasarelaPago`), `AdaptadorGeneradorBoletaQR` y `PuertoMensajeria`.
- [cu06-confirmar-pago-tardio.puml](../diagramas/secuencias/cu06-confirmar-pago-tardio.puml): `ControladorWebhookPasarela` → `ConfirmarPagoTardioUseCase` → `AdaptadorPostgres`, `PuertoReloj`, `EnrutadorPasarelas` y `PuertoMensajeria`.
- [cu07-consultar-reserva-y-boletas.puml](../diagramas/secuencias/cu07-consultar-reserva-y-boletas.puml): `ControladorHTTPComprador` → `ConsultarBoleteriaUseCase` → `AdaptadorPostgres`, `PuertoReloj` y `PuertoGeneradorQR`.
- [cu09-cancelar-evento.puml](../diagramas/secuencias/cu09-cancelar-evento.puml): `ControladorHTTPOrganizador` → `GestionEventosUseCase` → `AdaptadorPostgres` (orden canónico), `EnrutadorPasarelas` y `PuertoMensajeria`.

## 5. Vistas relacionadas

- [Procesos](02-procesos.md): vista de contenedores donde se ubica la **API Backend** como unidad ejecutable.
- [Lógica](01-logica.md): entidades y reglas de negocio que viven dentro de `nucleo/dominio/`.
- [Física](04-fisica.md): nodos locales donde se ejecuta el proceso Node.js y se leen `.env` y los logs.
