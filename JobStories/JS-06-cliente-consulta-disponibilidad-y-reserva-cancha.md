# JS-06 — Consultar disponibilidad y solicitar reserva de cancha como cliente

- **JTBD asociado:** [JTBD-06](../JTBD/JTBD.md)
- **Actor:** Cliente / Capitán de Equipo
- **Historias de Usuario:** HU-04, HU-05 *(rol `CLIENTE` / recepción)*
- **Diagrama de Secuencia:** Comparte el flujo de disponibilidad y reserva de [Secuencia JS-01](../Secuencias/Secuencias.md#js-01--consultar-la-grilla-horaria-y-registrar-ingreso-sin-cruce-de-horarios)

## Job Story
> **Cuando** organizo un partido con mi equipo para una fecha y hora específica,  
> **quiero** consultar en tiempo real las canchas disponibles según modalidad (F5, F7, F8, F11) y solicitar mi reserva,  
> **para** asegurar el espacio sin riesgo de cruces y con claridad en la tarifa y política de cancelación.

## Criterios y Contratos Clave
- **Queries / Actions:** `ConsultarDisponibilidad` (`GET /api/v1/disponibilidad?fecha={f}`), `CrearReserva` (`POST /api/v1/reservas` con `Idempotency-Key`).
- **Seguridad:** Rol `ROLE_CLIENTE` (o asistencia directa del `ROLE_OPERADOR`).
- **Alcance MVP:** Soporta consulta de disponibilidad y reserva con pago en sitio o abono registrado; la pasarela de pagos en línea (PSE/Wompi) queda planificada para fase 2.
