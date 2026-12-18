#!/usr/bin/env bash
# Prueba de resiliencia de ArenaCore.
# Detiene Equipment o Billing, comprueba que Courts responde un error controlado
# (502/503 JSON), que Courts sigue healthy y que se recupera al reiniciar el servicio.
#
# Uso:
#   ./scripts/resilience-test.sh [equipment|billing]   (default: equipment)
set -euo pipefail

TARGET="${1:-equipment}"
case "$TARGET" in
  equipment) TARGET_CONTAINER="arenacore-equipment-service" ;;
  billing)   TARGET_CONTAINER="arenacore-billing-service" ;;
  *) echo "Uso: $0 [equipment|billing]" >&2; exit 2 ;;
esac

IDENTITY_URL="${IDENTITY_URL:-http://localhost:8081}"
COURTS_URL="${COURTS_URL:-http://localhost:8080}"
EQUIPMENT_URL="${EQUIPMENT_URL:-http://localhost:8082}"
BILLING_URL="${BILLING_URL:-http://localhost:8083}"
OPERATOR_EMAIL="${OPERATOR_EMAIL:-operador@arenacore.local}"
OPERATOR_PASSWORD="${OPERATOR_PASSWORD:-Operador1234!}"

CANCHA_ID="22222222-2222-2222-2222-222222222201"

TMP="$(mktemp -d)"
STOPPED=0
cleanup() {
  rm -rf "$TMP"
  if [[ "$STOPPED" == "1" ]]; then
    echo ">> Asegurando reinicio de $TARGET_CONTAINER..."
    docker start "$TARGET_CONTAINER" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

HTTP_CODE=""
BODY=""

fail() {
  echo "FALLO: $*" >&2
  if [[ -n "$BODY" ]]; then
    echo "Respuesta (HTTP $HTTP_CODE):" >&2
    printf '%s\n' "$BODY" | head -c 1200 >&2
    echo >&2
  fi
  exit 1
}
ok() { echo "  OK  $*"; }
step() { echo "==> $*"; }

call() {
  local method="$1" url="$2" token="${3:-}" data="${4:-}" idem="${5:-}"
  local -a args=(
    --silent --show-error
    --output "$TMP/body"
    --write-out '%{http_code}'
    --max-time 20
    --request "$method" "$url"
    --header 'Accept: application/json'
  )
  [[ -n "$token" ]] && args+=(--header "Authorization: Bearer $token")
  [[ -n "$idem" ]] && args+=(--header "Idempotency-Key: $idem")
  if [[ -n "$data" ]]; then
    args+=(--header 'Content-Type: application/json' --data "$data")
  fi
  HTTP_CODE=$(curl "${args[@]}") || fail "sin respuesta de $method $url"
  BODY=$(cat "$TMP/body")
}

expect_status() {
  local expected="$1" label="$2"
  [[ "$HTTP_CODE" == "$expected" ]] || fail "$label: se esperaba HTTP $expected y se recibio HTTP $HTTP_CODE"
  ok "$label (HTTP $HTTP_CODE)"
}

esperar_healthy() {
  local contenedor="$1" estado=""
  for _ in $(seq 1 60); do
    estado=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$contenedor" 2>/dev/null || echo "starting")
    [[ "$estado" == "healthy" ]] && return 0
    sleep 2
  done
  fail "$contenedor no llego a healthy (estado: $estado)"
}

UNIQUE="$(date +%s)-$RANDOM"
FECHA="$(date -d "+$((400 + RANDOM % 3000)) days" +%F)"

echo "=============================================="
echo " ArenaCore - Resilience Test (detener $TARGET)"
echo "=============================================="

step "1. Verificar stack completo healthy"
for svc in identity courts equipment billing; do
  case "$svc" in
    identity) url="$IDENTITY_URL" ;;
    courts) url="$COURTS_URL" ;;
    equipment) url="$EQUIPMENT_URL" ;;
    billing) url="$BILLING_URL" ;;
  esac
  call GET "$url/actuator/health"
  expect_status 200 "health $svc"
