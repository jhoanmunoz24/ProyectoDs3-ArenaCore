# Architecture Decision Records (ADRs) — ArenaCore

Siguiendo la metodología de **_Microservices: Up and Running_** (Cap. 1), toda decisión arquitectónica significativa se registra en un **ADR** individual que documenta el **Contexto**, la **Decisión**, las **Alternativas consideradas** y las **Consecuencias** (tanto beneficios como *trade-offs*).

| ID | Título | Estado | Referencia Metodológica |
| :--- | :--- | :--- | :--- |
| [ADR-001](ADR-001-cuatro-microservicios.md) | Dividir el sistema en exactamente 4 microservicios | Aceptado | Cap. 1, 2 y 4 (DDD, *Universal Sizing Formula*) |
| [ADR-002](ADR-002-database-per-service.md) | Patrón Database-per-Service con PostgreSQL 16 | Aceptado | Cap. 4 y 5 (Aislamiento de datos) |
| [ADR-003](ADR-003-comunicacion-rest-sincrona.md) | Comunicación REST síncrona entre microservicios en el MVP | Aceptado | Cap. 3 y 5 (Integración y *trade-offs*) |
| [ADR-004](ADR-004-seguridad-jwt-rs256-jwks.md) | Seguridad descentralizada con JWT RS256 y JWKS | Aceptado | Cap. 4 (Open Host Service) |
| [ADR-005](ADR-005-idempotency-key.md) | Uso obligatorio de `Idempotency-Key` en operaciones críticas | Aceptado | Cap. 5 (Confiabilidad ante reintentos) |
| [ADR-006](ADR-006-sin-transacciones-jdbc-en-llamadas-http.md) | Prohibir transacciones JDBC abiertas durante llamadas HTTP remotas | Aceptado | Cap. 5 (Consistencia y resiliencia) |
| [ADR-007](ADR-007-alcance-mvp-sin-kafka-redis-gateway.md) | Omitir Kafka, Redis y API Gateway complejo en el MVP | Aceptado | Cap. 1 y 8 (Simplicidad y entorno local) |
| [ADR-008](ADR-008-consolidacion-liquidacion-billing.md) | Consolidar la liquidación de cancha e implementos en `billing-service` | Aceptado | Cap. 4 y 5 (*Data Embedding* / Snapshot) |
| [ADR-009](ADR-009-developer-workspace-y-excepcion-stack-homogeneo.md) | Estándar de Developer Workspace (Cap. 8) y excepción controlada al Guideline 3 | Aceptado | Cap. 8 (10 Workspace Guidelines / *Rule of Twos*) |
