# 03. Comandos, Actores, Políticas y Read Models — ArenaCore

Sobre la línea de tiempo definida en [02_linea_de_tiempo.md](02_linea_de_tiempo.md) se añaden los artefactos del *Process-Level Event Storming*:
- **Read Model (Verde):** Información que consulta el actor antes de decidir.
- **Actor (Amarillo):** Persona o rol que dispara el comando.
- **Comando (Azul):** Intención en imperativo que solicita un cambio de estado.
- **Política / Regla de Negocio (Lila):** Invariante o reacción que debe cumplirse (`Siempre que X, entonces Y`).

---

## Matriz Causal del Dominio

| Fase | Read Model (Verde) | Actor (Amarillo) | Comando (Azul) | Política / Regla de Negocio (Lila) | Evento(s) Resultante(s) (Naranja) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Acceso | Formulario de Login | Operador / Admin / Cliente | `AutenticarUsuario` | Validar hash BCrypt y estado activo; emitir token firmado con clave asimétrica. | `SesionIniciada` / `InicioSesionRechazado` |
| Configuración | Catálogo de sedes y canchas | Administrador | `CrearSede` / `CrearCancha` | Definir tipo (`FUTBOL_5/7/8/11`), capacidad e iluminación. | `SedeCreada`, `CanchaCreada`, `CanchaHabilitada` |
| Agenda | Grilla horaria por fecha | Operador / Cliente | `CrearReserva` / `RegistrarCheckIn` | Bloques mínimos de 60 min en punto; prohibido solapar `cancha + fecha + bloque` en estado `ACTIVA`/`CONFIRMADA`. | `ReservaCreada`, `CheckInRegistrado`, `CanchaOcupada` |
| Cancelación | Detalle de reserva | Operador / Administrador | `CancelarReserva` / `AprobarAutorizacionExcepcional` | `> 4h` sin penalidad; `< 4h` cargo del 30% salvo autorización administrativa auditada. | `AutorizacionExcepcionalAprobada`, `ReservaCancelada` |
| Inventario | Stock disponible en bodega | Operador | `RegistrarPrestamo` | Exigir sesión activa y `stock_disponible >= cantidad`; registrar salida en kardex. | `PrestamoRegistrado`, `StockDescontado` |
| Retorno | Préstamos activos de la sesión | Operador | `RegistrarDevolucion` | Reingresar al stock lo devuelto en estado `BUENO`; si hay daño o pérdida, marcar novedad para cargo de reposición. | `ImplementoDevuelto`, `DanoImplementoReportado` |
| Tarifas | Tarifas vigentes | Administrador | `ActualizarTarifa` | Cerrar vigencia anterior e insertar nueva vigencia sin modificar liquidaciones históricas. | `TarifaActualizada` |
| Liquidación | Resumen de sesión y cargos | Operador | `SolicitarLiquidacion` | Aplicar franja diurna (`07:00–17:59`) vs nocturna (`18:00–23:00`) + 10 min de gracia + alquileres/daños; guardar *snapshot* inmutable. | `LiquidacionConsolidadaCreada` |
| Caja y Pago | Liquidación `PENDIENTE` y estado de caja | Operador | `AbrirSesionCaja` / `ResolverPago` | Exigir sesión de caja `ABIERTA` y pago completo (saldo `$0`); registrar pago, movimiento y comprobante atómicamente. | `SesionCajaAbierta`, `PagoAprobado` (o `PagoRechazado`), `MovimientoCajaRegistrado`, `ComprobanteEmitido` |
| Cierre | Estado de liquidación y arqueo | Operador | `CerrarSesionJuego` / `CerrarSesionCaja` | Solo cerrar partido y liberar cancha si liquidación está en estado terminal `PAGADA`. Cerrar caja no cancela partidos en curso. | `SesionJuegoCerrada`, `CanchaLiberada`, `SesionCajaCerrada` |
