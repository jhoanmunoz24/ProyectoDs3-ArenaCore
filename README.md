# ⚽ ArenaCore — Umbrella Workspace

Repositorio contenedor para desarrollo local de **ArenaCore**, un sistema de gestión de canchas sintéticas compuesto por cuatro microservicios Spring Boot independientes y su interfaz web en React.

## 📦 Repositorios individuales por microservicio

Los cuatro microservicios de ArenaCore fueron separados en repositorios individuales en GitHub para facilitar su desarrollo, despliegue y versionamiento autónomo. Cada repositorio independiente contiene su código fuente, migraciones Flyway autocontenidas en `src/main/resources/db/migration/`, `Dockerfile` y su propia configuración:

| Microservicio | Puerto | Base de datos | Submódulo en este repo | Repositorio independiente |
| --- | :---: | --- | --- | --- |
| **arenacore-identity-service** | 8081 | `db_identity` | `services/identity` | [https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Identity.git](https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Identity.git) |
| **arenacore-courts-service** | 8080 | `db_courts` | `services/courts` | [https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Courts.git](https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Courts.git) |
| **arenacore-equipment-service** | 8082 | `db_equipment` | `services/equipment` | [https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Equipment.git](https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Equipment.git) |
| **arenacore-billing-service** | 8083 | `db_billing` | `services/billing` *(pendiente)* | [https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Billing.git](https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Billing.git) |

> Este repositorio principal (`ProyectoDs3-ArenaCore`) centraliza la orquestación local con Docker Compose, los submódulos en `services/`, la interfaz gráfica web en `frontend/`, las especificaciones OpenAPI en `docs/openapi/` y toda la documentación del proyecto.

---

Este repo **no contiene lógica de negocio ni código Java de los microservicios**. Solo contiene:

- Orquestación local (`docker-compose.yml`, `Makefile`).
- Configuración de submódulos Git (`services/identity`, `services/courts`, `services/equipment` y, cuando esté publicada su rama, `services/billing`).
- Interfaz gráfica web en React + TypeScript (`frontend/`) para operar y visualizar el flujo completo de los 4 microservicios.
- Scripts operativos (`scripts/clone-all.sh`, `scripts/smoke-test.sh`, `scripts/resilience-test.sh`).
- Documentación, contratos OpenAPI (`docs/openapi/`) y entregables del proyecto (`ADRs/`, `docs/`, `Backlog/`, `EventStorming/`, `JobStories/`, `JTBD/`, `QueriesActions/`, `Secuencias/`).

El código, `Dockerfile`, `pom.xml`, migraciones Flyway, script de inicialización de BD y `docker-compose.yml` propio de cada microservicio viven en su **repositorio standalone**, que es la fuente de verdad.

### Estado de submódulos (`fix/microservices-isolation`)

> **Billing pendiente:** el repo local `../ProyectoDs3-ArenaCore-Billing` ya tiene su rama `fix/microservices-isolation` con compose propio, init script y `.env.example`, pero en el remoto solo está publicada `main` (sin permisos de push todavía en esa rama). Por la regla de no apuntar submódulos a commits inexistentes en el remoto, el Umbrella aún no incluye `services/billing` ni el `include:` de su compose.
> Cuando se otorguen permisos de escritura y se publique la rama, completar con:
> ```bash
> git submodule add -b fix/microservices-isolation \
>   https://github.com/saesgru1025-design/ProyectoDs3-ArenaCore-Billing.git services/billing
> # y descomentar la entrada de billing en docker-compose.yml
> ```
> Mientras tanto, Billing puede levantarse desde su checkout local sobre la misma red `arenacore-net` para ejecutar el smoke test completo.

---

## Requisitos

- **Git** con soporte de submódulos.
- **Docker Engine** + **Docker Compose v2.20 o superior** (se usa `include:` de Compose).
- **make**, **bash**, **curl** y **jq** para el Makefile y los scripts.
- Opcional: **Podman** con un proveedor Compose compatible (`podman compose` o `docker-compose`).
- No se requiere Java 21 ni Maven en el host: todo compila y corre en contenedores.

