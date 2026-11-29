# 08. Comunicación y Contratos REST — ArenaCore

Este documento detalla la matriz de comunicación entre los componentes de ArenaCore. El catálogo exhaustivo de endpoints y el ejemplo OpenAPI (OAS) se encuentran en [QueriesActions.md](../../QueriesActions/QueriesActions.md).

---

## 1. Vista Lógica de Comunicación

| Origen | Destino | Protocolo / Patrón | Propósito |
| :--- | :--- | :--- | :--- |
| Frontend Web | `identity-service` | REST + JSON | Autenticación (`login`), obtención de perfil y administración de usuarios/roles. |
| Frontend Web | `courts-service` | REST + JWT Bearer | Consulta de grilla horaria, creación de reservas, *check-in*, solicitud de liquidación y cierre. |
| Frontend Web | `equipment-service` | REST + JWT Bearer | Consulta de stock de implementos, registro de préstamos y devoluciones. |
| Frontend Web | `billing-service` | REST + JWT Bearer | Apertura/cierre de caja, consulta de liquidaciones, registro de pagos y descarga de comprobantes. |
| `courts-service` | `equipment-service` | REST + `SERVICE_INTERNAL` + UUID | Consultar cargos de préstamos y penalidades de una sesión antes de liquidar. |
| `courts-service` | `billing-service` | REST + `SERVICE_INTERNAL` + `Idempotency-Key` | Solicitar liquidación consolidada y verificar estado terminal `PAGADA` antes de liberar cancha. |
| `equipment-service` | `billing-service` | REST + `SERVICE_INTERNAL` + `Idempotency-Key` | Reportar cargos por alquiler de implementos o penalidades por daño vinculados a la sesión. |
| `courts` / `equipment` / `billing` | `identity-service` | HTTP/HTTPS `GET` JWKS | Obtener claves públicas (`/.well-known/jwks.json`) para validar localmente firmas JWT RS256. |

---

## 2. Reglas de Contratos y Resiliencia
1. **Versionamiento de rutas:** Endpoints públicos bajo `/api/v1/*` o `/api/billing/*` (e `/api/auth/*`, `/api/users`), y rutas internas bajo `/internal/v1/*`.
2. **Idempotencia obligatoria:** Toda acción mutadora crítica exige cabecera `Idempotency-Key` (ADR-005).
3. **Sin transacciones abiertas en llamadas remotas:** Todas las llamadas HTTP salientes ocurren fuera de `@Transactional` (ADR-006).
4. **Contratos OpenAPI (OAS 3.0):** Cada microservicio publica su contrato en `/v3/api-docs` y lo versiona en su carpeta `docs/openapi.yaml`.
