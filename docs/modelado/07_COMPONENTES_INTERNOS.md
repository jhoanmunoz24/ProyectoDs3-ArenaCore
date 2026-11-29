# 07. Componentes Internos por Microservicio — ArenaCore

Cada microservicio sigue una arquitectura en capas limpias (Controladores REST → Servicios de Aplicación/Dominio → Repositorios JPA + Clientes HTTP externos fuera de `@Transactional`).

---

## 1. Controladores REST Identificados

| Microservicio | Controladores REST | Responsabilidad Principal |
| :--- | :--- | :--- |
| **`identity-service`** | `AuthController`, `UsuarioController`, `RolController`, `AutorizacionController`, `JwksController` | Autenticación RS256, gestión de usuarios/roles, autorizaciones excepcionales y publicación de claves JWKS. |
| **`courts-service`** | `ComplejoSetupController`, `CanchaController`, `DisponibilidadController`, `ReservaController`, `SesionJuegoController` | Sedes, canchas sintéticas, disponibilidad sin solapamientos, reservas, *check-in*, solicitud de liquidación y cierre de turno. |
| **`equipment-service`** | `ImplementoController`, `InventarioController`, `PrestamoController`, `DevolucionController` | Catálogo de artículos, stock/kardex en tiempo real, préstamos por UUID y registro de devoluciones/novedades. |
| **`billing-service`** | `TarifaController`, `LiquidacionController`, `PagoController`, `CajaController`, `ComprobanteController` | Vigencias de tarifas, liquidación consolidada con *snapshot*, apertura/arqueo de caja, pagos completos y comprobantes. |

---

## 2. Capas Internas Transversales por Servicio
- **Seguridad (`security/`):** Filtro JWT RS256 con caché de claves JWKS (en `courts`, `equipment`, `billing`) y validación del rol `SERVICE_INTERNAL` en `/internal/v1/*`.
- **Idempotencia (`idempotency/`):** Interceptor/servicio que valida y persiste `Idempotency-Key` devolviendo la respuesta original en reintentos.
- **Clientes HTTP (`client/`):** Clientes REST con timeouts explícitos ejecutados siempre fuera de transacciones JDBC (ADR-006).
- **Migraciones (`db/migration` y `db/seed`):** Scripts Flyway versionados por esquema y datos semilla para `dev`/`test`.
