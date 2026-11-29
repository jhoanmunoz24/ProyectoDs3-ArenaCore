# 11. Diferencias entre Diseño Ideal (Guía) e Implementación MVP — ArenaCore

Este documento registra de forma transparente las diferencias conscientes entre el diseño teórico completo de **_Microservices: Up and Running_** y el alcance del **Primer Avance / MVP** de ArenaCore, junto con las decisiones pendientes para fases posteriores.

---

## 1. Brechas y Excepciones Controladas del MVP

| Tema | Diseño Ideal en la Guía | Implementación MVP en ArenaCore | ADR / Referencia |
| :--- | :--- | :--- | :--- |
| **Stack Heterogéneo (*Rule of Twos*, Cap. 8 Guideline 3)** | Al menos 2 lenguajes y/o 2 motores de BD en producción. | 100% backend en Java 21 + Spring Boot y 100% BDs en PostgreSQL 16 (con React/TS en Frontend). Workspace Docker + `Makefile` agnóstico listo para un 2.º stack en fase 2. | [ADR-009](../../ADRs/ADR-009-developer-workspace-y-excepcion-stack-homogeneo.md) |
| **Comunicación Asíncrona y Sagas (Cap. 5)** | Broker de mensajes (Kafka/RabbitMQ) + Sagas coreografiadas/orquestadas. | Comunicación REST síncrona con `Idempotency-Key` y verificación de estado terminal `PAGADA`. Eventos de dominio ya definidos para migración futura. | [ADR-003](../../ADRs/ADR-003-comunicacion-rest-sincrona.md), [ADR-007](../../ADRs/ADR-007-alcance-mvp-sin-kafka-redis-gateway.md) |
| **API Gateway y Caché Distribuida** | Reverse proxy / API Gateway unificado + Redis. | El Frontend consume directamente los 4 puertos en local y las claves JWKS se cachean en memoria local para reducir huella RAM en Docker Compose. | [ADR-007](../../ADRs/ADR-007-alcance-mvp-sin-kafka-redis-gateway.md) |
| **Nombres de Repositorios GitHub** | Consistencia total bajo `ArenaCore`. | Los repositorios históricos conservan el prefijo `GOLFLOW_BACKEND` y `GOLFLOW_FRONTEND`; la documentación oficial queda unificada bajo **ArenaCore**. | [README.md](../../README.md) |

---

## 2. Decisiones Funcionales Pendientes para Fase 2

| Tema Pendiente | Definición Requerida |
| :--- | :--- |
| **Política de lluvia / fuerza mayor** | Definir si la reprogramación de un partido interrumpido por lluvia fuerte genera saldo a favor (bono de horas) o reembolso en caja. |
| **Torneos relámpago y reservas fijas** | Evaluar bloqueo recurrente de una cancha (ej. todos los martes del mes) en una sola operación. |
| **Pasarela de pagos en línea** | Integración futura con PSE / Wompi para reservas directas del actor Cliente/Capitán desde la web. |
| **Notificaciones** | Envío de comprobantes y recordatorios de partido por correo electrónico o WhatsApp (candidato ideal para 2.º stack en Node.js/Go). |
