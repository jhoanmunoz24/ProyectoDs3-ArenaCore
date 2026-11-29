# 05. Diccionario de Datos Completo — ArenaCore

Resumen transversal de los 4 esquemas aislados (*Database-per-Service*) y los identificadores compartidos por referencia externa (sin llaves foráneas entre bases).

## 1. Mapa de Bases de Datos y Tablas

| Base de Datos | Microservicio | Tablas |
| :--- | :--- | :--- |
| `db_identity` | `identity-service` | `usuarios`, `roles`, `usuario_roles`, `identity_bootstrap_lock`, `autorizaciones_excepcionales`, `auditoria_seguridad` |
| `db_courts` | `courts-service` | `sedes`, `canchas`, `mantenimientos_cancha`, `reservas`, `sesiones_juego`, `eventos_sesion_juego` |
| `db_equipment` | `equipment-service` | `categorias_implemento`, `implementos`, `prestamos`, `detalles_prestamo`, `movimientos_inventario` |
| `db_billing` | `billing-service` | `tarifas_cancha`, `tarifas_implemento`, `liquidaciones`, `detalles_liquidacion`, `cajas`, `sesiones_caja`, `pagos`, `movimientos_caja`, `comprobantes` |

## 2. Identificadores Cruzados por Referencia UUID (Sin FK entre BDs)

| Identificador | Servicio Dueño | Servicios Consumidores | Uso |
| :--- | :--- | :--- | :--- |
| `usuario_id` / `operador_id` | `identity-service` | `courts-service`, `equipment-service`, `billing-service` | Trazabilidad de quién ejecuta reservas, préstamos, cobros y aperturas de caja (extraído del claim `sub` del JWT). |
| `sesion_juego_id` | `courts-service` | `equipment-service`, `billing-service` | Vincula préstamos de implementos y consolida la liquidación única del partido. |
| `codigo_tarifa` | `billing-service` | `equipment-service` | Referencia lógica del artículo en catálogo hacia su tarifa vigente de alquiler y reposición. |

## 3. Enumeraciones Clave del Dominio

- **Roles:** `ADMINISTRADOR`, `OPERADOR`, `CLIENTE`, `SERVICE_INTERNAL`.
- **Tipos de cancha:** `FUTBOL_5`, `FUTBOL_7`, `FUTBOL_8`, `FUTBOL_11`.
- **Franja horaria:** `DIURNA` (`07:00–17:59`), `NOCTURNA` (`18:00–23:00`).
- **Estado de retorno de implemento:** `BUENO`, `DANADO`, `PERDIDO`.
- **Estado de liquidación:** `PENDIENTE`, `PAGADA`, `CANCELADA`, `GRATUITA`.
- **Métodos de pago:** `EFECTIVO`, `TRANSFERENCIA`, `DATAFONO`.
