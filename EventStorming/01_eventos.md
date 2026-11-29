# 01. Eventos de Dominio — ArenaCore

En el primer paso del **Big Picture Event Storming** (*Microservices: Up and Running*, Cap. 4), el equipo explora el dominio completo de un complejo de canchas sintéticas identificando únicamente **Eventos de Dominio** (notas naranjas, nombrados en tiempo pasado).

> **Regla metodológica:** En esta fase **no se asumen microservicios, tablas ni arquitectura técnica**. Solo se registran los hechos relevantes que cambian el estado del negocio.

---

## Catálogo de Eventos de Dominio Descubiertos

### Configuración y Habilitación del Complejo
- `UsuarioCreado`: Se registra un nuevo administrador, operador o cliente en el sistema.
- `RolesAsignados`: Se otorgan permisos operativos o administrativos a un usuario.
- `SedeCreada`: Se da de alta un complejo deportivo con su horario y zona horaria (`America/Bogota`).
- `CanchaCreada`: Se registra una cancha sintética (`FUTBOL_5`, `FUTBOL_7`, `FUTBOL_8` o `FUTBOL_11`).
- `CanchaHabilitada`: Una cancha queda disponible para recibir reservas y partidos.
- `ImplementoCreado`: Se incorpora un artículo deportivo (balón #5, juego de petos, guantes, conos) al catálogo.
- `StockAjustado`: Se actualiza la cantidad disponible o en mantenimiento en bodega.
- `TarifaActualizada`: Se establece una nueva tarifa vigente (diurna/nocturna o de alquiler/reposición de implementos).

### Operación de Turno y Acceso
- `SesionIniciada`: Un actor se autentica satisfactoriamente para operar el sistema.
- `InicioSesionRechazado`: Se bloquea un intento de acceso con credenciales inválidas o usuario inactivo.
- `SesionCajaAbierta`: Un operador abre turno de caja con una base inicial en efectivo.

### Reservas, Ingreso y Préstamo de Implementos
- `ReservaCreada`: Se bloquea una franja horaria de 60 minutos (o múltiplos) para un equipo.
- `ReservaCancelada`: Se libera una franja reservada aplicando política de cancelación (`> 4h` sin penalidad; `< 4h` 30%).
- `AutorizacionExcepcionalAprobada`: Un administrador autoriza una excepción auditada (ej. cancelación fuera de tiempo o condonación de daño).
- `CheckInRegistrado`: El equipo llega al complejo y se formaliza el inicio del partido.
- `CanchaOcupada`: El espacio físico pasa a estado ocupado durante la sesión de juego.
- `PrestamoRegistrado`: Se entrega uno o más implementos deportivos asociados al partido en curso.
- `StockDescontado`: Se reduce el stock disponible en bodega y se registra la salida en kardex.

### Devolución, Liquidación, Pago y Cierre
- `ImplementoDevuelto`: El equipo retorna los implementos prestados en recepción.
- `DanoImplementoReportado`: Se documenta daño grave o pérdida de un implemento para cobrar su reposición.
- `LiquidacionConsolidadaCreada`: Se calcula y congela (*snapshot*) el total a pagar (cancha diurna/nocturna + alquiler + penalidades).
- `PagoAprobado`: Se recibe el pago completo en efectivo o transferencia con caja abierta.
- `PagoRechazado`: Se rechaza un pago incompleto, inválido o sin sesión de caja abierta.
- `MovimientoCajaRegistrado`: Se asienta de forma inmutable el ingreso contable en la sesión de caja.
- `ComprobanteEmitido`: Se genera el recibo oficial inmutable para el cliente.
- `SesionJuegoCerrada`: Se da por finalizado el partido tras confirmar el pago terminal.
- `CanchaLiberada`: La cancha vuelve a estar disponible para el siguiente turno.
- `SesionCajaCerrada`: El operador cierra su turno de caja y consolida el arqueo.
