# JS-04 — Registrar el pago, emitir el recibo y cuadrar el arqueo de caja

- **JTBD asociado:** [JTBD-04](../JTBD/JTBD.md)
- **Actor:** Recepcionista / Operador
- **Historias de Usuario:** HU-09, HU-10
- **Diagrama de Secuencia:** [Secuencia JS-04](../Secuencias/Secuencias.md#js-04--registrar-el-pago-emitir-el-recibo-y-cuadrar-el-arqueo-de-caja)

## Job Story
> **Cuando** recibo el dinero en efectivo o transferencia Nequi/Bancolombia,  
> **quiero** registrar el pago completo, emitir el recibo y cerrar la sesión de partido,  
> **para** liberar la cancha de forma segura y que mi arqueo de caja cuadre al cierre del turno.

## Criterios y Contratos Clave
- **Queries / Actions:** `AbrirSesionCaja` (`POST /api/billing/cajas/sesiones`), `ResolverPago` (`POST /api/billing/pagos/{id}/resolver`), `ObtenerComprobante` (`GET /api/billing/comprobantes/{id}`), `CerrarSesionJuego` (`POST /api/v1/sesiones-juego/{id}/cerrar`), `ConsultarEstadoLiquidacion` (`GET /internal/v1/liquidaciones/{id}`), `ConsultarArqueoCaja` (`GET /api/billing/cajas/sesiones/{id}`).
- **Integridad financiera:** Precondición de sesión de caja `ABIERTA` y saldo `$0`; transacción ACID local en `db_billing` (pago + movimiento inmutable + comprobante + estado `PAGADA`).
- **Regla de cierre:** `courts-service` solo cierra la sesión y libera la cancha cuando `billing-service` confirma estado terminal `PAGADA`.
