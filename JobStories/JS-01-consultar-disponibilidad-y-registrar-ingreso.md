# JS-01 — Consultar la grilla horaria y registrar ingreso sin cruce de horarios

- **JTBD asociado:** [JTBD-01](../JTBD/JTBD.md)
- **Actor:** Recepcionista / Operador
- **Historias de Usuario:** HU-04, HU-05
- **Diagrama de Secuencia:** [Secuencia JS-01](../Secuencias/Secuencias.md#js-01--consultar-la-grilla-horaria-y-registrar-ingreso-sin-cruce-de-horarios)

## Job Story
> **Cuando** un capitán de equipo llama o llega a recepción buscando cancha para esta noche,  
> **quiero** ver la grilla horaria en segundos y registrar la reserva o el ingreso directo (*check-in*),  
> **para** confirmar disponibilidad sin cruzar horarios (*overbooking*).

## Criterios y Contratos Clave
- **Queries / Actions:** `ConsultarDisponibilidad` (`GET /api/v1/disponibilidad?fecha={f}`), `RegistrarCheckIn` (`POST /api/v1/sesiones-juego/checkin`), `CrearReserva` (`POST /api/v1/reservas`).
- **Seguridad:** JWT RS256 validado localmente con caché JWKS (`ROLE_OPERADOR`).
- **Integridad:** Encabezado `Idempotency-Key` obligatorio y restricción única en `db_courts` (`cancha_id`, `fecha`, `bloque_horario`) devolviendo `409 Conflict` ante solapamiento.