---

## Clonar el Umbrella con submódulos

```bash
git clone --recurse-submodules https://github.com/jhoanmunoz24/ProyectoDs3-ArenaCore.git
cd ProyectoDs3-ArenaCore
```

Si ya clonaste sin submódulos, o acabas de cambiar de rama:

```bash
git submodule update --init --recursive
# o
./scripts/clone-all.sh
```

Para clonar desde cero en otra carpeta con el script (usa `--recurse-submodules`):

```bash
./scripts/clone-all.sh /ruta/destino
```

Por defecto clona `main`. Para probar esta rama de trabajo sin mergear:

```bash
ARENACORE_BRANCH=fix/microservices-isolation ./scripts/clone-all.sh /tmp/arenacore-clone
```

`make clone` inicializa/actualiza los submódulos en el checkout actual; `make clone DEST=/ruta/destino` clona un workspace nuevo.

---

## Levantar todo

```bash
cp .env.example .env   # opcional: los compose de cada servicio traen defaults funcionales
make up                # crea la red arenacore-net si falta y ejecuta docker compose up --build -d
make ps
```

Comandos del Makefile:

| Target | Descripción |
| --- | --- |
| `make network` | Crea la red Docker externa `arenacore-net` si no existe. |
| `make clone` | Inicializa/actualiza submódulos (`DEST=...` clona un workspace nuevo). |
| `make up` | Crea la red, construye imágenes y levanta los contenedores. |
| `make down` | Detiene y elimina contenedores conservando volúmenes. |
| `make logs` | Logs en seguimiento de todos los servicios. |
| `make ps` | Estado de los contenedores. |
| `make smoke` | Ejecuta `scripts/smoke-test.sh` (requiere los 4 servicios arriba). |
| `make resilience` | Ejecuta `scripts/resilience-test.sh` (por defecto detiene Equipment). |
| `make clean` | `docker compose down -v --remove-orphans`: borra contenedores, volúmenes y la clave RSA persistida. |

---

## Puertos y endpoints

| Servicio | URL host | Healthcheck | BD | Puerto host BD |
| --- | --- | --- | --- | --- |
| Identity | `http://localhost:8081` | `GET /actuator/health` | `db_identity` | `55431` |
| Courts | `http://localhost:8080` | `GET /actuator/health` | `db_courts` | `55432` |
| Equipment | `http://localhost:8082` | `GET /actuator/health` | `db_equipment` | `55435` |
| Billing | `http://localhost:8083` | `GET /actuator/health` | `db_billing` | `55434` |

El endpoint de salud es **`/actuator/health`** en los cuatro servicios. El JWKS público de Identity está en `http://localhost:8081/.well-known/jwks.json`.

---

## Variables y secretos

- Copia `.env.example` a `.env` en la raíz del Umbrella. Compose interpola las variables de los compose incluidos con ese `.env`; si no existe, se usan los defaults de cada servicio.
- Cada repo standalone tiene además su propio `.env.example` con el detalle de sus variables.
- **Nunca versiones `.env`, claves privadas (`*.pem`, `*.key`) ni `target/`**.

Variables compartidas importantes:

| Variable | Default | Nota |
| --- | --- | --- |
| `POSTGRES_SUPERUSER` / `POSTGRES_SUPERUSER_PASSWORD` | `postgres` / `arenacore_pg_root` | Credenciales maestras de inicialización de las 4 BD. |
| `IDENTITY_*`, `COURTS_*`, `EQUIPMENT_*`, `BILLING_*` (`_MIGRATOR_USER/PASSWORD`, `_APP_USER/PASSWORD`) | ver `.env.example` | Roles separados Flyway vs JPA (RNF-02). Deben coincidir con los init scripts al crear volúmenes. |
| `BOOTSTRAP_ADMIN_EMAIL/PASSWORD`, `BOOTSTRAP_OPERATOR_EMAIL/PASSWORD` | `admin@arenacore.local` / `Admin1234!`, `operador@arenacore.local` / `Operador1234!` | Usuarios iniciales de Identity. |
| `INTERNAL_CLIENT_COURTS_SECRET` | `courts-internal-secret-2026` | Debe coincidir entre Identity y Courts. |
| `INTERNAL_CLIENT_EQUIPMENT_SECRET` | `equipment-internal-secret-2026` | Debe coincidir entre Identity y Equipment. |
| `INTERNAL_CLIENT_BILLING_SECRET` | `billing-internal-secret-2026` | Reservado para el cliente técnico de Billing. |
| `ARENACORE_JWT_PRIVATE_KEY_PATH` | `/app/keys/jwt-private.pem` | Clave RSA persistida en el volumen nombrado `identity_jwt_keys`; nunca se versiona. |

Identity genera y persiste su clave RSA en la primera ejecución y la reutiliza en arranques posteriores (`kid` estable derivado de la clave). Si se ejecuta `make clean` (`down -v`), se borra el volumen y se generará una clave nueva.

### Variables internas

Los compose de cada servicio ya definen las URLs internas por hostname de la red `arenacore-net`:

- `ARENACORE_SECURITY_JWKS_URI=http://identity-service:8081/.well-known/jwks.json`
- `ARENACORE_IDENTITY_URL=http://identity-service:8081`
- `ARENACORE_COURTS_URL=http://courts-service:8080`
- `ARENACORE_EQUIPMENT_URL=http://equipment-service:8082`
- `ARENACORE_BILLING_URL=http://billing-service:8083`

---

## Probar cada servicio solo

Cada repo standalone corre aislado (servicio + su PostgreSQL) con su propio compose:

```bash
cd services/identity   # o services/courts, services/equipment
docker compose up --build -d
curl http://localhost:8081/actuator/health
docker compose down
```

- La primera vez en el host: `docker network create arenacore-net` (o `make network`).
- Cuando faltan otros servicios, las llamadas internas fallan de forma controlada con `502`/`503` en JSON; el servicio sigue respondiendo su `/actuator/health`.
- **No ejecutes a la vez el compose de un servicio y el del Umbrella**: los nombres de contenedor y puertos son fijos y colisionarían. Detén el Umbrella (`make down`) antes de levantar uno solo.
- Mientras Billing esté pendiente de publicación, se puede levantar su repo local sobre la misma red sin colisión con el Umbrella actual:
  ```bash
  cd ../ProyectoDs3-ArenaCore-Billing
  docker compose up --build -d
  ```

---

## Pruebas

### Smoke test end-to-end

Con los 4 servicios arriba:

```bash
make smoke
# o
./scripts/smoke-test.sh
```

Valida health de los 4 servicios, JWKS, rechazo sin token, login admin/operador, GET autenticados, y el flujo cruzado completo: reserva → check-in → préstamo → devolución → solicitud de liquidación → pago/comprobante → cierre de sesión de juego/caja.

### Prueba de resiliencia

```bash
make resilience
# o para probar el otro destino:
./scripts/resilience-test.sh billing
```

Detiene Equipment (o Billing), verifica que Courts responde error controlado `502`/`503` JSON, que Courts sigue `UP` en `/actuator/health`, y que al reiniciar el servicio se recupera y la operación se completa. El script reinicia el contenedor detenido incluso si falla.

---

## Actualizar submódulos

```bash
# Traer los commits de la rama configurada en .gitmodules para cada submódulo
git submodule update --remote --merge

# O dentro de un submódulo:
cd services/courts
git fetch origin
git checkout fix/microservices-isolation
git pull --ff-only
cd ../..
git add services/courts
git commit -m "chore(umbrella): update courts submodule"
```

Cada submódulo está configurado en la rama `fix/microservices-isolation` (ver `.gitmodules`).

