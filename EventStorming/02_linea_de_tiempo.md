# 02. Línea de Tiempo y Pivotal Events — ArenaCore

Una vez descubiertos los eventos en [01_eventos.md](01_eventos.md), se ordenan cronológicamente de izquierda a derecha para visualizar el flujo completo del negocio e identificar los **Pivotal Events** (eventos pivote que marcan transiciones críticas de responsabilidad en el negocio).

---

## Línea de Tiempo Continua del Negocio

```text
[1. PREPARACIÓN DEL COMPLEJO]
  UsuarioCreado ──► RolesAsignados ──► SedeCreada ──► CanchaCreada ──► CanchaHabilitada
       ──► ImplementoCreado ──► StockAjustado ──► TarifaActualizada

[2. APERTURA DE OPERACIÓN]
  ★ SesionIniciada (o InicioSesionRechazado) ──► SesionCajaAbierta

[3. RESERVA, CHECK-IN Y PRÉSTAMO]
  ReservaCreada ──► (alt: AutorizacionExcepcionalAprobada ──► ReservaCancelada)
       ──► CheckInRegistrado ──► ★ CanchaOcupada
       ──► PrestamoRegistrado ──► StockDescontado

[4. RETORNO, LIQUIDACIÓN Y RECAUDO]
  ★ ImplementoDevuelto ──► (alt: DanoImplementoReportado)
       ──► LiquidacionConsolidadaCreada
       ──► ★ PagoAprobado (o PagoRechazado)
       ──► MovimientoCajaRegistrado ──► ComprobanteEmitido

[5. CIERRE DE PARTIDO Y JORNADA]
  SesionJuegoCerrada ──► CanchaLiberada ──► SesionCajaCerrada
```

---

## Pivotal Events Identificados

Los **4 Pivotal Events** (marcados con `★`) separan de forma natural las grandes etapas del ciclo operativo:

| # | Pivotal Event | Cambio de Fase que Marca en el Negocio |
| :--- | :--- | :--- |
| 1 | **`SesionIniciada`** | Transición desde acceso anónimo hacia una operación autenticada y gobernada por roles. |
| 2 | **`CanchaOcupada`** | Compromiso físico y temporal del espacio deportivo; a partir de aquí el partido está en curso y pueden asociarse implementos. |
| 3 | **`ImplementoDevuelto`** | Cierre del ciclo de custodia física del inventario deportivo; habilita el cálculo definitivo de cargos y penalidades. |
| 4 | **`PagoAprobado`** | Cumplimiento de la obligación financiera; desbloquea la liberación definitiva de la cancha y el cierre contable. |
