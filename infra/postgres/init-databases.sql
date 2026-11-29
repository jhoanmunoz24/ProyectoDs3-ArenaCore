-- ============================================================================
-- ArenaCore — Script de Inicialización de Bases de Datos y Roles (PostgreSQL 16)
-- Cumple ADR-002 (Database-per-Service) y RNF-02 (Credenciales separadas App vs Flyway)
-- ============================================================================

-- 1. Roles de migración (Flyway) y roles de aplicación (privilegios mínimos)
CREATE ROLE identity_flyway  WITH LOGIN PASSWORD 'identity_flyway_dev';
CREATE ROLE identity_app     WITH LOGIN PASSWORD 'identity_app_dev';

CREATE ROLE courts_flyway    WITH LOGIN PASSWORD 'courts_flyway_dev';
CREATE ROLE courts_app       WITH LOGIN PASSWORD 'courts_app_dev';

CREATE ROLE equipment_flyway WITH LOGIN PASSWORD 'equipment_flyway_dev';
CREATE ROLE equipment_app    WITH LOGIN PASSWORD 'equipment_app_dev';

CREATE ROLE billing_flyway   WITH LOGIN PASSWORD 'billing_flyway_dev';
CREATE ROLE billing_app      WITH LOGIN PASSWORD 'billing_app_dev';

-- 2. Cuatro bases de datos aisladas (una por microservicio)
CREATE DATABASE db_identity  OWNER identity_flyway;
CREATE DATABASE db_courts    OWNER courts_flyway;
CREATE DATABASE db_equipment OWNER equipment_flyway;
CREATE DATABASE db_billing   OWNER billing_flyway;

-- 3. Permisos de conexión exclusivos por microservicio (prohibido acceso cruzado - RNF-03)
REVOKE ALL ON DATABASE db_identity  FROM PUBLIC;
REVOKE ALL ON DATABASE db_courts    FROM PUBLIC;
REVOKE ALL ON DATABASE db_equipment FROM PUBLIC;
REVOKE ALL ON DATABASE db_billing   FROM PUBLIC;

GRANT CONNECT ON DATABASE db_identity  TO identity_flyway,  identity_app;
GRANT CONNECT ON DATABASE db_courts    TO courts_flyway,    courts_app;
GRANT CONNECT ON DATABASE db_equipment TO equipment_flyway, equipment_app;
GRANT CONNECT ON DATABASE db_billing   TO billing_flyway,   billing_app;
