# Modelado Técnico y de Arquitectura — ArenaCore

Esta carpeta contiene el modelado detallado de bases de datos, arquitectura de microservicios, componentes internos, contratos REST, diagramas y despliegue de **ArenaCore**:

| # | Archivo | Contenido |
| :--- | :--- | :--- |
| 01 | [01_MODELO_DB_COURTS.md](01_MODELO_DB_COURTS.md) | Modelo de datos de `db_courts` (`courts-service`). |
| 02 | [02_MODELO_DB_IDENTITY.md](02_MODELO_DB_IDENTITY.md) | Modelo de datos de `db_identity` (`identity-service`). |
| 03 | [03_MODELO_DB_EQUIPMENT.md](03_MODELO_DB_EQUIPMENT.md) | Modelo de datos de `db_equipment` (`equipment-service`). |
| 04 | [04_MODELO_DB_BILLING.md](04_MODELO_DB_BILLING.md) | Modelo de datos de `db_billing` (`billing-service`). |
| 05 | [05_DICCIONARIO_DATOS_COMPLETO.md](05_DICCIONARIO_DATOS_COMPLETO.md) | Diccionario consolidado de entidades, referencias UUID e invariantes. |
| 06 | [06_MODELO_ARQUITECTURA_MICROSERVICIOS.md](06_MODELO_ARQUITECTURA_MICROSERVICIOS.md) | Vista arquitectónica de los 4 microservicios, puertos y seguridad. |
| 07 | [07_COMPONENTES_INTERNOS.md](07_COMPONENTES_INTERNOS.md) | Controladores REST y organización interna por microservicio. |
| 08 | [08_COMUNICACION_Y_CONTRATOS_REST.md](08_COMUNICACION_Y_CONTRATOS_REST.md) | Comunicación entre componentes, contratos REST, JWKS e idempotencia. |
| 09 | [09_DIAGRAMAS_PLANTUML_MERMAID.md](09_DIAGRAMAS_PLANTUML_MERMAID.md) | Diagramas PlantUML y Mermaid de arquitectura y persistencia aislada. |
| 10 | [10_DESPLIEGUE.md](10_DESPLIEGUE.md) | Topología de contenedores Docker Compose, puertos, healthchecks y migraciones. |
| 11 | [11_DIFERENCIAS_ENTRE_DISENO_E_IMPLEMENTACION.md](11_DIFERENCIAS_ENTRE_DISENO_E_IMPLEMENTACION.md) | Brechas conocidas, decisiones pendientes y diferencias entre el diseño ideal (guía) y el MVP. |
| — | [MODELADO_TECNICO_COMPLETO_ARENACORE.md](MODELADO_TECNICO_COMPLETO_ARENACORE.md) | Resumen ejecutivo del modelado técnico y reglas de negocio confirmadas. |
