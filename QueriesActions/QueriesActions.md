# Queries y Actions (Catálogo de APIs REST y Base OAS) — ArenaCore

En el proceso **SEED(S)** (*Microservices: Up and Running*, Cap. 3), a partir de los [Diagramas de Secuencia](../Secuencias/Secuencias.md) se extraen primero las **Actions** (comandos que modifican estado) y las **Queries** (consultas de solo lectura) de forma independiente de la implementación, y luego se traducen a contratos HTTP/REST y especificaciones **OpenAPI (OAS)**.

> **Correcciones aplicadas respecto al documento original:**
> - Se incluyeron las operaciones `SolicitarLiquidacion` (`POST /api/v1/sesiones-juego/{id}/solicitar-liquidacion`) y `ConsultarEstadoLiquidacion` (`GET /internal/v1/liquidaciones/{id}`), que aparecían en los diagramas de secuencia pero faltaban en el catálogo.
> - Se estandarizó el endpoint de liquidación eliminando la ambigüedad entre `/liquidar` y `/solicitar-liquidacion`.
> - Se agregó la referencia a especificación **OpenAPI 3.0 (OAS)** por servicio según la metodología SEED(S).

---

## 1. Actions (Comandos que modifican estado)

| Action | Job Story / Flujo | Servicio | Endpoint HTTP | Seguridad / Headers | Efecto en el Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Autenticar` | Flujo base | `identity-service` | `POST /api/auth/login` | Público | Valida credenciales y emite JWT RS256. |
| `CrearUsuario` | HU-02 | `identity-service` | `POST /api/users` | JWT (`ADMINISTRADOR`) | Registra operador, administrador o cliente con roles. |
| `CrearCancha` | HU-03 | `courts-service` | `POST /api/v1/canchas` | JWT (`ADMINISTRADOR`) | Crea una cancha sintética (`FUTBOL_5/7/8/11`). |
| `CrearReserva` | JS-01 / JS-06 | `courts-service` | `POST /api/v1/reservas` | JWT + `Idempotency-Key` | Bloquea franja horaria y crea reserva confirmada (409 si hay solapamiento). |
| `RegistrarCheckIn` | JS-01 | `courts-service` | `POST /api/v1/sesiones-juego/checkin` | JWT + `Idempotency-Key` | Inicia turno de partido y ocupa físicamente la cancha. |
| `SolicitarLiquidacion` | JS-03 / JS-05 | `courts-service` | `POST /api/v1/sesiones-juego/{id}/solicitar-liquidacion` | JWT (`OPERADOR`) | Consulta cargos en `equipment-service` y orquesta creación de liquidación en `billing-service`. |
| `CerrarSesionJuego` | JS-04 | `courts-service` | `POST /api/v1/sesiones-juego/{id}/cerrar` | JWT (`OPERADOR`) | Verifica estado terminal `PAGADA` en `billing-service`, cierra turno y libera cancha. |
| `RegistrarImplemento` | E4 | `equipment-service` | `POST /api/v1/implementos` | JWT (`ADMINISTRADOR`) | Agrega balón, petos, guantes o conos al catálogo y stock. |
| `RegistrarPrestamo` | JS-02 | `equipment-service` | `POST /api/v1/prestamos` | JWT + `Idempotency-Key` | Descuenta stock disponible, registra kardex y vincula préstamo a `sesionJuegoId`. |
| `RegistrarDevolucion` | JS-03 | `equipment-service` | `POST /api/v1/prestamos/{id}/devolver` | JWT (`OPERADOR`) | Reingresa stock en buen estado y registra novedades por daño/pérdida. |
| `CrearLiquidacion` | JS-03 / JS-05 | `billing-service` | `POST /internal/v1/liquidaciones` | Token Servicio (`SERVICE_INTERNAL`) + `Idempotency-Key` | Consolida horas de cancha e implementos en liquidación `PENDIENTE` con *snapshot* de tarifas. |
| `ResolverPago` | JS-04 | `billing-service` | `POST /api/billing/pagos/{id}/resolver` | JWT + `Idempotency-Key` | Aprueba pago completo, registra movimiento de caja inmutable, emite comprobante y marca `PAGADA`. |
| `AbrirSesionCaja` | JS-04 | `billing-service` | `POST /api/billing/cajas/sesiones` | JWT + `Idempotency-Key` | Abre turno de caja con base inicial en efectivo. |
| `ActualizarTarifa` | JS-05 | `billing-service` | `PUT /api/billing/tarifas/vigentes` | JWT (`ADMINISTRADOR`) | Cierra vigencia anterior e inserta nueva tarifa diurna/nocturna o de implementos sin alterar históricos. |

---

## 2. Queries (Consultas de lectura)

| Query | Job Story / Flujo | Servicio | Endpoint HTTP | Acceso | Resultado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ObtenerJWKS` | JS-01..JS-05 | `identity-service` | `GET /.well-known/jwks.json` | Público | Claves públicas RSA para validar tokens JWT localmente. |
| `ConsultarDisponibilidad` | JS-01 / JS-06 | `courts-service` | `GET /api/v1/disponibilidad?fecha={f}` | JWT | Grilla horaria disponible y ocupada por cancha. |
| `ListarSesionesActivas` | JS-02 | `courts-service` | `GET /api/v1/sesiones-juego?activas=true` | JWT | Partidos en curso con `sesionJuegoId` y tiempo transcurrido. |
| `ConsultarStock` | JS-02 | `equipment-service` | `GET /api/v1/implementos/disponibles` | JWT | Cantidad disponible en bodega por tipo de artículo. |
| `ObtenerCargosSesion` | JS-03 | `equipment-service` | `GET /internal/v1/prestamos/sesion/{id}/cargos` | Token Servicio (`SERVICE_INTERNAL`) | Resumen de alquileres y penalidades por daño/pérdida de la sesión. |
| `ObtenerLiquidacion` | JS-03 / JS-05 | `billing-service` | `GET /api/billing/liquidaciones/{id}` | JWT | Detalle de conceptos (*snapshot*) e importe total a pagar. |
| `ConsultarEstadoLiquidacion` | JS-04 | `billing-service` | `GET /internal/v1/liquidaciones/{id}` | Token Servicio (`SERVICE_INTERNAL`) | Estado terminal de la liquidación (`PENDIENTE` / `PAGADA` / `CANCELADA`). |
| `ObtenerComprobante` | JS-04 | `billing-service` | `GET /api/billing/comprobantes/{id}` | JWT | Recibo oficial de pago para impresión o descarga. |
| `ConsultarArqueoCaja` | JS-04 | `billing-service` | `GET /api/billing/cajas/sesiones/{id}` | JWT (`ADMINISTRADOR` / `OPERADOR`) | Resumen de ingresos en efectivo y transferencias del turno. |