done

step "2. Login de operador"
call POST "$IDENTITY_URL/api/auth/login" "" \
  "$(jq -nc --arg email "$OPERATOR_EMAIL" --arg password "$OPERATOR_PASSWORD" '{email:$email,password:$password}')"
expect_status 200 "login operador"
TOKEN=$(jq -r '.accessToken // empty' <<<"$BODY")
[[ -n "$TOKEN" ]] || fail "login no devolvio accessToken"

step "3. Crear reserva y check-in (sesion ACTIVA) con el stack sano"
RESERVA_BODY=$(jq -nc --arg cancha "$CANCHA_ID" --arg fecha "$FECHA" \
  '{canchaId:$cancha,nombreCapitan:"Capitan Resiliencia",telefonoCapitan:"3007654321",nombreEquipo:"Equipo Resiliencia",fecha:$fecha,horaInicio:"11:00",duracionHoras:1,abonoCop:0}')
call POST "$COURTS_URL/api/v1/reservas" "$TOKEN" "$RESERVA_BODY" "resil-res-$UNIQUE"
expect_status 201 "crear reserva"
RESERVA_ID=$(jq -er '.id' <<<"$BODY")

call POST "$COURTS_URL/api/v1/sesiones-juego/checkin" "$TOKEN" \
  "$(jq -nc --arg rid "$RESERVA_ID" '{reservaId:$rid}')" "resil-chk-$UNIQUE"
expect_status 201 "check-in"
SESION_ID=$(jq -er '.id' <<<"$BODY")

step "4. Detener $TARGET_CONTAINER y provocar llamada desde Courts"
docker stop "$TARGET_CONTAINER" >/dev/null
STOPPED=1
ok "contenedor $TARGET_CONTAINER detenido"

call POST "$COURTS_URL/api/v1/sesiones-juego/$SESION_ID/solicitar-liquidacion" "$TOKEN" "" "resil-liq-fail-$UNIQUE"
if [[ "$HTTP_CODE" != "503" && "$HTTP_CODE" != "502" ]]; then
  fail "Courts debia responder error controlado 502/503 al faltar $TARGET"
fi
if ! jq -e '(.status == 502 or .status == 503) and (.message | length > 0)' >/dev/null 2>&1 <<<"$BODY"; then
  fail "la respuesta de Courts no es un error JSON controlado 502/503"
fi
ok "Courts respondio error controlado ${HTTP_CODE}: $(jq -r '.message' <<<"$BODY")"

call GET "$COURTS_URL/actuator/health"
expect_status 200 "Courts sigue healthy con $TARGET caido"
if ! jq -e '.status == "UP"' >/dev/null 2>&1 <<<"$BODY"; then
  fail "Courts /actuator/health no reporta UP"
fi
ok "Courts /actuator/health reporta UP"

step "5. Reiniciar $TARGET_CONTAINER y verificar recuperacion"
docker start "$TARGET_CONTAINER" >/dev/null
esperar_healthy "$TARGET_CONTAINER"
STOPPED=0
ok "$TARGET_CONTAINER healthy de nuevo"

call POST "$COURTS_URL/api/v1/sesiones-juego/$SESION_ID/solicitar-liquidacion" "$TOKEN" "" "resil-liq-ok-$UNIQUE"
expect_status 200 "Courts reintenta solicitud de liquidacion tras recuperar $TARGET"
LIQUIDACION_ID=$(jq -er '.id' <<<"$BODY")
if ! jq -e '.estado == "PENDIENTE"' >/dev/null 2>&1 <<<"$BODY"; then
  fail "la liquidacion generada tras la recuperacion no esta PENDIENTE"
fi
ok "liquidacion generada: $LIQUIDACION_ID"

echo
echo "=============================================="
echo " RESILIENCE TEST OK (target: $TARGET)"
echo " Sesion:      $SESION_ID"
echo " Liquidacion: $LIQUIDACION_ID"
echo "=============================================="
