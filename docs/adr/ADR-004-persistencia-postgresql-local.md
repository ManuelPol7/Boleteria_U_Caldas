# ADR-004: Persistir los datos en una instancia local de PostgreSQL mediante mapeadores explícitos

## Estado

Aceptado (2026-11-28)

## Contexto

La restricción `RT-04` obliga a almacenar los datos en una base de datos relacional justificada frente a los drivers (`RT-07`, `PA-02`). El motor elegido debe garantizar consistencia transaccional estricta para impedir la sobreventa ante reservas simultáneas (`OB-02`, `EAC-02`, `R-01`) y evitar cobros o reembolsos inconsistentes (`OB-05`, `EAC-06`), permitir una instalación local directa y reproducible con script de datos de demostración sin exigir virtualización por contenedores (`RT-08`), respetar el aislamiento del núcleo sin anotaciones de ORM (`RT-02`) y resolver cómo persistir las boletas con su código QR (`RT-09`, `PA-07`) y los datos del comprador (`RN-04`).

## Alternativas consideradas

- **A) PostgreSQL instalado localmente como servicio nativo, accedido con el cliente `pg` y mapeadores explícitos (*Data Mapper*), almacenando el código único de la boleta y generando la imagen QR bajo demanda.** Ofrece transacciones ACID reales, bloqueos por fila (`SELECT ... FOR UPDATE`) sin bloquear toda la tabla (`EAC-02`), restricciones declarativas (`CHECK`, `UNIQUE`, claves foráneas) y mantiene la base liviana al no guardar imágenes binarias repetidas. Exige que cada entorno tenga el servicio local de PostgreSQL activo.
- **B) SQLite en archivo local.** Simplifica al máximo la instalación (`RT-08`), pero utiliza bloqueo a nivel de archivo completo durante escrituras concurrentes, degradando o fallando con errores de bloqueo ante solicitudes simultáneas de reserva (`EAC-02`, `PA-06`).
- **C) PostgreSQL con un ORM basado en decoradores sobre las entidades (TypeORM).** Aprovecha las garantías de PostgreSQL, pero decorar las clases de dominio con `@Entity()` y `@Column()` acopla directamente el núcleo al framework de persistencia, violando `RT-02`.

## Decisión

Se elige la opción **A) PostgreSQL en instalación local nativa (sin Docker), conectado mediante el driver `pg` con consultas SQL parametrizadas y mapeadores explícitos** dentro de `adaptadores/salida/persistencia-postgres/`. El esquema y los datos iniciales de demostración (organizador, eventos, localidades, compradores de prueba) se crean mediante scripts SQL/TypeScript ejecutables desde `npm run db:setup` y `npm run db:seed` documentados en el `README` (`RT-08`). En PostgreSQL se persisten eventos, localidades, compradores, reservas, pagos y boletas (con su código único aleatorio con restricción `UNIQUE`); la imagen QR no se guarda como binario en la base, sino que se genera de forma determinista a partir del código de la boleta mediante el puerto generador de QR (`RT-09`).

## Consecuencias

### Positivas

- Cumple `RT-04`, `EAC-02` y `OB-02` con soporte nativo de transacciones ACID, integridad referencial y bloqueos a nivel de fila.
- Cumple `RT-02`: las entidades del núcleo permanecen como clases TypeScript puras y todo el SQL queda encapsulado en un único adaptador de salida.
- Evita inflar la base de datos con archivos de imagen QR y protege contra inyección SQL mediante consultas parametrizadas (`RN-04`).

### Negativas y costos aceptados

- Al prescindir de Docker, cada integrante y el evaluador deben contar con PostgreSQL instalado localmente y configurar la cadena `DATABASE_URL` en el archivo `.env`.
- Escribir mapeadores manuales fila ↔ entidad requiere más código en el adaptador que usar un ORM automático, a cambio de control total sobre transacciones y bloqueos (`ADR-005`).

### Riesgos asumidos

- Diferencias de versión o credenciales locales de PostgreSQL al instalar desde cero (`RT-08`). Mitigación: documentar paso a paso la creación de la base de datos y variables `.env.example` en el `README`, junto con un script idempotente de migración y semilla.

### Vistas que modifica

[Procesos](../vistas/02-procesos.md) (base de datos PostgreSQL), [Desarrollo](../vistas/03-desarrollo.md) (puertos de repositorio y adaptador PostgreSQL) y [Física](../vistas/04-fisica.md) (servicio local de PostgreSQL en el nodo de ejecución).
