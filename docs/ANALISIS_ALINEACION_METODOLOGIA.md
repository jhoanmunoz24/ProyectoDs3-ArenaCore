# Análisis de Alineación Metodológica — ArenaCore vs. *Microservices: Up and Running*

Este documento presenta la auditoría técnica y metodológica realizada sobre el documento original (`ArenaCore Documentacion.pdf`) frente a la guía del curso basada en **_Microservices: Up and Running_** (Ronnie Mitra & Irakli Nadareishvili), incluyendo el repaso de las **Clases 1 a 5** y los **10 Workspace Guidelines de la Clase 8 (Capítulo 8: Developer Workspace)**.

---

## Resumen Ejecutivo de Hallazgos

| # | Área Evaluada | Capítulo / Clase | Estado en PDF Original | Acción Realizada en esta Documentación |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Event Storming y Bounded Contexts** | Clase 4 (DDD, Event Storming, *Universal Sizing Formula*) | **Desalineado (Ingeniería Inversa):** Comenzaba declarando los 4 microservicios y luego agrupaba eventos en ellos, sin justificar la cantidad ni el tamaño de servicios. | **Reescrito completamente** en enfoque *bottom-up*: Big Picture → Comandos/Actores/Políticas/Hotspots → Pivotal Events y Agregados → Subdominios y Bounded Contexts → **Universal Sizing Formula** y **Team Topologies** para justificar los 4 microservicios. |
| 2 | **Developer Workspace (10 Guidelines)** | Clase 8 (Cap. 8) | **Incompleto:** Solo mencionaba Docker Compose y Flyway de forma general. No cubría Docker como única dependencia, `Makefile`, multistage builds, Single vs. Subsystem, linting ni branching. | **Creado** en [Cómo instalar y hacer funcionar el programa](../Como%20instalar%20y%20hacer%20funcionar%20el%20programa/README.md), [infra/postgres](../infra/postgres/README.md) y **ADR-009**. |
| 3 | **Guideline 3: Workspace Heterogéneo (*Rule of Twos*)** | Clase 8 (Slide 10) | **Desviación crítica:** 100% de los microservicios en Java 21 / Spring Boot y 100% de las BDs en PostgreSQL 16 sin justificar la excepción. | **Documentada la desviación y su justificación formal** en [ADR-009](../ADRs/ADR-009-developer-workspace-y-excepcion-stack-homogeneo.md), explicando la excepción académica/MVP por tamaño del equipo (4 personas) y proponiendo la ruta de heterogeneidad futura. |
| 4 | **SEED(S): JTBD, Job Stories, Secuencias, Queries & Actions, OAS** | Clase 3 (Cap. 3) | **Parcialmente mezclado:** JTBD y Job Stories estaban en una misma tabla; faltaba cobertura del actor *Cliente/Capitán*; había inconsistencia de rutas (`/solicitar-liquidacion` vs `/liquidar`) y no se referenciaba OpenAPI (OAS). | **Separados y trazados** en `JTBD/`, `JobStories/`, `Secuencias/` y `QueriesActions/` con trazabilidad completa y plantilla OAS. |
| 5 | **ADRs (Architecture Decision Records)** | Clase 1 (Cap. 1) | **Muy resumidos:** Solo una tabla de 3 columnas sin contexto, alternativas evaluadas ni consecuencias negativas (trade-offs). | **Expandidos** en archivos individuales (`ADR-001` a `ADR-009`) en `ADRs/` siguiendo el formato estándar de ADR. |
| 6 | **Patrones de Datos Distribuidos** | Clase 5 (Cap. 5) | **Parcial:** Mencionaba REST síncrono, *snapshot* e idempotencia, pero sin conectarlo con *Data Embedding*, *Sagas*, *Event Sourcing* y *CQRS*. | **Alineado** en [07_patrones_de_interaccion.md](../EventStorming/07_patrones_de_interaccion.md), explicando qué patrones se aplican hoy (ej. *Data Embedding* en `detalles_liquidacion`) y cuáles se difieren a fase 2 (Sagas/mensajería). |
| 7 | **Consistencia Editorial** | Calidad documental | **Inconsistencias:** Mezclaba los nombres *ArenaCore* y *GolFlow*; en portada aparecían 4 integrantes y en páginas 2 y 5 solo 3 (con "Johan" vs "Jhoan"). | **Unificado** bajo **ArenaCore** y los **4 integrantes completos**, dejando nota sobre los nombres actuales de los repositorios GitHub. |

---

## Detalle de Cada Desviación y su Corrección

### 1. Event Storming y Bounded Contexts (Clase 4 — Error de "Ingeniería Inversa")
- **Qué pasaba en el PDF original (Sección 11):** El texto decía *"Como resultado del taller de modelado, el dominio global quedó dividido en cuatro (4) Bounded Contexts independientes, cada uno materializado en su propio microservicio (ADR-001)"* y presentaba directamente la tabla de eventos ya repartidos por microservicio. Nunca explicaba el proceso de descubrimiento ni **por qué eran exactamente 4 microservicios**.
- **Qué exige la metodología:**
  1. Partir del flujo de negocio completo (*Big Picture Event Storming*) en una línea de tiempo sin fronteras técnicas previas.
  2. Identificar *Pivotal Events*, *Comandos*, *Actores*, *Políticas*, *Read Models*, *Hotspots* y *Agregados*.
  3. Descubrir los *Subdominios* (Core, Supporting, Generic) y los *Bounded Contexts* donde cambia el Lenguaje Ubicuo.
  4. Aplicar la **Universal Sizing Formula** (carga cognitiva, tamaño del equipo, tasa de cambio, escalabilidad e independencia de despliegue) y **Team Topologies** (Clase 2) para decidir cuántos microservicios construir.
