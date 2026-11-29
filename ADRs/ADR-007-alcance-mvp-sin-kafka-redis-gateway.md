# ADR-007: Omitir Kafka, Redis y API Gateway complejo en el MVP

- **Estado:** Aceptado
- **Fecha:** 2026-11-26

## Contexto
El proyecto se desarrolla y evalúa en máquinas locales de desarrollo mediante Docker Compose (Cap. 8 — *Developer Workspace*). Incorporar infraestructura adicional (Apache Kafka + Zookeeper/KRaft, Redis, API Gateway complejo) incrementaría significativamente el consumo de RAM y el tiempo de arranque inicial (*meta: setup en menos de 1 hora*).

## Decisión
Omitir Kafka, Redis y un API Gateway complejo en la primera versión (MVP). El Frontend se comunica directamente con los 4 microservicios documentados, la caché de claves JWKS reside en memoria local de cada servicio y la integración se realiza vía REST síncrono idempotente.

## Alternativas Consideradas
- **Desplegar Kafka + Redis + Spring Cloud Gateway/Traefik desde el Sprint 1:** Descartada para el primer avance para priorizar la entrega funcional de los 4 dominios sin sobrecargar los equipos locales.

## Consecuencias
- **Positivas:** Reduce la huella de memoria en Docker Compose, acelera el ciclo de desarrollo local y simplifica el diagnóstico de errores.
- **Negativas / Trade-offs:** El Frontend conoce las URLs base de los 4 servicios (configurables vía variables de entorno). En una fase posterior puede añadirse un reverse proxy/gateway (ej. Traefik) y un broker de eventos sin alterar las fronteras de dominio.
