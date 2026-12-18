#!/usr/bin/env bash
# Smoke test end-to-end de ArenaCore.
# Requisitos en el host: bash, curl, jq, date (GNU), docker (solo para opcional).
# Variables opcionales:
#   IDENTITY_URL, COURTS_URL, EQUIPMENT_URL, BILLING_URL
#   ADMIN_EMAIL, ADMIN_PASSWORD, OPERATOR_EMAIL, OPERATOR_PASSWORD
#   CURL_TIMEOUT (segundos por peticion, default 20)
set -euo pipefail

IDENTITY_URL="${IDENTITY_URL:-http://localhost:8081}"
COURTS_URL="${COURTS_URL:-http://localhost:8080}"
EQUIPMENT_URL="${EQUIPMENT_URL:-http://localhost:8082}"
BILLING_URL="${BILLING_URL:-http://localhost:8083}"

ADMIN_EMAIL="${ADMIN_EMAIL:-admin@arenacore.local}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-Admin1234!}"
OPERATOR_EMAIL="${OPERATOR_EMAIL:-operador@arenacore.local}"
OPERATOR_PASSWORD="${OPERATOR_PASSWORD:-Operador1234!}"

CANCHA_ID="22222222-2222-2222-2222-222222222201"
IMPLEMENTO_ID="32222222-2222-2222-2222-222222222201"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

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
    --max-time "${CURL_TIMEOUT:-20}"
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
  if [[ "$HTTP_CODE" != "$expected" ]]; then
    fail "$label: se esperaba HTTP $expected y se recibio HTTP $HTTP_CODE"
  fi
  ok "$label (HTTP $HTTP_CODE)"
}

json_expect() {
  local filter="$1" label="$2"
  if ! jq -e "$filter" >/dev/null 2>&1 <<<"$BODY"; then
    fail "$label: la respuesta no cumple $filter"
  fi
  ok "$label"
}

json_get() {
  local filter="$1" label="$2" value
  value=$(jq -er "$filter" <<<"$BODY" 2>/dev/null) || fail "$label: falta $filter en la respuesta"
  printf '%s' "$value"
}

UNIQUE="$(date +%s)-$RANDOM"
EPOCH="$(date +%s)"
FECHA="$(date -d "+$((400 + EPOCH % 3000)) days" +%F)"

echo "=============================================="
echo " ArenaCore - Smoke Test"
echo " Fecha de reserva: $FECHA"
echo "=============================================="

step "1. Healthchecks /actuator/health"
for svc in identity courts equipment billing; do
  case "$svc" in
    identity) url="$IDENTITY_URL" ;;
    courts) url="$COURTS_URL" ;;
    equipment) url="$EQUIPMENT_URL" ;;
    billing) url="$BILLING_URL" ;;
  esac
  call GET "$url/actuator/health"
  expect_status 200 "health $svc"
  json_expect '.status == "UP"' "health $svc UP"
done

step "2. JWKS y rechazo sin token"
call GET "$IDENTITY_URL/.well-known/jwks.json"
expect_status 200 "GET /.well-known/jwks.json"
json_expect '(.keys | length) > 0' "JWKS con al menos una clave"
KID=$(json_get '.keys[0].kid' "kid JWKS")
ok "kid activo: $KID"

call GET "$COURTS_URL/api/v1/reservas"
expect_status 401 "GET Courts sin token rechazado"

step "3. Login de usuarios bootstrap y GET autenticados"
call POST "$IDENTITY_URL/api/auth/login" "" \
  "$(jq -nc --arg email "$ADMIN_EMAIL" --arg password "$ADMIN_PASSWORD" '{email:$email,password:$password}')"
expect_status 200 "login administrador"
ADMIN_TOKEN=$(jq -r '.accessToken // empty' <<<"$BODY")
[[ -n "$ADMIN_TOKEN" ]] || fail "login administrador no devolvio accessToken"

call POST "$IDENTITY_URL/api/auth/login" "" \
  "$(jq -nc --arg email "$OPERATOR_EMAIL" --arg password "$OPERATOR_PASSWORD" '{email:$email,password:$password}')"