---

## 3. Especificación OpenAPI (OAS) por Microservicio

Siguiendo el paso final de **SEED(S)** (*Microservices: Up and Running*, Cap. 3), cada microservicio debe exponer y versionar su contrato formal en formato **OpenAPI 3.0 (`openapi.yaml`)** (generado/validado con `springdoc-openapi` y versionado en el repositorio) antes de la integración entre equipos:

| Microservicio | Archivo de Contrato Sugerido | Ruta Swagger / OpenAPI en Desarrollo |
| :--- | :--- | :--- |
| `identity-service` | `identity-service/docs/openapi.yaml` | `http://localhost:8081/v3/api-docs` |
| `courts-service` | `courts-service/docs/openapi.yaml` | `http://localhost:8080/v3/api-docs` |
| `equipment-service` | `equipment-service/docs/openapi.yaml` | `http://localhost:8082/v3/api-docs` |
| `billing-service` | `billing-service/docs/openapi.yaml` | `http://localhost:8083/v3/api-docs` |

### Ejemplo de Contrato OAS 3.0 (Extracto — `courts-service`)

```yaml
openapi: 3.0.3
info:
  title: ArenaCore - Courts Service API
  version: 1.0.0
  description: Gestión de sedes, canchas sintéticas, disponibilidad horaria, reservas y sesiones de juego.
paths:
  /api/v1/sesiones-juego/checkin:
    post:
      summary: Registrar ingreso (check-in) de un equipo a una cancha
      security:
        - bearerAuth: []
      parameters:
        - in: header
          name: Idempotency-Key
          required: true
          schema:
            type: string
          description: Clave única para tolerar reintentos de red sin duplicar la sesión.
      responses:
        '201':
          description: Sesión ACTIVA creada exitosamente.
        '409':
          description: Conflicto — la franja horaria ya se encuentra ocupada (prevención de overbooking).
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
```
