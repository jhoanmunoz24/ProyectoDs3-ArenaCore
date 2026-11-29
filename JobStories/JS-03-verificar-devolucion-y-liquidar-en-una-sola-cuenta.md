# JS-03 — Verificar la devolución y liquidar cancha + accesorios en una sola cuenta

- **JTBD asociado:** [JTBD-03](../JTBD/JTBD.md)
- **Actor:** Recepcionista / Operador
- **Historias de Usuario:** HU-07, HU-08
- **Diagrama de Secuencia:** [Secuencia JS-03](../Secuencias/Secuencias.md#js-03--verificar-la-devolución-y-liquidar-cancha--accesorios-en-una-sola-cuenta)

## Job Story
> **Cuando** termina el partido y el equipo entrega los implementos en recepción,  
> **quiero** verificar el estado físico de cada artículo y liquidar cancha + accesorios + novedades en una sola cuenta,  
> **para** cobrar rápido y sin errores.

## Criterios y Contratos Clave
- **Queries / Actions:** `RegistrarDevolucion` (`POST /api/v1/prestamos/{id}/devolver`), `SolicitarLiquidacion` (`POST /api/v1/sesiones-juego/{id}/solicitar-liquidacion`), `ObtenerCargosSesion` (`GET /internal/v1/prestamos/sesion/{id}/cargos`), `CrearLiquidacion` (`POST /internal/v1/liquidaciones`).
- **Consistencia:** Llamadas HTTP entre `courts-service`, `equipment-service` y `billing-service` ejecutadas fuera de `@Transactional` ([ADR-006](../ADRs/ADR-006-sin-transacciones-jdbc-en-llamadas-http.md)).
- **Inmutabilidad:** `billing-service` aplica tarifa diurna/nocturna vigente y guarda *snapshot* inmutable (*Data Embedding*) en `detalles_liquidacion`.
