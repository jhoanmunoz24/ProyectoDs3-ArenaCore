# 10. Despliegue y Entorno Containerizado — ArenaCore

El despliegue local y de integración continua de ArenaCore sigue los **10 Workspace Guidelines** del Capítulo 8 de **_Microservices: Up and Running_** (ver [Como instalar y hacer funcionar el programa](../../Como%20instalar%20y%20hacer%20funcionar%20el%20programa/README.md) e [infra/postgres](../../infra/postgres/README.md)).

---

## 1. Topología de Contenedores (Docker Compose)

| Contenedor | Imagen / Build | Puerto Host | Dependencias (`healthcheck`) |
| :--- | :--- | :--- | :--- |
| `db-identity` | `postgres:16-alpine` | `55431` | — (`pg_isready`) |
| `db-courts` | `postgres:16-alpine` | `55432` | — (`pg_isready`) |
| `db-equipment` | `postgres:16-alpine` | `55433` | — (`pg_isready`) |
| `db-billing` | `postgres:16-alpine` | `55434` | — (`pg_isready`) |
| `identity-service` | Dockerfile *multistage* (`dev`/`prod`) | `8081` | `db-identity` (`healthy`) |
| `courts-service` | Dockerfile *multistage* (`dev`/`prod`) | `8080` | `db-courts`, `identity-service` (`healthy`) |
| `equipment-service` | Dockerfile *multistage* (`dev`/`prod`) | `8082` | `db-equipment`, `identity-service` (`healthy`) |
| `billing-service` | Dockerfile *multistage* (`dev`/`prod`) | `8083` | `db-billing`, `identity-service` (`healthy`) |
| `frontend-web` | Node/Vite *multistage* (`dev`/Nginx `prod`) | `5173` | Servicios backend |

---

## 2. Reglas de Containerización y Migraciones (Guidelines 5, 6 y 7)
- **Única dependencia del host:** Docker + Docker Compose (`make start`).
- **Multistage builds:** Etapa `dev` (*full*, con *hot-reloading* y *debugger* JDWP) y etapa `prod` (*slim*, imagen JRE mínima lista para Kubernetes/Swarm).
- **Perfiles Single vs. Subsystem:** Perfiles Docker Compose (`--profile courts`, `--profile equipment`, etc.) para levantar 1 microservicio o un subsistema sin arrancar todo el stack.
- **Migraciones Flyway automáticas:** Se ejecutan al arrancar cada servicio (`V1..Vn`), separando scripts de esquema (todos los entornos) y *sample data* (solo `dev`/`test`).
- **Transición a Cloud:** Todas las URLs de bases de datos, puertos y claves se inyectan vía variables de entorno.
