# Roles del equipo
Equipo CS·Code Solutions - Modelo de referencia: TSPi

## Asignación actual
| Rol                   | Responsable |
|---|---|
| Líder de equipo       | Carlos Daniel Cardona Acosta |
| Gerente de desarrollo | Manuel Alejandro Hurtado Gonzalez |
| Gerente de planeación | Camilo Niño Galvez |
| Gerente de calidad    | Jacobo Arroyave Ortiz |
| Gerente de soporte    | Manuel Alejandro Portilla López |

## Responsabilidades por rol

### Líder de equipo (Daniel Cardona)
- Convoca las ceremonias (planeación, seguimiento diario, revisión, retrospectiva).
- Registra las actas de planeación y de revisión en `docs/ceremonias/iteracion-NN/`.
- Es el interlocutor del equipo ante el docente.
- Resuelve bloqueos que el equipo no puede destrabar solo y mantiene al equipo enfocado en el objetivo de cada iteración.

### Gerente de desarrollo (Manuel Hurtado)
- Custodia `vision.md`, `drivers.md`, los ADR, las vistas y `arquitectura.md`.
- Aprueba cada `plan.md` frente a la arquitectura antes de pasar a la fase de Descomponer.
- Lidera la decisión del estilo arquitectónico (hexagonal vs. Clean Architecture, justificada en ADR) y de las tecnologías de backend, frontend y base de datos.

### Gerente de planeación (Camilo Niño)
- Administra el tablero de GitHub Projects, la capacidad real del equipo y la selección de ítems de cada iteración.
- Elabora el plan y el cronograma de cada iteración.
- Compara lo planeado con lo real en cada revisión.

### Gerente de calidad y proceso (Jacobo Arroyave)
- Define y mantiene la lista de verificación de revisión de código.
- Vigila en cada pull request la regla de dependencia: ningún archivo del núcleo importa un adaptador.
- Revisa cada `validacion.md`.
- Modera las retrospectivas.

### Gerente de soporte (Manuel Portilla)
- Administra el repositorio, las ramas y los permisos de acceso del equipo.
- Mantiene el README, la configuración de adaptadores (archivo de configuración / variables de entorno) y el script de datos de demostración.

## Áreas de desarrollo
Todos los integrantes desarrollan, además de su rol de gestión. Área técnica principal de cada uno (a confirmar en la reunión):

| Integrante      | Área técnica principal                               |
|     ---         |                 ---                                  |
| Daniel Cardona  | Validación de escenarios de las specs                |
| Manuel Hurtado  | Casos de uso de la aplicación (eventos, reservas, pagos y confirmaciones) |
| Camilo Niño     | Puertos y DTO                                        |
| Jacobo Arroyave | Dominio: entidades y reglas de boletería             |
| Manuel Portilla | Adaptadores simulados y despliegue                   |

## Historial de rotaciones
| Fecha | Rol | De | A | Motivo |
|---|---|---|---|---|
| 28/11/2026 | Todos | — | Asignación inicial | Acordada en la reunión de arranque del proyecto (Semana 0) |