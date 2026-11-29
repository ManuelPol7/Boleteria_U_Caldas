# ADR-001: Adoptar Arquitectura Hexagonal (Puertos y Adaptadores) para estructurar el núcleo

## Estado

Aceptado (2026-11-28)

## Contexto

La restricción `RT-01` exige elegir y justificar entre Arquitectura Hexagonal y Clean Architecture frente a los drivers del sistema (`PA-01`). Por su parte, `RT-02` prohíbe que el núcleo (dominio y casos de uso) dependa de frameworks, base de datos, interfaz web o proveedores externos, mientras que `OB-03`, `RT-03` y `EAC-01` exigen intercambiar la pasarela de pago y el servicio de mensajería por configuración sin tocar el núcleo. Además, el sistema tiene múltiples actores simétricos de entrada (interfaz web y confirmaciones asíncronas de pasarela en `CU-06`) y de salida (PostgreSQL, dos pasarelas, mensajería, SIA y reloj del sistema/controlable en `RT-05`), y debe construirse por cinco integrantes en dos iteraciones de una semana (`RN-01`, `RN-03`).

## Alternativas consideradas

- **A) Arquitectura en capas tradicional (Controlador → Servicio → Repositorio).** Sencilla de arrancar, pero la capa de negocio suele acoplarse al modelo de datos y a clientes externos; incumple `RT-01` y `RT-02` y expone al riesgo `R-05`.
- **B) Clean Architecture (anillos concéntricos con Controllers, Presenters, ViewModels, Use Cases y Gateways).** Cumple estrictamente `RT-01` y `RT-02` mediante la regla de dependencia hacia adentro. Sin embargo, su separación formal entre *Interactors*, *Output Boundaries*, *Presenters* y *ViewModels* introduce clases intermedias pensadas para múltiples vistas complejas; dado que el diseño visual no se evalúa (`RT-06`) y el plazo es de dos semanas (`RN-01`), ese *boilerplate* encarece cada caso de uso sin aportar valor adicional a los drivers.
- **C) Arquitectura Hexagonal (Puertos y Adaptadores).** Organiza el sistema en un núcleo (`dominio` + `puertos` de entrada/salida + `casos de uso`) rodeado de adaptadores conductores (primarios: HTTP web y webhook de pasarela) y conducidos (secundarios: persistencia, pasarelas, mensajería, SIA y reloj). Cumple `RT-01`, `RT-02` y `EAC-01`, calza de forma directa con el vocabulario exigido en el proyecto y reduce las capas ceremoniales de presentación.

## Decisión

Se elige la opción **C) Arquitectura Hexagonal (Puertos y Adaptadores)**. El código del servidor se divide en `nucleo/` (`dominio/`, `puertos/entrada/`, `puertos/salida/` y `casos-uso/`) y `adaptadores/` (`entrada/` y `salida/`), más un módulo externo de arranque (`configuracion/`). Ningún archivo dentro de `nucleo/` puede importar módulos de `adaptadores/`, librerías HTTP, drivers SQL ni SDK de proveedores; toda comunicación ocurre exclusivamente a través de interfaces definidas en `nucleo/puertos/`.

## Consecuencias

### Positivas

- Cumple `RT-01`, `RT-02`, `RT-03` y `EAC-01`: cambiar de pasarela, mensajería o reloj consiste en inyectar otro adaptador secundario sin editar `nucleo/`.
- Facilita el trabajo en paralelo del equipo (`RN-01`) y la verificación de la regla de dependencia en cada pull request (`RN-03`, mitigando `R-02` y `R-05`).

### Negativas y costos aceptados

- Exige definir interfaces de puertos y objetos de transferencia/mapeo entre los adaptadores y el núcleo, en lugar de pasar directamente cuerpos HTTP o filas de base de datos.

### Riesgos asumidos

- Que el agente de IA o un desarrollador importe por error un adaptador o librería externa dentro de `nucleo/` (`R-02`). Mitigación: verificación obligatoria de imports en la lista de revisión de cada pull request y validación de cada `plan.md` frente a la vista de desarrollo.

### Vistas que modifica

[Desarrollo](../vistas/03-desarrollo.md) (estructura de paquetes del núcleo, puertos primarios/secundarios y adaptadores) y [Lógica](../vistas/01-logica.md) (aislamiento del modelo de dominio).
