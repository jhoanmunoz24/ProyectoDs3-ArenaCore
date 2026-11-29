# 02. Modelo de Datos `db_identity` (`identity-service`)

- **Motor:** PostgreSQL 16 (puerto local `55431`)
- **Propietario exclusivo:** `identity-service` (ADR-002)
- **Migraciones:** Flyway `V1` – `V3`

## Tablas del Esquema

| Tabla | Propósito |
| :--- | :--- |
| `usuarios` | Cuentas de administradores, operadores y capitanes/clientes frecuentes, hash BCrypt y estado. |
| `roles` / `usuario_roles` | Catálogo de roles del sistema (`ADMINISTRADOR`, `OPERADOR`, `CLIENTE`) y asignación múltiple por usuario. |
| `identity_bootstrap_lock` | Control de concurrencia para la creación inicial del superadministrador al arrancar el servicio. |
| `autorizaciones_excepcionales` | Registro y aprobación administrativa para cancelaciones fuera de tiempo (`< 4h`) o condonación de daños. |
| `auditoria_seguridad` | Bitácora inmutable (*append-only*) de inicios de sesión, intentos fallidos y cambios de privilegios. |

## Restricciones e Invariantes Críticas
- Contraseñas almacenadas exclusivamente con **BCrypt** (RNF-01).
- `auditoria_seguridad` es inmutable para trazabilidad de seguridad.
- Ningún otro microservicio tiene acceso SQL a `db_identity`; la validación de tokens se realiza localmente vía JWKS (ADR-004).
