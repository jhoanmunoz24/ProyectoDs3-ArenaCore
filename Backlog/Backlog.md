# Backlog de Producto, Requisitos y Hoja de Ruta — ArenaCore

Este documento consolida las **Épicas**, **Historias de Usuario**, **Requisitos No Funcionales**, **Historias Técnicas** y la **Hoja de Ruta por Sprints** de ArenaCore. Los criterios de aceptación detallados en formato Gherkin se encuentran en [CriteriosAceptacion.feature.md](CriteriosAceptacion.feature.md).

---

## 1. Épicas

| ID | Épica | Propósito |
| :--- | :--- | :--- |
| **E1** | Identidad y control de acceso | Autenticación segura, gestión de usuarios, roles y emisión de JWT RS256 / JWKS. |
| **E2** | Configuración y agenda de canchas sintéticas | Administración de sedes, canchas de fútbol, estados operativos y consulta de disponibilidad por fecha y hora. |
| **E3** | Reservas y sesiones de partido | Creación de reservas, registro de ingreso (*check-in*), control de tiempo de juego y cierre de turno. |
| **E4** | Préstamo de implementos futbolísticos | Gestión de stock de balones, petos y guantes; entrega y devolución vinculados a una sesión activa. |
| **E5** | Tarifas, liquidación y caja | Cálculo de tarifas (diurna/nocturna + implementos), recaudo en caja, movimientos y emisión de comprobantes. |
| **E6** | Panel operativo y administrativo | Interfaz web React/TypeScript para recepción, control de préstamos, caja y reportes. |

---

## 2. Historias de Usuario Principales

| ID | Épica | Historia de Usuario | Job Story |
| :--- | :--- | :--- | :--- |
| **HU-01** | E1 | Como operador o administrador, quiero iniciar sesión con mis credenciales para acceder de forma segura según mi rol. | Flujo base |
| **HU-02** | E1 | Como administrador, quiero crear usuarios y asignar roles para controlar quién opera la agenda, el inventario y la caja. | JTBD-05 |
| **HU-03** | E2 | Como administrador, quiero configurar las canchas sintéticas del complejo (tipo de fútbol, capacidad, iluminación y estado operativo). | JTBD-05 |
| **HU-04** | E2 | Como operador o cliente, quiero consultar la disponibilidad de las canchas por fecha y franja horaria para evitar cruces de reservas. | JS-01, JS-06 |
| **HU-05** | E3 | Como operador o cliente, quiero registrar una reserva o ingreso directo (*check-in*) de un equipo a una cancha disponible. | JS-01, JS-06 |
| **HU-06** | E4 | Como operador, quiero registrar el préstamo de implementos deportivos (balones, petos, guantes) asociados a una sesión de partido activa. | JS-02 |
| **HU-07** | E4 | Como operador, quiero registrar la devolución de los implementos prestados verificando su estado físico antes del cierre. | JS-03 |
| **HU-08** | E5 | Como operador, quiero calcular la liquidación consolidada (tiempo de cancha + tarifa horaria + alquiler/daño de implementos) al finalizar el partido. | JS-03 |
| **HU-09** | E5 | Como operador, quiero confirmar el pago completo recibido y generar el comprobante contable asociado a la sesión de caja abierta. | JS-04 |
| **HU-10** | E3 | Como operador, quiero cerrar la sesión de partido y liberar la cancha una vez Billing confirme el estado `PAGADA`. | JS-04 |
| **HU-11** | E5 | Como administrador, quiero actualizar las tarifas de canchas e implementos sin alterar el valor de las liquidaciones históricas. | JS-05 |

---

## 3. Requisitos No Funcionales (RNF)

| ID | Categoría | Requisito |
| :--- | :--- | :--- |
| **RNF-01** | Seguridad | Contraseñas almacenadas con BCrypt y validación de tokens JWT RS256 mediante claves públicas JWKS. |
| **RNF-02** | Seguridad | Separación de credenciales de aplicación y credenciales de migración Flyway por cada base de datos. |
| **RNF-03** | Integridad | *Database-per-Service*: cada uno de los 4 microservicios es propietario exclusivo de su base PostgreSQL; prohibido hacer `JOIN`s o consultas entre bases. |
| **RNF-04** | Consistencia | No mantener transacciones locales de base de datos abiertas ni bloqueos de fila durante llamadas HTTP síncronas entre servicios. |
| **RNF-05** | Confiabilidad | Creación de reservas, préstamos, liquidaciones y pagos protegidos mediante encabezado `Idempotency-Key` para tolerar reintentos de red. |
| **RNF-06** | Trazabilidad | Pagos aprobados, movimientos de caja, comprobantes y actas de entrega/devolución de implementos son inmutables. |
| **RNF-07** | Mantenibilidad | Versionamiento estricto de esquemas con Flyway (`V1..Vn`) + soporte de *sample data* por entorno en los cuatro servicios. |
| **RNF-08** | Portabilidad / DX | Ejecución contenedorizada mediante Docker y Docker Compose como única dependencia del host (Guideline 1, Cap. 8), con `Makefile` estándar (`start`, `stop`, `build`, `clean`, `test`) y setup reproducible en menos de 1 hora. |

