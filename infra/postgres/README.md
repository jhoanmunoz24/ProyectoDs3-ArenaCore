# Infraestructura Local de Persistencia (PostgreSQL 16 + Flyway) — ArenaCore

Este directorio documenta la configuración local de bases de datos de ArenaCore en cumplimiento de los **Guidelines 5 y 7** del Capítulo 8 de **_Microservices: Up and Running_** (*Bases de Datos Locales* y *Database Migrations*) y del [ADR-002](../../ADRs/ADR-002-database-per-service.md) (*Database-per-Service*).

---

## 1. Instancias Locales Aisladas (Docker Compose)

| Microservicio | Base de Datos | Puerto Host → Contenedor | Migraciones Flyway | Usuario App / Migración (RNF-02) |
| :--- | :--- | :--- | :--- | :--- |
| `identity-service` | `db_identity` | `55431:5432` | `V1` – `V3` | `identity_app` / `identity_flyway` |
| `courts-service` | `db_courts` | `55432:5432` | `V1` – `V4` | `courts_app` / `courts_flyway` |
| `equipment-service` | `db_equipment` | `55433:5432` | `V1` – `V3` | `equipment_app` / `equipment_flyway` |
| `billing-service` | `db_billing` | `55434:5432` | `V1` – `V4` | `billing_app` / `billing_flyway` |

> **Regla estricta (RNF-03):** Ningún microservicio tiene credenciales ni permisos de red para conectarse a la base de datos de otro servicio. Están prohibidos los `JOIN`s entre esquemas.

---

## 2. Ejemplo de Definición en Docker Compose (`postgres-stack.yml`)

```yaml
services:
  db-identity:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: db_identity
      POSTGRES_USER: ${IDENTITY_DB_ADMIN_USER:-identity_flyway}
      POSTGRES_PASSWORD: ${IDENTITY_DB_ADMIN_PASSWORD:-dev_pass}
    ports:
      - "55431:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${IDENTITY_DB_ADMIN_USER:-identity_flyway} -d db_identity"]
      interval: 5s
      timeout: 5s
      retries: 10

  db-courts:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: db_courts
      POSTGRES_USER: ${COURTS_DB_ADMIN_USER:-courts_flyway}
      POSTGRES_PASSWORD: ${COURTS_DB_ADMIN_PASSWORD:-dev_pass}
    ports:
      - "55432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${COURTS_DB_ADMIN_USER:-courts_flyway} -d db_courts"]
      interval: 5s
      timeout: 5s
      retries: 10

  db-equipment:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: db_equipment
      POSTGRES_USER: ${EQUIPMENT_DB_ADMIN_USER:-equipment_flyway}
      POSTGRES_PASSWORD: ${EQUIPMENT_DB_ADMIN_PASSWORD:-dev_pass}
    ports:
      - "55433:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${EQUIPMENT_DB_ADMIN_USER:-equipment_flyway} -d db_equipment"]
      interval: 5s
      timeout: 5s
      retries: 10

  db-billing:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: db_billing
      POSTGRES_USER: ${BILLING_DB_ADMIN_USER:-billing_flyway}
      POSTGRES_PASSWORD: ${BILLING_DB_ADMIN_PASSWORD:-dev_pass}
    ports:
      - "55434:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${BILLING_DB_ADMIN_USER:-billing_flyway} -d db_billing"]
      interval: 5s
      timeout: 5s
      retries: 10
```

---

## 3. Reglas de Migraciones y Transición Local → Cloud (Guidelines 5 y 7)

1. **Orden estricto por versión/fecha:** Todo cambio de esquema se escribe como script Flyway (`V{n}__descripcion.sql`) y nunca se modifica un script ya aplicado.
2. **Schema + Sample Data por entorno:**
   - `classpath:db/migration` → se ejecuta en todos los entornos (`dev`, `test`, `prod`).
   - `classpath:db/seed` → datos semilla de prueba (sede demo, canchas F5/F7/F8/F11, implementos y tarifas iniciales) que **solo** corren cuando `SPRING_PROFILES_ACTIVE=dev` o `test`.
3. **Ejecución automática:** Al iniciar el proyecto con `make start`, cada microservicio espera el `healthcheck` de su base PostgreSQL y ejecuta sus migraciones Flyway automáticamente.
4. **Transición a Cloud sin cambios de código:** Cambiar de PostgreSQL local en Docker a una instancia gestionada en la nube (AWS RDS / Cloud SQL) se realiza únicamente modificando variables de entorno (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` y credenciales Flyway).
