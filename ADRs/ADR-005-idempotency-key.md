# ADR-005: Uso obligatorio de Idempotency-Key en operaciones críticas

- **Estado:** Aceptado
- **Fecha:** 2026-11-26

## Contexto
En redes inestables o ante doble clic en recepción, los reintentos de peticiones `POST` pueden provocar reservas duplicadas, descuentos dobles de inventario en kardex o cobros repetidos en caja.

## Decisión
Exigir el encabezado HTTP `Idempotency-Key` en todas las operaciones mutables críticas:
- Reservas (`POST /api/v1/reservas`)
- Check-in (`POST /api/v1/sesiones-juego/checkin`)
- Préstamos (`POST /api/v1/prestamos`)
- Liquidaciones (`POST /internal/v1/liquidaciones`)
- Apertura de caja y pagos (`POST /api/billing/cajas/sesiones`, `POST /api/billing/pagos/{id}/resolver`)

Cada servicio persiste la clave con restricción de unicidad en su base PostgreSQL y devuelve el payload HTTP original si recibe una clave ya procesada.

## Alternativas Consideradas
- **Confiar únicamente en bloqueos de UI en el Frontend:** Descartada porque no protege contra reintentos de red ni llamadas directas a la API.

## Consecuencias
- **Positivas:** Garantiza seguridad en reintentos de red y previene duplicaciones financieras o de stock.
- **Negativas / Trade-offs:** Requiere almacenar tablas/registros de claves idempotentes y políticas de limpieza/TTL en producción.