---

## 4. Historias Técnicas (HT)

| ID | Historia Técnica | Prioridad | Criterio de Aceptación |
| :--- | :--- | :--- | :--- |
| **HT-01** | Versionar esquemas de los 4 servicios con Flyway | Alta | Al iniciar cada contenedor (`make start`), Flyway aplica Identity `V1-V3`, Courts `V1-V4`, Equipment `V1-V3` y Billing `V1-V4` en sus respectivas bases PostgreSQL, diferenciando migraciones de *sample data* por entorno. |
| **HT-02** | Emitir JWT RS256 y exponer JWKS en Identity | Alta | Courts, Equipment y Billing validan localmente las firmas JWT consultando `/.well-known/jwks.json` con caché en memoria. |
| **HT-03** | Implementar `Idempotency-Key` en reservas, préstamos y liquidaciones | Alta | Cualquier petición `POST` crítica repetida con la misma clave devuelve el payload HTTP original almacenado. |
| **HT-04** | Orquestación REST de liquidación consolidada (`Courts -> Equipment -> Billing`) | Alta | Al liquidar una sesión, Billing recibe los detalles de uso de cancha y los cargos de implementos sin bloqueos distribuidos. |
| **HT-05** | Ejecutar llamadas HTTP externas fuera de transacciones `@Transactional` | Alta | Ningún servicio mantiene conexiones JDBC abiertas mientras espera respuesta REST de otro microservicio. |
| **HT-06** | Configurar healthchecks y perfiles en Docker Compose para los 4 servicios y 4 bases | Media | Cada microservicio espera a que su instancia PostgreSQL e Identity estén en estado `healthy` antes de recibir tráfico; soporta levantar 1 servicio aislado o un subsistema (Guideline 4). |
| **HT-07** | Rol técnico `SERVICE_INTERNAL` para rutas `/internal/v1` | Media | Las rutas internas de consulta/liquidación entre servicios rechazan tokens de usuarios finales y exigen token de servicio. |
| **HT-08** | *(Nueva — Cap. 8)* Implementar `Makefile` estándar y Dockerfiles *multistage* | Alta | Existe un `Makefile` raíz con targets `start`, `stop`, `build`, `clean`, `test`, y cada servicio cuenta con Dockerfile *multistage* (`dev` con *hot-reload*/debugger y `prod` *slim*). |
| **HT-09** | *(Nueva — Cap. 8)* Configurar CI, linting y protección de rama `main` | Media | GitHub Actions ejecuta pruebas unitarias, Cucumber/integración y análisis estático/linting en cada Pull Request, bloqueando merge a `main` si falla algún check. |

---

## 5. Estado de Implementación y Hoja de Ruta por Sprints

| Sprint | Entregables Técnicos Planificados | Servicios Involucrados |
| :--- | :--- | :--- |
| **Sprint 1** | Configuración de monorepo/umbrella, Docker Compose con healthchecks y perfiles (4 BDs + 4 servicios), `Makefile` estándar, Dockerfiles *multistage*, migraciones Flyway V1, `identity-service` completo (JWT/JWKS) y CRUD de canchas. | Identity, Courts, Infraestructura |
| **Sprint 2** | Motor de disponibilidad horaria, prevención de overbooking, reservas, check-in y módulo completo de `equipment-service` (stock y préstamos). | Courts, Equipment |
| **Sprint 3** | `billing-service` (tarifas diurnas/nocturnas, liquidación consolidada con idempotencia, cajas y pagos) e integración Frontend React/TypeScript. | Billing, Courts, Equipment, Frontend |
| **Sprint 4** | Pruebas de concurrencia (reservas simultáneas), suite Cucumber/Gherkin end-to-end, manejo de cancelaciones con penalidad, reportes de arqueo de caja, pipeline CI/linting y documentación final. | Todos los servicios |
