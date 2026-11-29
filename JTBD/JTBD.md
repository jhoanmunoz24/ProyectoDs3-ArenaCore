# Jobs To Be Done (JTBD) — ArenaCore

En el proceso **SEED(S)** (*Microservices: Up and Running*, Cap. 3), antes de diseñar servicios o endpoints se identifican los **actores** y los **Jobs To Be Done (JTBD)**: el progreso o resultado que cada actor "contrata" al sistema para lograr, independientemente de la implementación técnica.

> **Corrección metodológica aplicada:** En el documento original, JTBD y Job Stories estaban fusionados en una única tabla. Aquí se separan formalmente: los **JTBD** capturan la necesidad estratégica de alto nivel por actor (funcional, emocional y social), y de ellos se derivan las **Job Stories** individuales en [JobStories/](../JobStories/README.md). Además, se incorpora al actor **Cliente / Capitán de Equipo**, que existía en la sección de actores pero carecía de JTBD propio.

---

## Catálogo de Jobs To Be Done

| ID | Actor | Job To Be Done (Trabajo a Realizar) | Dimensión Funcional | Dimensión Emocional / Social | Job Stories Derivadas |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **JTBD-01** | Recepcionista / Operador | Garantizar la asignación ágil y libre de conflictos de las canchas sintéticas del complejo. | Consultar disponibilidad por fecha/franja y registrar reservas o ingresos directos (*check-in*) sin solapamientos. | Evitar el estrés y las discusiones con equipos por doble reserva (*overbooking*). | [JS-01](../JobStories/JS-01-consultar-disponibilidad-y-registrar-ingreso.md) |
| **JTBD-02** | Recepcionista / Operador | Mantener control estricto de los implementos deportivos prestados durante cada partido. | Vincular entregas de balones, petos, guantes y conos a una sesión activa y descontar el inventario disponible en tiempo real. | Sentir tranquilidad de que no se extraviarán artículos ni se olvidará cobrarlos al final del turno. | [JS-02](../JobStories/JS-02-asociar-prestamo-de-implementos-a-sesion-activa.md) |
| **JTBD-03** | Recepcionista / Operador | Consolidar en una sola cuenta todos los consumos del partido al finalizar el turno. | Verificar el estado físico de los implementos devueltos (bueno, dañado, perdido) y calcular en una única liquidación cancha + accesorios + penalidades. | Atender rápido a los capitanes en horas pico y proyectar profesionalismo y transparencia en el cobro. | [JS-03](../JobStories/JS-03-verificar-devolucion-y-liquidar-en-una-sola-cuenta.md) |
| **JTBD-04** | Recepcionista / Operador | Recaudar los pagos con trazabilidad completa y cuadrar la caja al cierre del turno. | Registrar pagos completos (efectivo o transferencia), emitir comprobantes inmutables, liberar la cancha y consultar el arqueo de caja. | Cerrar el turno sin descuadres ni sospechas administrativas. | [JS-04](../JobStories/JS-04-registrar-pago-emitir-recibo-y-cuadrar-caja.md) |
| **JTBD-05** | Administrador | Gobernar la configuración del complejo, el catálogo, los accesos y la política tarifaria sin corromper el historial contable. | Gestionar usuarios/roles, configurar sedes, canchas y stock, actualizar tarifas diurnas/nocturnas con vigencias y supervisar arqueos/excepciones. | Tener control confiable del negocio y certeza de que las cifras históricas no se alteran. | [JS-05](../JobStories/JS-05-actualizar-tarifas-vigentes-sin-alterar-historicos.md) |
| **JTBD-06** | Cliente / Capitán de Equipo | Asegurar una cancha disponible para su equipo con claridad en horario y precio. | Conocer las franjas libres según modalidad (Fútbol 5, 7, 8 u 11) y solicitar la reserva del partido *(vía recepción o canal web)* con comprobante claro. | Tener certeza de que al llegar con su equipo la cancha estará lista y sin cobros sorpresa. | [JS-06](../JobStories/JS-06-cliente-consulta-disponibilidad-y-reserva-cancha.md) |

---

## Trazabilidad SEED(S)

```text
Actores (README.md)
  └──► Jobs To Be Done (JTBD/JTBD.md)
         └──► Job Stories (JobStories/JobStories.md)
                └──► Diagramas de Secuencia (Secuencias/Secuencias.md)
                       └──► Queries & Actions + OAS (QueriesActions/QueriesActions.md)
```
