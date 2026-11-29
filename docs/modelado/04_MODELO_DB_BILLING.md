# 04. Modelo de Datos `db_billing` (`billing-service`)

- **Motor:** PostgreSQL 16 (puerto local `55434`)
- **Propietario exclusivo:** `billing-service` (ADR-002)
- **Migraciones:** Flyway `V1` – `V4`

## Tablas del Esquema

| Tabla | Propósito |
| :--- | :--- |
| `tarifas_cancha` | Historial y vigencias de precios por tipo de cancha (`FUTBOL_5/7/8/11`) y franja horaria (`DIURNA` / `NOCTURNA`). |
| `tarifas_implemento` | Historial y vigencias de precios por alquiler y valor de reposición por daño/pérdida de cada implemento. |
| `liquidaciones` | Documento maestro de cobro asociado a `sesion_juego_id` (estado: `PENDIENTE`, `PAGADA`, `CANCELADA`, `GRATUITA`). |
| `detalles_liquidacion` | Desglose inmutable (*Data Embedding / Snapshot*) línea por línea: horas diurnas, horas nocturnas, alquiler de implementos y penalidades. |
| `cajas` / `sesiones_caja` | Cajas físicas/virtuales del complejo, saldos iniciales, arqueos y cierres por turno de operador. |
| `pagos` | Transacciones de pago (`EFECTIVO`, `TRANSFERENCIA`, `DATAFONO`) asociadas a liquidación y sesión de caja. |
| `movimientos_caja` / `comprobantes` | Registro contable inmutable (*append-only*) del ingreso y recibo oficial emitido al cliente. |

## Restricciones e Invariantes Críticas
- **Inmutabilidad financiera:** `detalles_liquidacion`, `pagos` aprobados, `movimientos_caja` y `comprobantes` son inmutables (RNF-06).
- **Transacción ACID local:** Resolver un pago aprueba el pago, registra el movimiento de caja, emite el comprobante y marca la liquidación como `PAGADA` en una sola transacción local.
- **Idempotencia:** `Idempotency-Key` obligatoria en creación de liquidaciones, apertura de caja y resolución de pagos.
