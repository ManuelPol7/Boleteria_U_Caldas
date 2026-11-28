# Arquitectura de la solución — Resumen y matriz de cobertura

> Documento articulador de las vistas arquitectónicas (modelo 4+1) y trazabilidad frente a drivers y decisiones (ADR).

## 1. Mapa de documentación

- **Contexto:** [contexto.md](contexto.md) · Diagrama: [diagramas/contexto.puml](diagramas/contexto.puml)
- **Vista lógica (modelo de dominio):** [vistas/01-logica.md](vistas/01-logica.md) · Diagrama: [diagramas/01-logica.puml](diagramas/01-logica.puml)
- **Vista de procesos (contenedores):** [vistas/02-procesos.md](vistas/02-procesos.md) · Diagrama: [diagramas/02-procesos.puml](diagramas/02-procesos.puml)
- **Vista de desarrollo (componentes):** [vistas/03-desarrollo.md](vistas/03-desarrollo.md) · Diagrama: [diagramas/03-desarrollo.puml](diagramas/03-desarrollo.puml)
- **Vista física (despliegue):** [vistas/04-fisica.md](vistas/04-fisica.md) · Diagrama: [diagramas/04-fisica.puml](diagramas/04-fisica.puml)

## 2. Matriz de cobertura: drivers y ADR por vista

| Driver o ADR | Contexto | Lógica | Procesos | Desarrollo | Física |
|---|---|---|---|---|---|
| **CU-01 a CU-07** (casos de uso primarios) | ✓ | ✓ | ✓ | ✓ | |
| **CU-08 y CU-09** (casos secundarios) | ✓ | ✓ | | ✓ | |
| **EAC-01** (modificabilidad pasarela/mensajería) | ✓ | | ✓ | ✓ | ✓ |
| **EAC-02** (confiabilidad: cero sobreventa) | | ✓ | ✓ | ✓ | ✓ |
| **EAC-03** (testabilidad: reloj controlable 10 min) | | ✓ | ✓ | ✓ | ✓ |
| **EAC-04** (seguridad: código boleta no predecible) | | ✓ | | ✓ | |
| **EAC-05** (interoperabilidad con SIA) | ✓ | ✓ | ✓ | ✓ | |
| **EAC-06** (confiabilidad: evitar doble cobro) | | ✓ | ✓ | ✓ | |
| **RT-01 / RT-02** (Hexagonal y núcleo sin dependencias) | | ✓ | | ✓ | |
| **RT-03** (cambio de proveedor por configuración) | ✓ | | ✓ | ✓ | ✓ |
| **RT-04** (persistencia relacional PostgreSQL) | | | ✓ | ✓ | ✓ |
| **RT-05** (tiempo como puerto) | | | ✓ | ✓ | |
| **RT-06** (interfaz web comprador y organizador) | ✓ | | ✓ | ✓ | ✓ |
| **RT-07 / RT-08** (stack justificado, instalación local) | | | ✓ | ✓ | ✓ |
| **RT-09** (código único y QR) | | ✓ | | ✓ | |
| **RN-01 a RN-03** (equipo TSPi, reglas de negocio, SDD) | ✓ | ✓ | ✓ | ✓ | ✓ |
| **RN-04** (Ley 1581 de 2012 — Protección de datos) | ✓ | ✓ | ✓ | ✓ | ✓ |
| **RN-05** (Ley 1480 de 2011 — Reembolsos y no doble cobro) | ✓ | ✓ | ✓ | ✓ | |
| **PA-01 a PA-07** (preocupaciones arquitectónicas) | ✓ | ✓ | ✓ | ✓ | ✓ |
| **ADR-001** (Arquitectura Hexagonal) | | ✓ | ✓ | ✓ | |
| **ADR-002** (Backend Node.js + TypeScript + Fastify) | | | ✓ | ✓ | ✓ |
| **ADR-003** (Frontend SPA React + Vite) | ✓ | | ✓ | | ✓ |
| **ADR-004** (PostgreSQL local nativo sin Docker) | | | ✓ | ✓ | ✓ |
| **ADR-005** (Bloqueo FOR UPDATE y PuertoReloj) | | ✓ | ✓ | ✓ | |
| **ADR-006** (Puertos externos y Composition Root) | ✓ | | ✓ | ✓ | ✓ |