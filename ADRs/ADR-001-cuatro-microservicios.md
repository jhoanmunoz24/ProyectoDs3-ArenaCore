# ADR-001: Dividir el sistema en exactamente 4 microservicios

- **Estado:** Aceptado
- **Fecha:** 2026-11-26
- **Relacionado con:** [EventStorming/](../EventStorming/README.md) y [06_microservicios_candidatos.md](../EventStorming/06_microservicios_candidatos.md)

## Contexto
Durante el taller de *Big Picture Event Storming* y análisis DDD se descubrieron 4 fronteras semánticas naturales (*Bounded Contexts*) con invariantes transaccionales y ciclos de vida distintos: Identidad (`Identity`), Canchas y Partidos (`Courts`), Implementos Deportivos (`Equipment`) y Facturación y Caja (`Billing`). El equipo está conformado por 4 desarrolladores en un contexto académico que exige autonomía, baja fricción de coordinación y despliegue local reproducible.

## Decisión
Materializar los 4 Bounded Contexts descubiertos en exactamente **4 microservicios independientes**:
1. `identity-service` (puerto `8081`)
2. `courts-service` (puerto `8080`)
3. `equipment-service` (puerto `8082`)
4. `billing-service` (puerto `8083`)

Esta decisión se fundamenta en la **Universal Sizing Formula** y **Team Topologies** (Cap. 2 y 4 de *Microservices: Up and Running*), asignando propiedad clara por servicio al equipo de 4 personas.

## Alternativas Consideradas
- **Monolito modular:** Rechazado por acoplar el ciclo contable inmutable con la operación de agenda e inventario y por no cumplir el propósito de aprendizaje de sistemas distribuidos.
- **2 microservicios (Identity + Operación/Caja):** Rechazado porque crea un mini-monolito acoplado donde cambios de tarifas o stock impactan las reservas de canchas.
- **7+ nano-servicios:** Rechazado por generar sobrecarga operativa, transacciones distribuidas innecesarias y alto costo de coordinación para 4 desarrolladores.

## Consecuencias
- **Positivas:** Separación clara de ciclos de vida (seguridad, agenda física, inventario y contabilidad), reducción de costos de coordinación y aislamiento de fallos (ej. una falla en `equipment-service` no detiene las reservas en `courts-service`).
- **Negativas / Trade-offs:** Introduce llamadas de red entre servicios para liquidación y cierre de sesión, requiriendo manejo explícito de timeouts, idempotencia y contratos versionados.
