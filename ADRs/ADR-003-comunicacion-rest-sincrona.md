# ADR-003: Comunicación REST síncrona entre microservicios en el MVP

- **Estado:** Aceptado
- **Fecha:** 2026-11-26

## Contexto
Flujos como la liquidación consolidada (`courts-service` → `equipment-service` → `billing-service`) y el cierre de sesión (`courts-service` → `billing-service`) requieren respuesta inmediata en recepción mientras el capitán espera en caja.

## Decisión
Adoptar **comunicación HTTP/REST síncrona** con contratos JSON/OpenAPI y cabeceras `Idempotency-Key` para la primera versión (MVP), protegiendo las rutas internas (`/internal/v1/*`) con el rol técnico `SERVICE_INTERNAL`.

## Alternativas Consideradas
- **Mensajería asíncrona con broker (Kafka/RabbitMQ) y Sagas coreografiadas desde el día 1:** Descartada para el MVP por complejidad operativa y huella de memoria en desarrollo local (ver ADR-007).

## Consecuencias
- **Positivas:** Simplifica la depuración, trazabilidad y respuesta inmediata en la interfaz de recepción.
- **Negativas / Trade-offs:** Acoplamiento temporal en el momento de liquidar y cerrar; exige configurar timeouts explícitos, reintentos controlados e idempotencia. En fase 2 se podrá evolucionar hacia Sagas/eventos asíncronos reutilizando los Eventos de Dominio ya definidos.
