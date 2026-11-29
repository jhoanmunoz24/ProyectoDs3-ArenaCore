# 06. Modelo de Arquitectura de Microservicios — ArenaCore

ArenaCore estructura el dominio del complejo futbolístico en **cuatro (4) microservicios independientes**, surgidos del proceso *bottom-up* de [Event Storming y *Universal Sizing Formula*](../../EventStorming/06_microservicios_candidatos.md) y formalizados en [ADR-001](../../ADRs/ADR-001-cuatro-microservicios.md).

---

## 1. Vista de Componentes y Puertos

| Componente | Tecnología y Puerto | Responsabilidad y Dominio |
| :--- | :--- | :--- |
| **Frontend Web** | React + TypeScript (Vite); puerto `5173` | Interfaz gráfica de agenda de canchas, registro de préstamos, liquidación, caja y panel administrativo. |
| **Identity Service** (`identity-service`) | Java 21, Spring Boot 3.5.14; puerto `8081` | Gestión de usuarios, roles, credenciales, autorizaciones excepcionales, emisión de JWT RS256 y publicación de claves públicas JWKS. |
| **Courts Service** (`courts-service`) | Java 21, Spring Boot 3.5.14; puerto `8080` | Configuración de sedes y canchas sintéticas, disponibilidad horaria, reservas, *check-in*, control de ocupación y coordinación de cierre de partido. |
| **Equipment Service** (`equipment-service`) | Java 21, Spring Boot 3.5.14; puerto `8082` | Catálogo de implementos futbolísticos, control de stock en tiempo real, préstamos vinculados al UUID de la sesión de cancha, devoluciones y novedades. |
| **Billing Service** (`billing-service`) | Java 21, Spring Boot 3.5.14; puerto `8083` | Motor de tarifas (diurna/nocturna e implementos), consolidación de liquidaciones, pagos, sesiones de caja, movimientos y comprobantes. |
| **Persistencia (4 BDs)** | PostgreSQL 16 + Flyway; puertos `55431–55434` | Cuatro bases de datos aisladas: `db_identity`, `db_courts`, `db_equipment` y `db_billing`. |

---

## 2. Principios de Seguridad e Integridad

- **Autenticación descentralizada (JWKS):** `identity-service` firma JWT con RS256 y expone claves públicas en `/.well-known/jwks.json`; los demás servicios validan localmente (ADR-004).
- **RBAC en backend:** Validación de `ROLE_ADMINISTRADOR`, `ROLE_OPERADOR` y `ROLE_CLIENTE` en Spring Security en cada microservicio.
- **Aislamiento de rutas internas:** Las rutas `/internal/v1/*` exigen el claim técnico `SERVICE_INTERNAL` para impedir invocaciones directas desde navegadores.
- **Inmutabilidad financiera y de auditoría:** *Snapshot* de tarifas en `detalles_liquidacion` y tablas *append-only* para movimientos y auditoría.
- **Integridad en motor de BD:** Unicidad en claves idempotentes y exclusión de solapamiento de horarios en PostgreSQL.
