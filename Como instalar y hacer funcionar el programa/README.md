# Cómo Instalar y Hacer Funcionar el Programa (Developer Workspace) — ArenaCore

Esta guía implementa de forma directa los **10 Workspace Guidelines** del Capítulo 8 de **_Microservices: Up and Running_** (*Developer Workspace*), con el objetivo de que cualquier desarrollador pueda configurar, ejecutar y probar ArenaCore en **menos de 1 hora** de manera predecible y reproducible.

---

## 1. Requisitos del Host (Guideline 1 y Guideline 2)

- **Única dependencia en la máquina host:** **Docker Engine** y **Docker Compose** (más `make` para ejecutar los targets estándar).
- **Qué NO se asume instalado en el host:** No se requieren versiones locales de Java 21, Maven, Node.js ni PostgreSQL. Toda compilación, migración y ejecución ocurre dentro de contenedores.
- **Portabilidad Local / Remota (Guideline 2):** La configuración es agnóstica del sistema operativo (Linux, macOS, Windows con WSL2) y funciona tanto en laptop local como en una máquina virtual o servidor remoto vía SSH/VS Code Remote.

> **Instalación rápida de Docker en Linux/VM (referencia Cap. 8):**
> ```bash
> sudo apt-get update && sudo apt-get upgrade -y
> sudo apt-get install build-essential -y
> sudo snap install docker
> sudo groupadd docker && sudo usermod -aG docker $USER
> # Reiniciar sesión para aplicar el grupo docker sin sudo
> docker ps
> ```

---

## 2. Inicio Rápido con `Makefile` Estándar (Guideline 10)

El repositorio del proyecto provee un **`Makefile`** raíz con los **5 targets estándar** definidos en la guía (independientes del lenguaje):

| Target | Comando | Propósito |
| :--- | :--- | :--- |
| `start` | `make start` | Levanta el stack completo (4 BDs PostgreSQL 16 + 4 microservicios + Frontend), espera healthchecks y ejecuta migraciones Flyway automáticamente. |
| `stop` | `make stop` | Detiene los contenedores en ejecución conservando los volúmenes locales. |
| `build` | `make build` | Construye las imágenes Docker (*multistage*) de los microservicios y del Frontend. |
| `clean` | `make clean` | Detiene contenedores, limpia cachés/artefactos y reinicia volúmenes locales para un arranque en limpio. |
| `test` | `make test` | Ejecuta la suite completa de pruebas (unitarias JUnit, criterios Gherkin/Cucumber y linting) dentro de contenedores con reporte de cobertura. |

### Ejemplo de `Makefile` del Workspace

```makefile
.PHONY: start stop build clean test start-service start-subsystem

start:
	docker compose up -d --wait

stop:
	docker compose down

build:
	docker compose build

clean:
	docker compose down -v --remove-orphans

test:
	docker compose -f docker-compose.yml -f docker-compose.test.yml run --rm test-runner

# Guideline 4: levantar un solo microservicio o un subsistema (ej. make start-service SERVICE=courts)
start-service:
	docker compose --profile $(SERVICE) up -d --wait

start-subsystem:
	docker compose --profile courts --profile equipment up -d --wait
```

---

## 3. Modo *Single* vs. *Subsystem* (Guideline 4 — *Umbrella Project*)

Un desarrollador debe poder trabajar con la misma facilidad en **un solo microservicio** o en un **subsistema de varios microservicios interactuando**:

- **Un solo microservicio:** Ej. trabajar únicamente en `courts-service` + `db_courts` (+ `identity-service` para JWKS):
  ```bash
  make start-service SERVICE=courts
  ```
- **Un subsistema:** Ej. probar el flujo de préstamos entre `courts-service` y `equipment-service`:
  ```bash
  make start-subsystem
  ```
- **Stack completo:**
  ```bash
  make start
  ```

---

## 4. Puertos y Endpoints Locales

Una vez ejecutado `make start`, los componentes quedan disponibles en:

| Servicio / Componente | URL / Puerto Local | Healthcheck / Verificación |
| :--- | :--- | :--- |
| **Frontend Web** | `http://localhost:5173` | Interfaz web React + TypeScript |
| **Identity Service** | `http://localhost:8081` | `GET /.well-known/jwks.json` · `/actuator/health` |
| **Courts Service** | `http://localhost:8080` | `GET /actuator/health` |
| **Equipment Service** | `http://localhost:8082` | `GET /actuator/health` |
| **Billing Service** | `http://localhost:8083` | `GET /actuator/health` |
| **PostgreSQL (`db_identity`..`db_billing`)** | `localhost:55431` – `55434` | Ver [infra/postgres/README.md](../infra/postgres/README.md) |

---

## 5. Cumplimiento de los Restantes Workspace Guidelines (Cap. 8)

### Guideline 3 — Workspace Heterogéneo (*Rule of Twos*)
- Aunque el MVP usa Java 21 + Spring Boot y PostgreSQL 16 en los 4 servicios backend (excepción documentada y justificada en [ADR-009](../ADRs/ADR-009-developer-workspace-y-excepcion-stack-homogeneo.md)), el workspace basado en Docker + `Makefile` + OpenAPI es **completamente agnóstico del lenguaje**, permitiendo integrar un segundo stack (ej. Node.js/Go o Redis/MongoDB) en fase 2 sin cambiar el flujo de trabajo del desarrollador.

### Guideline 5 — Bases de Datos Locales
- Cada microservicio corre contra su propia instancia local de PostgreSQL 16 en Docker, controlada por variables de entorno (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`) para migrar sin cambios de código a bases gestionadas en la nube (AWS RDS / Cloud SQL).

### Guideline 6 — Containerization Guidelines
- **Editar en host, ejecutar en contenedor:** Volúmenes montados en modo desarrollo para editar con el IDE del host.
- **Dockerfile para `build`, Docker Compose para `run`.**
- **Multistage builds:** Etapa `dev` (*full*, con herramientas de compilación, Spring Boot DevTools para *hot-reloading* y puerto de *debugger* JDWP) y etapa `prod` (*slim*, basada en JRE mínimo lista para Kubernetes/Swarm).

### Guideline 7 — Database Migrations
- Migraciones ordenadas y versionadas con **Flyway** (`V1..Vn`) en cada servicio.
- Separación por perfiles de entorno: migraciones de **esquema** corren en todos los entornos; scripts de **sample data** (`db/seed/dev`) corren únicamente en `dev`/`test`.
- Se ejecutan automáticamente al correr `make start` y en los builds de integración/PR.

### Guideline 8 — Automated Testing y Calidad
- **Pruebas unitarias e integración local:** JUnit 5 por cada microservicio.
- **Pruebas de aceptación entre microservicios (API / UI):** Escenarios Gherkin ejecutados con **Cucumber** (ver [CriteriosAceptacion.feature.md](../Backlog/CriteriosAceptacion.feature.md)).
- **Linting y análisis estático:** Checkstyle / Spotless para Java y ESLint + TypeScript strict check para el Frontend.

### Guideline 9 — Branching y Merging
- Todo desarrollo se realiza en ramas `feature/<ticket>-<descripcion>` o `bugfix/<ticket>-<descripcion>`.
- La rama `main` está protegida (*branch protection rules*): **prohibido hacer merge sin superar el 100% de pruebas (unitarias + integración) y linting** visibles en el Pull Request (GitHub Actions).