expect_status 200 "login operador"
OPERATOR_TOKEN=$(jq -r '.accessToken // empty' <<<"$BODY")
[[ -n "$OPERATOR_TOKEN" ]] || fail "login operador no devolvio accessToken"

call GET "$IDENTITY_URL/api/users" "$ADMIN_TOKEN"
expect_status 200 "GET Identity /api/users (autenticado admin)"
json_expect 'type == "array" and length >= 2' "usuarios bootstrap listados"

call GET "$COURTS_URL/api/v1/canchas" "$OPERATOR_TOKEN"
expect_status 200 "GET Courts /api/v1/canchas (autenticado)"
json_expect 'type == "array" and length >= 1' "canchas listadas"

call GET "$EQUIPMENT_URL/api/v1/implementos/disponibles" "$OPERATOR_TOKEN"
expect_status 200 "GET Equipment /api/v1/implementos/disponibles (autenticado)"
json_expect 'type == "array" and length >= 1' "implementos disponibles listados"

call GET "$BILLING_URL/api/billing/tarifas/vigentes" "$OPERATOR_TOKEN"
expect_status 200 "GET Billing /api/billing/tarifas/vigentes (autenticado)"
json_expect '.canchas | length >= 1' "tarifas vigentes listadas"

call GET "$BILLING_URL/api/billing/cajas" "$OPERATOR_TOKEN"
expect_status 200 "GET Billing /api/billing/cajas (autenticado)"
json_expect 'type == "array" and length >= 1' "cajas listadas"

step "4. Flujo cruzado: reserva -> check-in"
RESERVA_BODY=$(jq -nc \
  --arg cancha "$CANCHA_ID" \
  --arg fecha "$FECHA" \
  '{canchaId:$cancha,nombreCapitan:"Capitan Smoke",telefonoCapitan:"3001234567",nombreEquipo:"Equipo Smoke",fecha:$fecha,horaInicio:"10:00",duracionHoras:1,abonoCop:0}')

call POST "$COURTS_URL/api/v1/reservas" "$OPERATOR_TOKEN" "$RESERVA_BODY" "smoke-res-$UNIQUE"
expect_status 201 "crear reserva"
RESERVA_ID=$(json_get '.id' "id de reserva")
json_expect '.estado == "CONFIRMADA"' "reserva CONFIRMADA"

CHECKIN_BODY=$(jq -nc --arg reservaId "$RESERVA_ID" '{reservaId:$reservaId}')
call POST "$COURTS_URL/api/v1/sesiones-juego/checkin" "$OPERATOR_TOKEN" "$CHECKIN_BODY" "smoke-chk-$UNIQUE"
expect_status 201 "check-in de reserva"
SESION_ID=$(json_get '.id' "id de sesion")
json_expect '.estado == "ACTIVA"' "sesion ACTIVA"

step "5. Flujo cruzado: prestamo -> devolucion (Equipment valida sesion en Courts)"
PRESTAMO_BODY=$(jq -nc --arg sid "$SESION_ID" --arg imp "$IMPLEMENTO_ID" \
  '{sesionJuegoId:$sid,observaciones:"Smoke test",items:[{implementoId:$imp,cantidad:1}]}')
call POST "$EQUIPMENT_URL/api/v1/prestamos" "$OPERATOR_TOKEN" "$PRESTAMO_BODY" "smoke-pres-$UNIQUE"
expect_status 201 "registrar prestamo"
PRESTAMO_ID=$(json_get '.id' "id de prestamo")
DETALLE_ID=$(json_get '.detalles[0].id' "id de detalle de prestamo")
json_expect '.estado == "ACTIVO"' "prestamo ACTIVO"

DEVOLUCION_BODY=$(jq -nc --arg det "$DETALLE_ID" \
  '{items:[{detallePrestamoId:$det,cantidadDevueltaBuena:1,cantidadDanada:0,cantidadPerdida:0,observacionNovedad:"Devuelto en buen estado"}]}')
call POST "$EQUIPMENT_URL/api/v1/prestamos/$PRESTAMO_ID/devolver" "$OPERATOR_TOKEN" "$DEVOLUCION_BODY"
expect_status 200 "registrar devolucion"
json_expect '.estado == "DEVUELTO"' "prestamo DEVUELTO"
json_expect '.detalles[0].estadoRetorno == "BUENO"' "detalle devuelto en buen estado"

