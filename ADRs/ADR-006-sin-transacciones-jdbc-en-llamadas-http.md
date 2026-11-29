# ADR-006: Prohibir transacciones JDBC abiertas durante llamadas HTTP remotas

- **Estado:** Aceptado
- **Fecha:** 2026-11-26

## Contexto
Durante la liquidación consolidada y el cierre de sesión, `courts-service` realiza llamadas HTTP síncronas hacia `equipment-service` y `billing-service`. Si dichas llamadas se ejecutan dentro de un método anotado con `@Transactional`, la conexión JDBC y posibles bloqueos de fila permanecen retenidos mientras se espera la respuesta de red.

## Decisión
**Ningún microservicio debe mantener transacciones locales de base de datos abiertas ni bloqueos de fila durante llamadas HTTP remotas** (RNF-04, HT-05). Las operaciones de lectura/escritura local se encapsulan en transacciones cortas separadas antes y después de la comunicación de red.

## Alternativas Consideradas
- **Transacciones distribuidas (2PC / XA) o `@Transactional` envolviendo llamadas REST:** Descartadas por degradación severa de concurrencia, riesgo de *deadlocks* y agotamiento del pool HikariCP.

## Consecuencias
- **Positivas:** Protege el pool de conexiones HikariCP frente a latencia de servicios vecinos y mantiene alta disponibilidad bajo carga.
- **Negativas / Trade-offs:** La coordinación entre pasos se apoya en idempotencia (ADR-005) y validaciones explícitas de estado terminal (`PAGADA`) en lugar de atomicidad distribuida.
