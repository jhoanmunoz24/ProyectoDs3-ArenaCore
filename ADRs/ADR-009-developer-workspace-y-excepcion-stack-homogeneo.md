# ADR-009: Estándar de Developer Workspace (Cap. 8) y Excepción Controlada al Guideline 3

- **Estado:** Aceptado
- **Fecha:** 2026-11-26
- **Referencia Metodológica:** *Microservices: Up and Running* — Capítulo 8 (*Developer Workspace*, 10 Workspace Guidelines).

## Contexto
La guía de la Clase 8 establece **10 Workspace Guidelines** para garantizar un *Developer Experience* reproducible (setup en menos de 1 hora, Docker como única dependencia, portabilidad local/remota, workspace heterogéneo / *Rule of Twos*, modo Single vs. Subsystem, bases de datos locales, *multistage builds*, migraciones automatizadas, pruebas automatizadas, *branching/merging* y `Makefile` estándar).

Al auditar ArenaCore contra el **Guideline 3 (Workspace Heterogéneo — *Rule of Twos*)**, se identificó que actualmente el **100% de los 4 microservicios backend usan Java 21 + Spring Boot 3.5.14** y el **100% de las 4 bases de datos usan PostgreSQL 16**. La guía advierte explícitamente que estandarizar el 100% en un único stack suele ser señal de un enfoque rígido y recomienda al menos 2 alternativas en producción para componentes críticos.

## Decisión
1. **Adoptar íntegramente los Guidelines 1, 2, 4, 5, 6, 7, 8, 9 y 10** en el entorno de desarrollo de ArenaCore (detallados en [Cómo instalar y hacer funcionar el programa](../Como%20instalar%20y%20hacer%20funcionar%20el%20programa/README.md)):
   - Docker + Docker Compose como única dependencia del host.
   - `Makefile` estándar con targets `start`, `stop`, `build`, `clean`, `test`.
   - Dockerfiles *multistage* (`dev` con *hot-reloading*/debugger y `prod` *slim*).
   - Perfiles de Docker Compose para levantar **un solo microservicio** o un **subsistema** (*umbrella project*).
   - Migraciones Flyway con soporte para *sample data* por entorno.
   - Pruebas automatizadas (JUnit + Cucumber/Gherkin), linting y protección de rama `main` vía CI.
2. **Documentar una excepción controlada y temporal al Guideline 3 (*Rule of Twos*) para el MVP:**
   - Se mantiene Java 21 + Spring Boot y PostgreSQL 16 en los 4 servicios backend durante el MVP académico (aunque el ecosistema ya incluye TypeScript/Node.js en el Frontend) para reducir la carga cognitiva de un equipo de 4 estudiantes y asegurar la entrega en 4 sprints.
   - **Compromiso arquitectónico:** El *workspace* (Docker + `Makefile` + contratos OpenAPI/REST) **NO acopla** el proyecto a Java ni a PostgreSQL. Cualquier servicio futuro o reescritura puede introducir un segundo stack (por ejemplo: **Node.js/TypeScript** o **Go** para un servicio de notificaciones/agenda I/O-bound, o **Redis** para caché distribuida / **MongoDB** para auditoría de eventos) sin cambiar los comandos `make start/stop/build/test`.

## Alternativas Consideradas
- **Reescribir de inmediato `equipment-service` en Node.js/Go y MongoDB durante el Sprint 1:** Descartada por riesgo de retraso académico y curva de aprendizaje simultánea del equipo, aunque queda planteada como evolución recomendada para fase 2.

## Consecuencias
- **Positivas:** Setup rápido (< 1 hora), cero dependencia de JDK/Maven/Node en el host, consistencia operativa en los 4 servicios y preparación real del workspace para heterogeneidad futura.
- **Negativas / Trade-offs:** En el MVP no se ejercita la *Rule of Twos* en el backend ni en motores de base de datos, lo cual queda reconocido explícitamente como deuda técnica controlada y evaluable en fase 2.
