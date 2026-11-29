# ADR-002: Patrón Database-per-Service con PostgreSQL 16

- **Estado:** Aceptado
- **Fecha:** 2026-11-26

## Contexto
Para que los 4 microservicios sean verdaderamente autónomos en despliegue, evolución de esquema y consistencia, no pueden compartir tablas ni realizar `JOIN`s directos entre dominios.

## Decisión
Aplicar el patrón **Database-per-Service** usando 4 bases de datos PostgreSQL 16 independientes gestionadas con migraciones Flyway (`V1..Vn`):
- `db_identity` (puerto `55431`)
- `db_courts` (puerto `55432`)
- `db_equipment` (puerto `55433`)
- `db_billing` (puerto `55434`)

Quedan prohibidas las llaves foráneas entre bases de datos; las referencias entre dominios se expresan exclusivamente mediante identificadores externos `UUID` (por ejemplo, `sesion_juego_id`). Además, cada base separa credenciales de aplicación y credenciales de migración Flyway (RNF-02).

## Alternativas Consideradas
- **Base de datos compartida única con esquemas lógicos:** Descartada porque facilita el acoplamiento accidental vía SQL y dificulta el despliegue independiente.

## Consecuencias
- **Positivas:** Autonomía total de esquemas, aislamiento de fallos y protección local de invariantes (ej. índice único anti-overbooking en `db_courts`).
- **Negativas / Trade-offs:** No existen `JOIN`s SQL entre dominios; las consultas consolidadas requieren composición por API o *Data Embedding* (*snapshot* en `db_billing`).
