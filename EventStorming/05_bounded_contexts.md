# 05. Agregados, Lenguaje Ubicuo y Bounded Contexts — ArenaCore

A partir de los eventos ([01_eventos.md](01_eventos.md)), los *Pivotal Events* ([02_linea_de_tiempo.md](02_linea_de_tiempo.md)) y los *Hotspots* ([04_hotspots.md](04_hotspots.md)), agrupamos las **invariantes transaccionales** en **Agregados** y observamos dónde cambia el **Lenguaje Ubicuo** del negocio para descubrir de forma natural los **Bounded Contexts**.

---

## 1. Descubrimiento de Agregados (Límites de Consistencia Local)

| Agregado | Invariante Transaccional que Protege | Eventos que Produce |
| :--- | :--- | :--- |
| `Usuario` / `AutorizacionExcepcional` | Unicidad de credenciales, asignación válida de roles y bitácora inmutable de seguridad. | `UsuarioCreado`, `RolesAsignados`, `SesionIniciada`, `InicioSesionRechazado`, `AutorizacionExcepcionalAprobada` |
| `Sede` / `Cancha` / `Reserva` / `SesionJuego` | Cero solapamientos (*no-overbooking*) por cancha + fecha + bloque horario; control de mantenimientos y cierre condicionado al pago. | `SedeCreada`, `CanchaCreada`, `CanchaHabilitada`, `ReservaCreada`, `ReservaCancelada`, `CheckInRegistrado`, `CanchaOcupada`, `SesionJuegoCerrada`, `CanchaLiberada` |
| `Implemento` / `Prestamo` | `stock_disponible >= 0`, integridad del kardex y trazabilidad de devoluciones/daños. | `ImplementoCreado`, `StockAjustado`, `PrestamoRegistrado`, `StockDescontado`, `ImplementoDevuelto`, `DanoImplementoReportado` |
| `Tarifa` / `Liquidacion` / `SesionCaja` / `Pago` | Vigencias de tarifas sin alterar históricos (*snapshot*), pago completo con caja abierta e inmutabilidad contable. | `TarifaActualizada`, `LiquidacionConsolidadaCreada`, `PagoAprobado`, `PagoRechazado`, `SesionCajaAbierta`, `MovimientoCajaRegistrado`, `ComprobanteEmitido`, `SesionCajaCerrada` |

---

## 2. Evidencia de Cambio de Lenguaje Ubicuo

El principal indicador en DDD para trazar la frontera entre dos **Bounded Contexts** es cuando un mismo término del negocio adquiere significados y atributos distintos según quién lo usa:

- **"Sesión":**
  - En **Identity**: sesión autenticada (token JWT RS256, roles, auditoría de acceso).
  - En **Courts**: `SesionJuego` (ocupación física y temporal de una cancha, horas reales de entrada/salida).
  - En **Equipment**: solo un identificador externo `sesion_juego_id` (UUID) al cual se atan préstamos de bodega.
  - En **Billing**: tiene dos conceptos propios: la unidad de cobro consolidado (`sesion_juego_id`) y la `SesionCaja` (turno contable de un operador con saldo inicial y arqueo).
- **"Tarifa":**
  - En **Equipment**: solo un código referencial asociado al implemento.
  - En **Billing**: entidad financiera con vigencias temporales, franja diurna/nocturna y valor de reposición.

---

## 3. Subdominios y Bounded Contexts Resultantes

| Bounded Context | Clasificación DDD | Frontera de Responsabilidad |
| :--- | :--- | :--- |
| **Identity** | *Generic Subdomain* | Identidad digital, credenciales, roles (`ADMINISTRADOR`, `OPERADOR`, `CLIENTE`), emisión JWT RS256, auditoría de seguridad y autorizaciones excepcionales. |
| **Courts (Canchas y Partidos)** | *Core Domain* | Diferenciador operativo del complejo: sedes, canchas F5/F7/F8/F11, mantenimientos, motor de disponibilidad sin *overbooking*, reservas y ejecución real del partido. |
| **Equipment (Implementos)** | *Supporting Subdomain* | Catálogo y existencias en tiempo real de artículos futbolísticos, kardex de inventario, préstamos vinculados por UUID y reporte de daños/pérdidas. |
| **Billing (Facturación y Caja)** | *Core / Supporting Domain* | Vigencias de tarifas, consolidación de liquidaciones con *snapshot* inmutable, apertura y arqueo de caja, pagos completos y comprobantes contables. |
