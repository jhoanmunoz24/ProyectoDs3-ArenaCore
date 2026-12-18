# Cómo instalar y hacer funcionar ArenaCore (Developer Workspace)

Esta guía describe el flujo real del **Umbrella Workspace** de ArenaCore: un repositorio contenedor con submódulos Git para los microservicios, `Makefile`, scripts y `docker-compose.yml` de orquestación local. No hay frontend ni código de aplicación en este repositorio.

---

## 1. Requisitos del host

- Git con submódulos.
- Docker Engine + Docker Compose v2.20 o superior (o Podman con proveedor Compose compatible).
- `make`, `bash`, `curl`, `jq` (para scripts).
- Opcional: Java 21 / Maven solo si se trabaja fuera de contenedores.

Todo el backend se compila y ejecuta dentro de contenedores; no hace falta instalar Java, Maven ni PostgreSQL en el host.

---

## 2. Clonar el workspace

```bash
git clone --recurse-submodules https://github.com/jhoanmunoz24/ProyectoDs3-ArenaCore.git
cd ProyectoDs3-ArenaCore
```

Si el clon se hizo sin submódulos:

```bash
git submodule update --init --recursive
```

O mediante script:

```bash
./scripts/clone-all.sh              # inicializa/actualiza submódulos del checkout actual
./scripts/clone-all.sh ../arenacore # clona con --recurse-submodules en ../arenacore
```

Para la rama de trabajo `fix/microservices-isolation`:

```bash
ARENACORE_BRANCH=fix/microservices-isolation ./scripts/clone-all.sh /tmp/arenacore-test
```

> **Billing pendiente:** la rama de Billing aún no está publicada por falta de permisos en su remoto; el Umbrella actual incluye Identity, Courts y Equipment. Ver la nota del [README principal](../README.md).

---

## 3. Arranque rápido con Makefile

```bash
cp .env.example .env   # opcional; sin .env se usan los defaults de cada servicio
make up
make ps
```

| Target | Qué hace |
| --- | --- |
| `make network` | Crea `arenacore-net` si no existe. |
| `make clone` | Inicializa o actualiza submódulos (`DEST=...` clona un workspace nuevo). |
| `make up` | Red + `docker compose up --build -d`. |
| `make down` | Baja contenedores conservando volúmenes. |
| `make logs` | Logs en vivo. |
| `make ps` | Estado de contenedores. |
| `make smoke` | Smoke test end-to-end. |
| `make resilience` | Prueba de resiliencia (detiene Equipment por defecto). |
| `make clean` | `docker compose down -v --remove-orphans`. |

El `docker-compose.yml` raíz usa `include:` de los compose de cada submódulo; no define servicios propios.

---

## 4. Puertos y endpoints

| Servicio | URL local | Healthcheck | BD / Puerto host |
| --- | --- | --- | --- |
| Identity | `http://localhost:8081` | `GET /actuator/health` | `db_identity` / `55431` |
| Courts | `http://localhost:8080` | `GET /actuator/health` | `db_courts` / `55432` |
| Equipment | `http://localhost:8082` | `GET /actuator/health` | `db_equipment` / `55435` |
| Billing | `http://localhost:8083` | `GET /actuator/health` | `db_billing` / `55434` |

JWKS público de Identity: `http://localhost:8081/.well-known/jwks.json`.

Si un puerto host está ocupado, cámbialo en `.env`; los puertos internos de la red no cambian.

---

## 5. Modo servicio individual

Cada microservicio es autocontenido y tiene su propio `docker-compose.yml`:

```bash
cd services/courts
docker compose up --build -d
curl http://localhost:8080/actuator/health
docker compose down
```

- Crear la red una vez: `docker network create arenacore-net` o `make network`.
- Si faltan otros servicios, las llamadas internas fallan de forma controlada (`502`/`503` JSON) sin tumbar el proceso.
- No se debe levantar a la vez el compose de un servicio y el del Umbrella (colisión de nombres de contenedor y puertos).

---

## 6. Pruebas

```bash
make smoke
make resilience
./scripts/resilience-test.sh billing
```

- `smoke-test.sh`: health de los 4 servicios, JWKS, login admin/operador, GET autenticados y flujo reserva → check-in → préstamo → devolución → liquidación → pago/comprobante → cierre de sesión/caja.
- `resilience-test.sh`: detiene Equipment o Billing, verifica error controlado en Courts, confirma que Courts sigue healthy y que se recupera al reiniciar el servicio.

---

## 7. Actualizar submódulos

```bash
git submodule update --remote --merge
# o dentro de services/<servicio>: git fetch && git pull --ff-only
git add services/<servicio>
git commit -m "chore(umbrella): update <servicio> submodule"
```

---

## 8. Troubleshooting y entorno Fedora/SELinux/Podman

- **SELinux en Fedora:** los bind mounts de init scripts usan `:Z`. Con Podman usa un proveedor Compose compatible.
- **`credsStore: desktop` en `~/.docker/config.json`:** puede romper `docker compose build` con errores de credenciales/gpg. Retira esa línea del `config.json` (haz copia de seguridad) o usa un `DOCKER_CONFIG` temporal con `{}`.
- **Red faltante:** `make network`.
- **Cambios en scripts de init SQL/roles:** solo se aplican con volumen vacío; usa `make clean`.
- **Billing sin submódulo:** se puede levantar su repo local sobre `arenacore-net` mientras su rama no se publique.