- **Dónde se corrigió:** [EventStorming/](../EventStorming/README.md) (`01_eventos.md` a `07_patrones_de_interaccion.md` + `context_map.puml`).

### 2. Los 10 Workspace Guidelines (Clase 8 — Guía `Cap08 - Presentación - 2`)
Al auditar la documentación de ArenaCore frente a cada uno de los 10 guidelines de la presentación:

1. **Guideline 1 — Docker como única dependencia:** El PDF original mencionaba Docker Compose en RNF-08, pero no establecía que el host **solo** debe requerir Docker y Docker Compose (sin asumir Java 21, Maven o Node.js instalados localmente) ni que el setup sea automatizado en menos de 1 hora. **Corregido** en `Como instalar y hacer funcionar el programa/README.md`.
2. **Guideline 2 — Remote o Local No Importa:** No había lineamientos sobre independencia de sistema operativo (Windows, Linux, macOS) ni compatibilidad con desarrollo remoto (SSH/cloud). **Corregido.**
3. **Guideline 3 — Workspace Heterogéneo (*Rule of Twos*):** La diapositiva 10 advierte explícitamente: *"si el 100% de tus microservicios están en Java, algo está mal"*. ArenaCore utiliza 100% Java/Spring Boot y 100% PostgreSQL. Como el proyecto ya definió ese stack para el MVP académico, se documentó como una **excepción arquitectónica explícita y justificada** en `ADR-009` (y se define cómo el workspace soporta servicios heterogéneos a futuro, por ejemplo un servicio en Node.js/Go o Redis/MongoDB).
4. **Guideline 4 — Single vs. Subsystem (Umbrella Projects):** No existía documentación sobre cómo ejecutar un microservicio aislado vs. un subsistema (ej. `courts` + `equipment`). **Corregido** usando perfiles de Docker Compose (`--profile`) y targets del `Makefile`.
5. **Guideline 5 — Bases de Datos Locales:** **Cumplido parcialmente** en el original (4 PostgreSQL 16 en Docker); se amplió en `infra/postgres/README.md` especificando la transición local → cloud mediante variables de entorno.
6. **Guideline 6 — Containerization Guidelines:** Faltaba exigir *multistage builds* (*slim* para producción, *full* para desarrollo), edición en host con ejecución en contenedor, y *hot-reloading* + *debugger* (Spring Boot DevTools / JDWP). **Corregido.**
7. **Guideline 7 — Database Migrations:** Flyway ya estaba contemplado, pero faltaba especificar scripts con *sample data* diferenciados por entorno (`dev`/`test` vs `prod`), ejecución automática al iniciar (`make start`) e integración en PR builds. **Corregido.**
8. **Guideline 8 — Automated Testing:** El PDF ya incluía escenarios Gherkin (Cucumber/JUnit), lo cual cumple el punto 8c. Se completó con pruebas por niveles (unitarias por servicio, API/UI entre servicios) y linting/análisis estático obligatorio (Checkstyle/Spotless y ESLint). **Corregido.**
9. **Guideline 9 — Branching y Merging:** No se mencionaba estrategia de ramas ni CI. Se añadió flujo `feature/*` y `bugfix/*`, protección de `main`, checks visibles en PRs y bloqueo por fallos de tests o linting (GitHub Actions). **Corregido.**
10. **Guideline 10 — Makefile con Targets Comunes:** No existía en la documentación original. Se definió el `Makefile` estándar con `start`, `stop`, `build`, `clean`, `test` (y targets auxiliares para subsistemas). **Corregido.**

### 3. SEED(S): Actores, JTBD, Job Stories, Secuencias y Queries/Actions (Clase 3)
- Se separaron los **JTBD** (`JTBD/JTBD.md`) de las **Job Stories** (`JobStories/JS-01..JS-06`).
- Se agregó cobertura del actor **Cliente / Capitán de Equipo** (JTBD-06 y JS-06) que figuraba en la tabla de actores pero estaba huérfano en requisitos y Job Stories.
- Se corrigió la inconsistencia de endpoints entre la sección 6.3 (`POST /api/v1/sesiones-juego/{id}/solicitar-liquidacion`) y la sección 6.4 (`POST /api/v1/sesiones-juego/{id}/liquidar`), unificando el contrato en `POST /api/v1/sesiones-juego/{id}/solicitar-liquidacion` y agregándolo formalmente al catálogo de `QueriesActions/` junto con `GET /internal/v1/liquidaciones/{id}`.
- Se añadió la sección de especificación **OpenAPI (OAS)** en `QueriesActions/QueriesActions.md`.

### 4. ADRs y Patrones de Datos (Clases 1 y 5)
- Los 8 ADRs originales pasaron de ser filas de tabla a documentos individuales completos con **Estado, Contexto, Decisión, Alternativas consideradas y Consecuencias**, y se añadió **ADR-009** para el Developer Workspace y la excepción al Guideline 3.
- En `EventStorming/07_patrones_de_interaccion.md` se vinculó explícitamente el diseño con la Clase 5 (*Data Embedding* mediante snapshots inmutables en `detalles_liquidacion`, comparación con *Sagas*, *Event Sourcing* y *CQRS*).
