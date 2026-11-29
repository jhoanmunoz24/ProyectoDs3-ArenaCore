# Criterios de Aceptación en Formato Gherkin — ArenaCore

Los criterios de aceptación se documentan en español siguiendo el estándar **Gherkin** para automatización con **Cucumber / JUnit**, alineado con el **Guideline 8c** (*Microservices: Up and Running*, Cap. 8: *"Herramientas externas (Cucumber) integradas en el repo"*).

---

## HU-05 — Registro de reserva e ingreso (Check-in) a cancha

```gherkin
# language: es
Característica: HU-05 Registro de reserva e ingreso (Check-in) a cancha

  Escenario: Reserva e ingreso exitoso en franja disponible
    Dado que el operador está autenticado con JWT válido
    Y la cancha 'Bombonera Fútbol 5 - Norte' está HABILITADA y DISPONIBLE de 18:00 a 19:00
    Cuando envía la solicitud de reserva/ingreso con datos del capitán y una Idempotency-Key
    Entonces se crea la sesión ACTIVA, se bloquea la franja horaria y se emite el código de reserva

  Escenario: Intento de reserva en franja ocupada (Prevención de Overbooking)
    Dado que ya existe una sesión o reserva confirmada en la franja solicitada
    Cuando el operador intenta registrar otra sesión en el mismo horario
    Entonces el sistema rechaza la solicitud con código HTTP 409 Conflict

  Escenario: Reintento idempotente ante falla de red
    Dado que una reserva ya fue procesada con la clave 'idem-res-901'
    Cuando el cliente reenvía la misma petición con 'idem-res-901'
    Entonces Courts Service devuelve la sesión original sin duplicar el registro
```

---

## HU-06 y HU-07 — Préstamo y devolución de implementos futbolísticos

```gherkin
# language: es
Característica: HU-06 y HU-07 Préstamo y devolución de implementos futbolísticos

  Escenario: Préstamo exitoso vinculado a sesión activa
    Dado que existe una sesión de cancha ACTIVA con UUID 'ses-123'
    Y el inventario de 'Balón Golty Profesional #5' tiene 4 unidades disponibles
    Cuando el operador registra el préstamo de 1 balón para 'ses-123' con Idempotency-Key
    Entonces el stock disponible pasa a 3 unidades y se registra el préstamo ACTIVO

  Escenario: Devolución con novedad por daño
    Dado un préstamo ACTIVO de 10 petos asociado a 'ses-123'
    Cuando el operador registra la devolución reportando 1 peto rasgado/perdido
    Entonces el préstamo pasa a estado DEVUELTO_CON_NOVEDAD y se notifica el cargo adicional para liquidación
```

---

## HU-08 y HU-09 — Liquidación consolidada y pago en caja

```gherkin
# language: es
Característica: HU-08 y HU-09 Liquidación consolidada y pago en caja

  Escenario: Liquidación en horario nocturno con alquiler de implementos
    Dado una sesión de Cancha Fútbol 5 de 1 hora en franja nocturna (20:00 a 21:00) con tarifa $110.000 COP
    Y un préstamo asociado de 1 balón ($10.000 COP) sin daños
    Cuando el operador solicita la liquidación de la sesión
    Entonces Billing consolida ambos conceptos y genera una liquidación PENDIENTE por $120.000 COP

  Escenario: Pago completo en efectivo o transferencia con caja abierta
    Dado una liquidación PENDIENTE por $120.000 COP y una sesión de caja ABIERTA
    Cuando el operador confirma el pago completo recibido
    Entonces Billing registra en una transacción local el pago APROBADO, el movimiento de caja y el comprobante
    Y permite a Courts Service cerrar la sesión de cancha y liberar el espacio
```
