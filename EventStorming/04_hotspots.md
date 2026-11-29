# 04. Hotspots (Puntos de Dolor y Riesgos del Dominio) — ArenaCore

Durante el Event Storming, los **Hotspots** (notas rojas) señalan los puntos críticos de riesgo, concurrencia, ambigüedad o fricción operativa que condicionan el diseño arquitectónico.

---

## Catálogo de Hotspots Identificados

| ID | Hotspot (Punto de Dolor) | Etapa Afectada | Riesgo de Negocio | Mitigación Arquitectónica Definida |
| :--- | :--- | :--- | :--- | :--- |
| **HS-01** | **Overbooking concurrente** | Reserva / Check-in | Dos operadores o clientes reservan la misma cancha en la misma franja horaria al mismo segundo. | Restricción única compuesta en PostgreSQL (`cancha_id`, `fecha`, `bloque_horario`) + respuesta HTTP `409 Conflict` + `Idempotency-Key`. |
| **HS-02** | **Duplicación por reintentos de red o doble clic** | Reservas, Préstamos, Liquidación y Pagos | Se crean dos reservas, se descuenta doble stock o se registra dos veces un cobro en caja. | Uso obligatorio de `Idempotency-Key` persistida con restricción única por operación crítica ([ADR-005](../ADRs/ADR-005-idempotency-key.md)). |
| **HS-03** | **Mutación de cobros históricos al cambiar tarifas** | Tarifas / Liquidación | Actualizar el precio de hora nocturna o de un balón altera el monto de liquidaciones pasadas y descuadra la contabilidad. | Historial de vigencias en `tarifas_*` + copia inmutable (**Data Embedding / Snapshot**) en `detalles_liquidacion` ([ADR-008](../ADRs/ADR-008-consolidacion-liquidacion-billing.md)). |
| **HS-04** | **Pérdida u olvido de cobro de implementos** | Préstamo / Devolución | Equipos se retiran sin devolver balones/petos o sin pagar por daños. | Vinculación obligatoria del préstamo al UUID `sesion_juego_id`, kardex inmutable y consolidación automática de cargos al liquidar. |
| **HS-05** | **Liberación de cancha sin pago confirmado** | Cierre de Turno | El operador libera la cancha mientras la liquidación sigue `PENDIENTE`. | Verificación obligatoria del estado terminal `PAGADA` antes de ejecutar `CerrarSesionJuego`. |
| **HS-06** | **Agotamiento de conexiones de BD por llamadas remotas** | Liquidación y Cierre | Latencia entre servicios retiene transacciones `@Transactional` abiertas y satura el pool HikariCP. | Prohibición estricta de llamadas HTTP dentro de transacciones JDBC ([ADR-006](../ADRs/ADR-006-sin-transacciones-jdbc-en-llamadas-http.md)). |
| **HS-07** | **Cuello de botella en validación de autenticación** | Todas las peticiones | Consultar la base de usuarios en cada request genera latencia y punto único de fallo. | JWT RS256 validado localmente con caché de claves públicas JWKS ([ADR-004](../ADRs/ADR-004-seguridad-jwt-rs256-jwks.md)). |
| **HS-08** | **Ambigüedad en política de lluvia / fuerza mayor** | Operación de partido | Falta definir si la interrupción por lluvia genera bono de horas o reembolso en caja. | Registrado en *Decisiones Pendientes* para validación con el negocio antes de fase 2. |
