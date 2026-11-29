# 01. Modelo de Datos `db_courts` (`courts-service`)

- **Motor:** PostgreSQL 16 (puerto local `55432`)
- **Propietario exclusivo:** `courts-service` (ADR-002)
- **Migraciones:** Flyway `V1` – `V4`

## Tablas del Esquema

| Tabla | Propósito |
| :--- | :--- |
| `sedes` | Información del complejo futbolístico, dirección, horario de apertura/cierre (`07:00–23:00`) y zona horaria (`America/Bogota`). |
| `canchas` | Catálogo de canchas (`nombre`, `tipo`: `FUTBOL_5/7/8/11`, superficie sintética, iluminación, estado operativo). |
| `mantenimientos_cancha` | Bloqueos programados por mantenimiento de grama sintética, mallas o luminarias. |
| `reservas` | Reservas anticipadas con `fecha`, `hora_inicio`, `hora_fin`, datos del capitán/equipo y estado. |
| `sesiones_juego` | Ejecución real del partido en cancha (*check-in*, `cancha_id`, `hora_entrada`, `hora_salida_programada`, `hora_salida_real`, estado). |
| `eventos_sesion_juego` | Historial operativo inmutable (*append-only*) de la sesión: cambios de cancha por lluvia, extensiones de tiempo y anulaciones. |

## Restricciones e Invariantes Críticas
- **Prevención de Overbooking:** Índice único compuesto en PostgreSQL sobre `(cancha_id, fecha, bloque_horario)` para registros en estado `ACTIVA` o `CONFIRMADA`.
- **Idempotencia:** Restricción de unicidad sobre `Idempotency-Key` en reservas y check-ins.
- **Sin llaves foráneas externas:** Las referencias a usuarios (`operador_id`, `cliente_id`) se almacenan únicamente como `UUID`.
