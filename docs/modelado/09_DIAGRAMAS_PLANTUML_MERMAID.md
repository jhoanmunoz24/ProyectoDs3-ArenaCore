# 09. Diagramas PlantUML y Mermaid — ArenaCore

## 1. Diagrama PlantUML de Arquitectura y Persistencia Aislada

```plantuml
@startuml
title ArenaCore - Arquitectura de 4 Microservicios y Persistencia Aislada
skinparam componentStyle rectangle

actor "Operador / Admin" as User
component "Frontend Web\n(React + TypeScript :5173)" as FE

package "Microservicios Backend (Java 21 + Spring Boot 3.5.14)" {
  component "Identity Service\n(:8081)" as ID
  component "Courts Service\n(:8080)" as CS
  component "Equipment Service\n(:8082)" as EQ
  component "Billing Service\n(:8083)" as BS
}

database "db_identity\n(PostgreSQL 16 :55431)" as DB_ID
database "db_courts\n(PostgreSQL 16 :55432)" as DB_CS
database "db_equipment\n(PostgreSQL 16 :55433)" as DB_EQ
database "db_billing\n(PostgreSQL 16 :55434)" as DB_BS

User --> FE
FE --> ID : REST / Login
FE --> CS : REST + JWT
FE --> EQ : REST + JWT
FE --> BS : REST + JWT

CS ..> ID : JWKS
EQ ..> ID : JWKS
BS ..> ID : JWKS

CS --> EQ : REST / Cargos Sesión
CS --> BS : REST + Idempotency-Key

ID --> DB_ID : Flyway + JPA
CS --> DB_CS : Flyway + JPA
EQ --> DB_EQ : Flyway + JPA
BS --> DB_BS : Flyway + JPA
@enduml
```

---

## 2. Diagrama Mermaid del Context Map y Dependencias

```mermaid
flowchart LR
    FE["Frontend Web\nReact + TypeScript (:5173)"]

    ID["identity-service (:8081)"]
    CS["courts-service (:8080)"]
    EQ["equipment-service (:8082)"]
    BS["billing-service (:8083)"]

    DB1[("db_identity\n:55431")]
    DB2[("db_courts\n:55432")]
    DB3[("db_equipment\n:55433")]
    DB4[("db_billing\n:55434")]

    FE --> ID
    FE --> CS
    FE --> EQ
    FE --> BS

    CS -.->|JWKS| ID
    EQ -.->|JWKS| ID
    BS -.->|JWKS| ID

    CS -->|Cargos sesión| EQ
    CS -->|Liquidación / Estado PAGADA| BS

    ID --> DB1
    CS --> DB2
    EQ --> DB3
    BS --> DB4
```

> Los diagramas de secuencia detallados (JS-01 a JS-05 y flujo consolidado) se encuentran en [Secuencias/Secuencias.md](../../Secuencias/Secuencias.md) y el Context Map PlantUML en [EventStorming/context_map.puml](../../EventStorming/context_map.puml).