---

## Solución de problemas

- **Red `arenacore-net` no encontrada:** ejecuta `make network` o `docker network create arenacore-net`.
- **Fedora / SELinux:** los bind mounts de los init scripts usan `:Z`. Si usas Podman en un host con SELinux enforcing, usa un proveedor Compose compatible y verifica que el contexto del proyecto tenga permisos de lectura/escritura sobre los volúmenes de Docker/Podman.
- **Error de credenciales al hacer `docker compose build` en Fedora:** si `~/.docker/config.json` contiene `"credsStore": "desktop"` puede fallar con `error getting credentials ... gpg: public key decryption failed` o similar. Edita `~/.docker/config.json` y **retira la línea `"credsStore": "desktop"`** (haz copia de seguridad del archivo primero). Alternativa temporal:
  ```bash
  echo '{}' > /tmp/docker-config.json
  DOCKER_CONFIG=/tmp docker compose up --build -d
  ```
- **Puerto ocupado:** ajusta el puerto host en tu `.env` (`IDENTITY_PORT`, `COURTS_PORT`, `EQUIPMENT_PORT`, `BILLING_PORT`, `DB_*_PORT`). Los puertos internos de la red y las URLs entre servicios no cambian.
- **Cambios en init scripts no se aplican:** los scripts de `/docker-entrypoint-initdb.d` solo corren con el volumen de datos vacío. Usa `make clean` y vuelve a levantar.
- **Billing no arranca con el Umbrella:** esperado mientras su rama no se publique e incluya como submódulo (ver nota al inicio).

---

## Documentación y entregables

| Recurso | Contenido |
| --- | --- |
| [ADRs/](ADRs/README.md) | Decisiones de arquitectura (`ADR-001` a `ADR-009`). |
| [docs/modelado/](docs/modelado/README.md) | Modelos de BD, diccionario de datos, arquitectura, contratos, diagramas y despliegue. |
| [EventStorming/](EventStorming/README.md) | Event Storming bottom-up y `context_map.puml`. |
| [JobStories/](JobStories/README.md) | Job Stories `JS-01` a `JS-06`. |
| [JTBD/](JTBD/JTBD.md) | Jobs To Be Done. |
| [Secuencias/](Secuencias/Secuencias.md) | Diagramas de secuencia PlantUML. |
| [QueriesActions/](QueriesActions/QueriesActions.md) | Catálogo de Queries, Actions y base OpenAPI. |
| [Backlog/](Backlog/Backlog.md) | Épicas, historias, RNF y criterios de aceptación. |
| [Como instalar y hacer funcionar el programa/](Como%20instalar%20y%20hacer%20funcionar%20el%20programa/README.md) | Guía de Developer Workspace actualizada para el Umbrella. |
| [frontend/](frontend/README.md) | Interfaz gráfica web en React + TypeScript para ejecutar el flujo completo de los 4 microservicios. |
| [docs/openapi/](docs/openapi/) | Especificaciones OpenAPI 3 de `identity`, `courts`, `equipment` y `billing`. |
| `services/<servicio>/openapi.yaml` | Contrato OpenAPI de cada microservicio (en su repo standalone). |
| `infra/postgres/` | Documentación histórica de infraestructura de persistencia local. |

---

## Equipo

| Integrante | Código | GitHub |
| --- | --- | --- |
| Samuel Grajales | 2369226 | [@saesgru1025-design](https://github.com/saesgru1025-design) |
| Jhoan Muñoz | 2369293 | [@jhoanmunoz24](https://github.com/jhoanmunoz24) |
| Cristian Ospina | 2460625 | Pendiente |
| Fabián Camayo | 2266995 | Pendiente |

**Institución:** Universidad del Valle — Facultad de Ingeniería, Escuela de Ingeniería de Sistemas y Computación.
**Asignatura:** Desarrollo de Software III.
**Docente:** Gustavo Adolfo Osorio.
