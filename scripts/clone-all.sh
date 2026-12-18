#!/usr/bin/env bash
# Clona el Umbrella Workspace con sus submódulos o inicializa los submódulos
# de un checkout existente.
#
# Uso:
#   ./scripts/clone-all.sh [DESTINO]
#
# Variables opcionales:
#   ARENACORE_REPO_URL  URL del repo Umbrella (default GitHub jhoanmunoz24)
#   ARENACORE_BRANCH    Rama a clonar cuando se indica DESTINO (default main)
set -euo pipefail

REPO_URL="${ARENACORE_REPO_URL:-https://github.com/jhoanmunoz24/ProyectoDs3-ArenaCore.git}"
BRANCH="${ARENACORE_BRANCH:-main}"
DEST="${1:-}"

if [[ -n "$DEST" ]]; then
  if [[ -e "$DEST" ]]; then
    echo "ERROR: el destino '$DEST' ya existe. Elige otro o ejecuta el script sin argumentos para actualizar submódulos en el checkout actual." >&2
    exit 1
  fi
  echo ">> Clonando $REPO_URL (rama $BRANCH) con --recurse-submodules en $DEST"
  git clone --recurse-submodules --branch "$BRANCH" "$REPO_URL" "$DEST"
  echo ">> Listo. Siguiente paso:"
  echo "   cd \"$DEST\" && cp .env.example .env && make up"
else
  if [[ ! -d .git && ! -f .git ]]; then
    echo "ERROR: el directorio actual no es un repositorio Git. Indica un DESTINO para clonar." >&2
    exit 1
  fi
  echo ">> Inicializando/actualizando submódulos del checkout actual"
  git submodule sync --recursive
  git submodule update --init --recursive
  git submodule status
fi
