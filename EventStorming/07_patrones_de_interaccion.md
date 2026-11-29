# 07. Patrones de Interacción y Context Map — ArenaCore

Una vez seleccionados los 4 microservicios ([06_microservicios_candidatos.md](06_microservicios_candidatos.md)), se definen los **patrones estratégicos de integración DDD** (*Context Map*) y los **patrones de interacción y datos distribuidos** (Clase 5 de *Microservices: Up and Running*).

---

## 1. Relaciones del Context Map (Upstream / Downstream)

El diagrama fuente se encuentra en [context_map.puml](context_map.puml).

| Contexto Consumidor (*Downstream*) | Contexto Proveedor (*Upstream*) | Patrón DDD | Descripción de la Relación |
| :--- | :--- | :--- | :--- |
| `Courts`, `Equipment`, `Billing` | `Identity` | **Open Host Service (OHS)** | `Identity` expone contratos estándar de autenticación y `/.well-known/jwks.json` para validación local de JWT RS256. |
| `Courts` | `Billing` | **Customer - Supplier** | `Courts` solicita liquidaciones consolidadas y consulta estado terminal `PAGADA`; `Billing` diseña contratos REST idempotentes para ello. |
| `Equipment` | `Courts` | **Conformist (por UUID)** | `Equipment` adopta directamente el identificador `sesion_juego_id` definido por `Courts` sin capa anticorrupción compleja. |
| `Courts` | `Equipment` | **Customer - Supplier** | `Courts` consulta los cargos acumulados de alquiler y daños por `sesion_juego_id` antes de invocar la liquidación en `Billing`. |
| `Frontend Web` | Los 4 microservicios | **Conformist** | La interfaz React + TypeScript consume directamente las APIs REST documentadas (OAS). |

---

## 2. Patrones de Interacción Operativos (MVP)

| Patrón | Aplicación en ArenaCore | Beneficio Principal |
| :--- | :--- | :--- |
| **Database-per-Service** | `db_identity`, `db_courts`, `db_equipment`, `db_billing` | Aislamiento total de fallos y evolución independiente de esquemas. |
| **Idempotency-Key Header** | `POST` de reservas, check-in, préstamos, liquidaciones, caja y pagos | Tolerancia a reintentos de red sin duplicación de registros ni cobros. |
| **Local Token Verification** | Validación JWT RS256 con caché de JWKS | Baja latencia y cero dependencia síncrona de `identity-service` por petición. |
| **Local ACID Transaction** | `Pago + Movimiento de Caja + Comprobante` en `billing-service` | Consistencia financiera estricta dentro del dueño del dato. |
| **No-JDBC-Over-HTTP** | Llamadas REST externas fuera de `@Transactional` | Evita agotamiento del pool HikariCP ante latencia de servicios vecinos. |

---

## 3. Conexión con los Patrones de Datos de la Clase 5

| Patrón (Cap. 5) | Estado en ArenaCore | Detalle y Evolución |
| :--- | :--- | :--- |
| **Data Embedding** | **Aplicado** | Al liquidar, `billing-service` embebe un *snapshot* inmutable de tarifas y cargos en `detalles_liquidacion`, garantizando independencia histórica. |
| **Sagas** | **Orquestación síncrona en MVP; Saga asíncrona en Fase 2** | El flujo `Devolución → Liquidación → Pago → Cierre` se coordina de forma síncrona idempotente en el MVP (ADR-003, ADR-007) y puede migrar a Saga sobre broker usando los eventos de [01_eventos.md](01_eventos.md). |
| **Event Sourcing** | **No aplicado (auditoría *append-only*)** | Se usa persistencia relacional + tablas inmutables (`auditoria_seguridad`, `eventos_sesion_juego`, `movimientos_inventario`, `movimientos_caja`). |
| **CQRS** | **Separación lógica en APIs** | Separación explícita en [Queries y Actions](../QueriesActions/QueriesActions.md); escalable a réplicas de lectura si la demanda analítica crece. |
