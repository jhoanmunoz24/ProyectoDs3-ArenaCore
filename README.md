<div align="center">

# ⚽ A R E N A C O R E

### ARENA CORE · Sports Facility Management System

**Reserva · Administra · Conecta**

![Java](https://img.shields.io/badge/Java-21-B45309?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5.14-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Flyway](https://img.shields.io/badge/Flyway-Migrations-CC0200?style=for-the-badge&logo=flyway&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

![Estado](https://img.shields.io/badge/Estado-En_desarrollo-EAB308?style=flat-square)
![Servicios](https://img.shields.io/badge/Microservicios-4-15803D?style=flat-square)

[Proyecto](#proyecto) · [Repositorios](#repositorios) · [Documentación](#documentacion) · [Arquitectura](#arquitectura) · [Seguridad](#seguridad) · [Instalación](#instalacion) · [Equipo](#equipo)

</div>

---

<a id="proyecto"></a>
## 🏟️ Sobre el proyecto

ArenaCore es un sistema de gestión de canchas sintéticas y complejos deportivos basado en cuatro microservicios independientes. Centraliza usuarios, sedes, disponibilidad, reservas, préstamos de implementos, liquidaciones y pagos.

### Problemática

La gestión manual de horarios, inventario y cobros puede generar reservas duplicadas, inconsistencias de stock y dificultades para rastrear las operaciones.

### Objetivo

Facilitar la administración de complejos deportivos mediante servicios independientes, persistencia aislada y operaciones consistentes y trazables, siguiendo la metodología de **_Microservices: Up and Running_** (DDD, Event Storming, SEED(S), ADRs y Developer Workspace).

### Alcance funcional

| Dominio | Funcionalidades |
| --- | --- |
| Identidad | Usuarios, roles RBAC, auditoría, autorizaciones excepcionales y autenticación JWT RS256/JWKS |
| Canchas | Sedes, fútbol 5/7/8/11, disponibilidad, reservas anti-overbooking, check-in y cierre |
| Implementos | Catálogo, stock, kardex, préstamos por `sesionJuegoId` y devoluciones con reporte de daños |
| Facturación | Tarifas diurnas/nocturnas con vigencias, liquidación consolidada con snapshot, cajas, pagos y comprobantes |

---

<a id="repositorios"></a>
## 📦 Repositorios de los Microservicios

La arquitectura de ArenaCore se distribuye en un repositorio principal (documentación, orquestación e infraestructura) y **4 repositorios independientes**, uno por cada microservicio:

| Microservicio | Repositorio | URL Git | Puerto App / DB |
| --- | --- | --- | --- |
| **Repositorio Principal** | `ProyectoDs3-ArenaCore` | https://github.com/jhoanmunoz24/ProyectoDs3-ArenaCore.git | Orquestación y Docs |
| **Identity Service** | `ProyectoDs3-ArenaCore-Identity` | https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Identity.git | `8081` / `55431` |
| **Courts Service** | `ProyectoDs3-ArenaCore-Courts` | https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Courts.git | `8080` / `55432` |
| **Equipment Service** | `ProyectoDs3-ArenaCore-Equipment` | https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Equipment.git | `8082` / `55435` |
| **Billing Service** | `ProyectoDs3-ArenaCore-Billing` | https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Billing.git | `8083` / `55434` |

---

<a id="documentacion"></a>
## 📚 Documentación y entregables

### Documentación del repositorio (Markdown)

| Carpeta / Recurso | Contenido |
| --- | --- |
| [ADRs/](ADRs/README.md) | Decisiones de arquitectura (`ADR-001` a `ADR-009`). |
| [EventStorming/](EventStorming/README.md) | Event Storming *bottom-up* (`01_eventos` a `07_patrones_de_interaccion`), *Universal Sizing Formula* y `context_map.puml`. |
| [JTBD/](JTBD/JTBD.md) | *Jobs To Be Done* por actor (SEED(S)). |
| [JobStories/](JobStories/README.md) | *Job Stories* individuales (`JS-01` a `JS-06`). |
| [Secuencias/](Secuencias/Secuencias.md) | Diagramas de secuencia PlantUML de `JS-01` a `JS-05` y flujo consolidado. |
| [QueriesActions/](QueriesActions/QueriesActions.md) | Catálogo completo de Queries, Actions y base OpenAPI (OAS 3.0). |
| [Backlog/](Backlog/Backlog.md) | Épicas, Historias de Usuario, RNF, Historias Técnicas, Sprints y [Criterios Gherkin](Backlog/CriteriosAceptacion.feature.md). |
| [docs/modelado/](docs/modelado/README.md) | Modelos de BD (`01`–`04`), diccionario de datos, arquitectura, contratos, diagramas y despliegue. |
| [Como instalar y hacer funcionar el programa/](Como%20instalar%20y%20hacer%20funcionar%20el%20programa/README.md) | Guía de *Developer Workspace* alineada a los 10 Workspace Guidelines (Cap. 8). |
| [infra/postgres/](infra/postgres/README.md) | Configuración local de PostgreSQL 16, `init-databases.sql` y migraciones Flyway. |
| [Análisis de Alineación Metodológica](docs/ANALISIS_ALINEACION_METODOLOGIA.md) | Auditoría de alineación contra *Microservices: Up and Running*. |

### Entregables y gestión del proyecto

| Recurso | Acceso |
| --- | --- |
| Informe de primera entrega | [Abrir documento en Google Docs](https://docs.google.com/document/d/1CXefz7ukD1axI_FweG7u9nFRiAPTHD6_2459potn_rE/edit?usp=sharing) |
| Issues | [Ver historias y tareas](https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore/issues) |
| GitHub Projects | [Ver proyectos del repositorio](https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore/projects) |
| Pull requests | [Ver contribuciones](https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore/pulls) |
| Tablero específico | https://github.com/users/jhoanmunoz24/projects/2/views/1 |

---

<a id="arquitectura"></a>
## 🧩 Arquitectura de microservicios

```mermaid
flowchart TD
    C[Cliente API REST] --> I[Identity :8081]
    C --> S[Courts :8080]
    C --> E[Equipment :8082]
    C --> B[Billing :8083]
    I --> DI[(db_identity)]
    S --> DS[(db_courts)]
    E --> DE[(db_equipment)]
    B --> DB[(db_billing)]
    S -. JWKS .-> I
    E -. JWKS .-> I
    B -. JWKS .-> I
```

Vista lógica de servicios y persistencia; no representa todas las llamadas internas.

| Servicio | Puerto | Base de datos | Puerto host DB | Responsabilidad |
| --- | ---: | --- | ---: | --- |
| `identity-service` | 8081 | `db_identity` | 55431 | Usuarios, RBAC, auditoría, JWT RS256, JWKS y tokens `SERVICE_INTERNAL` |
| `courts-service` | 8080 | `db_courts` | 55432 | Sedes, canchas (`FUTBOL_5/7/8/11`), disponibilidad, reservas anti-overbooking, check-in y cierre |
| `equipment-service` | 8082 | `db_equipment` | 55435 | Catálogo, stock, kardex, préstamos por `sesionJuegoId` y devoluciones |
| `billing-service` | 8083 | `db_billing` | 55434 | Tarifas, liquidación consolidada con snapshot, cajas, pagos ACID y comprobantes |

### Persistencia y migraciones

| Servicio | Migraciones Flyway |
| --- | --- |
| Identity | V1–V3 |
| Courts | V1–V4 |
| Equipment | V1–V3 |
| Billing | V1–V4 |

### Patrones implementados según la descripción técnica del equipo

- **Database-per-Service:** persistencia independiente por servicio.
- **Separación de credenciales (RNF-02):** rol migrador para DDL en Flyway y rol de aplicación para JPA en ejecución.
- **Idempotency-Key:** creación de reservas, check-in, préstamos, liquidaciones, apertura de caja y pagos.
- **Orquestación HTTP fuera de `@Transactional` (HT-05 / ADR-006):** evita mantener conexiones JDBC ocupadas durante llamadas remotas.
- **Snapshot de liquidación y pagos ACID:** preservación de los datos de liquidación (*Data Embedding*) y consistencia transaccional de pagos.

---

<a id="seguridad"></a>
## 🔐 Seguridad

- JWT firmado mediante RS256 y publicación de claves públicas en `/.well-known/jwks.json`.
- Control de acceso basado en roles (RBAC).
- Aislamiento de `/internal/v1/**` mediante `ROLE_SERVICE_INTERNAL`.
- Tokens técnicos `SERVICE_INTERNAL` para comunicación interna.
- Auditoría y separación de credenciales de migración y ejecución.

## 🛠️ Stack tecnológico

| Tecnología | Uso |
| --- | --- |
| Java 21 / Spring Boot 3.5.14 | Backend y APIs REST |
| React + TypeScript (Vite) | Frontend Web |
| PostgreSQL 16 | Persistencia independiente |
| Flyway | Migraciones versionadas |
| JPA | Acceso a datos |
| Docker Compose | Entorno de cuatro servicios y cuatro bases de datos |
| JWT RS256 / JWKS | Autenticación y seguridad |

---

<a id="instalacion"></a>
## 🚀 Instalación y ejecución

> Para el detalle completo del *Developer Workspace* alineado a los 10 Guidelines del Capítulo 8 (`Makefile`, modo *Single vs. Subsystem*, *multistage builds*, pruebas y branching), consultar [Como instalar y hacer funcionar el programa](Como%20instalar%20y%20hacer%20funcionar%20el%20programa/README.md).

### Requisitos

Git, Docker y Docker Compose (únicas dependencias obligatorias en el host). Java 21 opcional para desarrollo local fuera de Docker.

### Clonar

```bash
git clone https://github.com/jhoanmunoz24/ProyectoDs3-ArenaCore.git
cd ProyectoDs3-ArenaCore
```

### Configurar y arrancar

En PowerShell:

```powershell
Copy-Item .env.example .env
```

En Bash:

```bash
cp .env.example .env
```

Si ya existe `.env`, conserva su configuración local en lugar de sobrescribirlo. Revisa las variables antes de iniciar.

```bash
docker compose up --build -d
docker compose ps
```

Si un puerto del host está ocupado, ajusta la variable correspondiente en `.env`; por ejemplo, `DB_EQUIPMENT_PORT` para Equipment (`55435` según la tabla).

### Credenciales iniciales (Bootstrap)

| Rol | Usuario |
| --- | --- |
| Administrador | `admin@arenacore.local` |
| Operador | `operador@arenacore.local` |

Consultar las contraseñas iniciales en la configuración local de bootstrap o con el equipo. No publicar contraseñas activas en GitHub. Cambiar las credenciales de demostración antes de cualquier despliegue compartido.

### Diagnóstico y detención

```bash
docker compose logs --tail=100
docker compose down
```

---

<a id="equipo"></a>
## 👥 Equipo de desarrollo

| Integrante | Código | GitHub | Responsabilidad |
| --- | --- | --- | --- |
| Samuel Grajales | 2369226 | [@s4muel1025_](https://github.com/saesgru1025-design) | Pendiente |
| Jhoan Muñoz | 2369293 | [@jhoanmunoz24](https://github.com/jhoanmunoz24) | Pendiente |
| Cristian Ospina | 2460625 | Pendiente | Pendiente |
| Fabián Camayo | 2266995 | Pendiente | Pendiente |

## 🎓 Información académica

- **Institución:** Universidad del Valle — Facultad de Ingeniería, Escuela de Ingeniería de Sistemas y Computación.
- **Asignatura:** Desarrollo de Software III.
- **Docente:** Gustavo Adolfo Osorio.
- **Proyecto:** ArenaCore.

---

<div align="center">

**ArenaCore** · Proyecto académico de arquitectura de microservicios

[Volver al inicio](#-a-r-e-n-a-c-o-r-e)

</div>
