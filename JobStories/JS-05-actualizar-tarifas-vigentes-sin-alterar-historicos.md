# JS-05 — Actualizar tarifas vigentes sin alterar los cobros históricos

- **JTBD asociado:** [JTBD-05](../JTBD/JTBD.md)
- **Actor:** Administrador
- **Historia de Usuario:** HU-11
- **Diagrama de Secuencia:** [Secuencia JS-05](../Secuencias/Secuencias.md#js-05--actualizar-tarifas-vigentes-sin-alterar-los-cobros-históricos)

## Job Story
> **Cuando** cambian los precios de hora diurna, hora nocturna o alquiler de implementos,  
> **quiero** actualizar las tarifas vigentes cerrando la vigencia anterior,  
> **para** reflejar los nuevos precios en futuros partidos sin alterar los cobros históricos.

## Criterios y Contratos Clave
- **Queries / Actions:** `ActualizarTarifa` (`PUT /api/billing/tarifas/vigentes`), `ObtenerLiquidacion` (`GET /api/billing/liquidaciones/{id}`).
- **Seguridad:** Exclusivo para `ROLE_ADMINISTRADOR` (devuelve `403 Forbidden` a otros roles).
- **Inmutabilidad:** Las nuevas liquidaciones toman la tarifa vigente y la copian como *snapshot* en `detalles_liquidacion`; las liquidaciones anteriores conservan sus importes originales intactos.