step "6. Flujo cruzado: solicitud de liquidacion (Courts -> Equipment -> Billing)"
call POST "$COURTS_URL/api/v1/sesiones-juego/$SESION_ID/solicitar-liquidacion" "$OPERATOR_TOKEN" "" "smoke-liq-$UNIQUE"
expect_status 200 "solicitar liquidacion"
LIQUIDACION_ID=$(json_get '.id' "id de liquidacion")
SALDO=$(json_get '.saldoPendienteCop' "saldo pendiente")
json_expect '.estado == "PENDIENTE"' "liquidacion PENDIENTE"
if ! jq -e '(.saldoPendienteCop | tonumber) > 0' >/dev/null 2>&1 <<<"$BODY"; then
  fail "la liquidacion debe tener saldo pendiente > 0"
fi
ok "saldo pendiente: $SALDO COP"

step "7. Pago en caja y comprobante"
call POST "$BILLING_URL/api/billing/cajas/sesiones" "$OPERATOR_TOKEN" \
  '{"saldoInicialCop":0}' "smoke-caja-$UNIQUE"
CAJA_SESION_ID=""
if [[ "$HTTP_CODE" == "201" ]]; then
  CAJA_SESION_ID=$(jq -r '.id // empty' <<<"$BODY")
  ok "sesion de caja abierta (HTTP 201)"
elif [[ "$HTTP_CODE" == "409" ]]; then
  ok "ya existia una sesion de caja ABIERTA (HTTP 409); se reutiliza para el pago"
else
  fail "abrir caja: se esperaba HTTP 201 o 409 y se recibio HTTP $HTTP_CODE"
fi

PAGO_BODY=$(jq -nc --arg monto "$SALDO" --arg ref "SMOKE-$UNIQUE" \
  '{metodoPago:"TRANSFERENCIA",referenciaTransaccion:$ref,montoCop:($monto|tonumber)}')
call POST "$BILLING_URL/api/billing/pagos/$LIQUIDACION_ID/resolver" "$OPERATOR_TOKEN" "$PAGO_BODY" "smoke-pay-$UNIQUE"
expect_status 200 "resolver pago de liquidacion"
COMPROBANTE_ID=$(json_get '.comprobanteId' "id de comprobante")
json_expect '.estadoLiquidacion == "PAGADA"' "liquidacion PAGADA"

call GET "$BILLING_URL/api/billing/comprobantes/$COMPROBANTE_ID" "$OPERATOR_TOKEN"
expect_status 200 "GET comprobante emitido"
if ! jq -e --arg lid "$LIQUIDACION_ID" '.liquidacionId == $lid' >/dev/null 2>&1 <<<"$BODY"; then
  fail "el comprobante no corresponde a la liquidacion $LIQUIDACION_ID"
fi
ok "comprobante corresponde a la liquidacion"

call GET "$BILLING_URL/api/billing/liquidaciones/$LIQUIDACION_ID" "$OPERATOR_TOKEN"
expect_status 200 "GET liquidacion pagada"
json_expect '.estado == "PAGADA"' "liquidacion pagada confirmada"

step "8. Cierre de sesion de juego y caja"
call POST "$COURTS_URL/api/v1/sesiones-juego/$SESION_ID/cerrar" "$OPERATOR_TOKEN"
expect_status 200 "cerrar sesion de juego"
json_expect '.estado == "CERRADA"' "sesion CERRADA"

if [[ -n "$CAJA_SESION_ID" ]]; then
  call POST "$BILLING_URL/api/billing/cajas/sesiones/$CAJA_SESION_ID/cerrar" "$OPERATOR_TOKEN" \
    '{"saldoCierreDeclaradoCop":0}'
  expect_status 200 "cerrar sesion de caja"
  json_expect '.estado == "CERRADA"' "caja CERRADA"
fi

echo
echo "=============================================="
echo " SMOKE TEST OK"
echo " Reserva:    $RESERVA_ID"
echo " Sesion:     $SESION_ID"
echo " Prestamo:   $PRESTAMO_ID"
echo " Liquidacion:$LIQUIDACION_ID"
echo " Comprobante:$COMPROBANTE_ID"
echo "=============================================="
