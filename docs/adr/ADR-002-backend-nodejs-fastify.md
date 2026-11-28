# ADR-002: Construir el backend sobre Node.js con TypeScript y Fastify

## Estado

Aceptado (2026-11-28)

## Contexto

La restricción `RT-07` exige elegir y justificar la tecnología de backend frente a los drivers del sistema, no por familiaridad. El backend debe permitir expresar puertos como contratos explícitos sin contaminar el núcleo con anotaciones de un framework (`RT-02`, `PA-01`), ensamblar adaptadores por configuración al arrancar (`RT-03`, `PA-05`), generar códigos de boleta aleatorios no predecibles e imágenes QR (`RT-09`, `EAC-04`, `PA-07`), manejar reservas concurrentes de entrada/salida hacia PostgreSQL (`EAC-02`) y mantener una baja sobrecarga accidental para entregar nueve casos de uso entre cinco personas en dos semanas (`RN-01`, `RT-08`).

## Alternativas consideradas

- **A) Node.js con TypeScript y Fastify.** Las `interface` de TypeScript definen los puertos en `nucleo/` con verificación estática estricta y desaparecen al compilar, garantizando cero dependencias de runtime en el núcleo (`RT-02`). Fastify opera únicamente en el adaptador HTTP primario, ofrece validación declarativa JSON Schema en el borde web, soporta alta concurrencia asíncrona I/O y se apoya en `node:crypto` nativo para códigos aleatorios criptográficos (`RT-09`).
- **B) Node.js con NestJS.** Aporta estructura modular e inyección de dependencias integrada, pero su modelo idiomático se basa en decoradores (`@Injectable()`, `@Controller()`); llevar esa inyección a los casos de uso acopla el núcleo a `@nestjs/common`, poniendo en riesgo directo `RT-02` (`R-02`).
- **C) Java con Spring Boot.** Tipado fuerte y ecosistema maduro, pero mayor verbosidad de configuración, tiempos de arranque más altos y tendencia frecuente a filtrar anotaciones (`@Service`, `@Transactional`, `@Entity`) hacia el dominio en iteraciones cortas (`RN-01`, `R-02`).

## Decisión

Se elige la opción **A) Node.js (LTS) con TypeScript en modo estricto y Fastify**. Fastify queda confinado exclusivamente al adaptador de entrada HTTP (`adaptadores/entrada/http/`), donde traduce peticiones REST y webhooks (`CU-06`) hacia los puertos de entrada. El núcleo se escribe en TypeScript puro sin importar paquetes externos; la generación de códigos aleatorios seguros (`crypto.randomBytes`) y de imágenes QR (`qrcode` en formato Data URL/SVG) se encapsula en adaptadores de salida detrás de puertos del dominio (`PA-07`).

## Consecuencias

### Positivas

- Cumple `RT-02` de forma verificable: ningún archivo de `nucleo/` necesita decoradores ni dependencias en `package.json`.
- Unifica el lenguaje TypeScript con el frontend (`ADR-003`), acelerando las revisiones cruzadas de pull requests (`RN-03`) y los cambios en vivo durante la sustentación (`RN-01`, `R-06`).
- Validación rápida de payloads de comprador (`documento`, `correo`, `celular`, consentimiento Ley 1581 `RN-04`) en la frontera de Fastify antes de invocar el núcleo.

### Negativas y costos aceptados

- Al no usar un contenedor IoC automático con decoradores, el cableado de instancias entre puertos y adaptadores debe escribirse manualmente en el módulo de composición al arranque (`ADR-006`).

### Riesgos asumidos

- Manejo incorrecto de promesas asíncronas (`async/await`) en flujos con transacciones o reembolsos (`R-04`). Mitigación: tipado estricto de `Promise` en todos los puertos de salida y revisión obligatoria de bloques `try/catch/finally` en el adaptador transaccional.

### Vistas que modifica

[Procesos](../vistas/02-procesos.md) (contenedor API Backend en Node.js/Fastify), [Desarrollo](../vistas/03-desarrollo.md) (adaptador HTTP Fastify, adaptador QR y tipado de puertos) y [Física](../vistas/04-fisica.md) (ejecución sobre runtime Node.js).
