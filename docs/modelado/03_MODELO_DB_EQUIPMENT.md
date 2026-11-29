# 03. Modelo de Datos `db_equipment` (`equipment-service`)

- **Motor:** PostgreSQL 16 (puerto local `55433`)
- **Propietario exclusivo:** `equipment-service` (ADR-002)
- **Migraciones:** Flyway `V1` – `V3`

## Tablas del Esquema

| Tabla | Propósito |
| :--- | :--- |
| `categorias_implemento` | Clasificación de artículos (`BALONES`, `PETOS`, `GUANTES`, `CONOS`, `ESCALERAS`). |
| `implementos` | Catálogo de ítems con `stock_total`, `stock_disponible`, `stock_mantenimiento` y código de tarifa referencial. |
| `prestamos` | Cabecera de préstamo vinculada al UUID externo `sesion_juego_id` de `courts-service` y `operador_id`. |
| `detalles_prestamo` | Ítems prestados, cantidad entregada, cantidad devuelta y estado físico al retorno (`BUENO`, `DANADO`, `PERDIDO`). |
| `movimientos_inventario` | Kardex inmutable (*append-only*) de entradas, salidas por préstamo, retornos y bajas por deterioro. |

## Restricciones e Invariantes Críticas
- **Stock no negativo:** `stock_disponible >= 0` garantizado dentro de transacción local ACID al prestar.
- **Referencia desacoplada:** `sesion_juego_id` es un UUID externo sin llave foránea hacia `db_courts`.
- **Idempotencia:** `Idempotency-Key` única para evitar doble descuento de inventario ante reintentos de red.
