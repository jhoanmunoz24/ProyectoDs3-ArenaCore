# Modelado Técnico Completo y Reglas de Negocio — ArenaCore

Este documento consolida las **Reglas de Negocio confirmadas** de ArenaCore y sirve como síntesis ejecutiva de los documentos numerados `01` a `11` de `docs/modelado/`.

---

## 1. Reglas de Negocio Confirmadas

| Tema | Regla de Negocio Confirmada para ArenaCore |
| :--- | :--- |
| **Horario de operación** | `07:00` a `23:00` (lunes a domingo), zona horaria `America/Bogota`. |
| **Moneda** | Pesos colombianos (`COP`). |
| **Tipos de cancha** | `FUTBOL_5` (10 jugadores), `FUTBOL_7` (14 jugadores), `FUTBOL_8` (16 jugadores) y `FUTBOL_11` (22 jugadores). |
| **Unidad mínima de reserva** | Bloques de 60 minutos (1 hora) en punto. No se fraccionan reservas en menos de 1 hora; se permiten reservas continuas de 2 o 3 horas. |
| **Tiempo de gracia** | 10 minutos de cortesía al finalizar el partido para desalojar la cancha. Superados los 10 minutos sin entrega (si no hay reserva siguiente), se liquida 1 hora adicional. |
| **Franja Diurna vs. Nocturna** | **Franja Diurna:** `07:00` a `17:59`. **Franja Nocturna** (recargo por iluminación artificial): `18:00` a `23:00`. |
| **Tarifas referenciales** | **Fútbol 5:** `$80.000/h` diurna, `$110.000/h` nocturna.<br>**Fútbol 7:** `$105.000/h` diurna, `$140.000/h` nocturna.<br>**Fútbol 8:** `$130.000/h` diurna, `$170.000/h` nocturna.<br>**Fútbol 11:** `$200.000/h` diurna, `$260.000/h` nocturna. |
| **Alquiler de implementos** | **Balón profesional #5:** `$10.000` por partido.<br>**Juego de 10 petos:** `$8.000` por partido.<br>**Par de guantes de arquero o kit de entrenamiento:** `$7.000` por partido. |
| **Penalidad por daño/pérdida** | Si un implemento no se devuelve o sufre daño grave documentado en `equipment-service`, se agrega el valor de reposición parametrizado en `billing-service`. |
| **Prevención de Overbooking** | Restricción única en PostgreSQL (índice compuesto por `cancha_id`, `fecha` y `bloque_horario` en estado `ACTIVA` o `CONFIRMADA`). |
| **Política de cancelación** | Cancelación con más de 4 horas de anticipación: sin penalidad (100% reembolsable o liberada). Con menos de 4 horas: cargo administrativo del 30% o retención de anticipo (salvo autorización excepcional). |
| **Pago y cierre de turno** | Solo se aceptan pagos completos para liquidaciones finales (se admite abono previo al reservar, pero el cierre exige saldo `$0`). `courts-service` solo cierra la sesión cuando `billing-service` confirma estado `PAGADA`. |
| **Sesión de caja** | Un operador debe tener una sesión de caja abierta para registrar recaudos en efectivo. Cerrar caja no cancela reservas futuras ni cierra partidos en curso. |

---

## 2. Resumen de la Topología Técnica
- **4 Microservicios:** `identity-service` (`:8081`), `courts-service` (`:8080`), `equipment-service` (`:8082`), `billing-service` (`:8083`).
- **4 Bases de Datos PostgreSQL 16:** `db_identity` (`:55431`), `db_courts` (`:55432`), `db_equipment` (`:55433`), `db_billing` (`:55434`).
- **Frontend:** React + TypeScript (Vite, `:5173`).
- **Garantías clave:** JWT RS256 + JWKS local, `Idempotency-Key`, transacciones locales ACID sin bloqueos JDBC sobre HTTP y *snapshot* inmutable de tarifas en `detalles_liquidacion`.
