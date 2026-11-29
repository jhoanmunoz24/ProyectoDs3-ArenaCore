# Diagramas de Secuencia — ArenaCore

Este documento reúne los diagramas de secuencia derivados de las [Job Stories](../JobStories/README.md) y el flujo operativo principal consolidado de extremo a extremo. En el proceso **SEED(S)** (*Microservices: Up and Running*, Cap. 3), estos diagramas permiten validar la interacción entre actores y servicios antes de formalizar el catálogo de [Queries y Actions](../QueriesActions/QueriesActions.md).

> **Corrección aplicada:** Se unificó el nombre del proyecto a **ArenaCore** y se corrigió la inconsistencia del documento original en el endpoint de solicitud de liquidación (en la sección 6.3 figuraba `/solicitar-liquidacion` y en la sección 6.4 `/liquidar`), estandarizándolo en `POST /api/v1/sesiones-juego/{id}/solicitar-liquidacion`.

---

## JS-01 — Consultar la grilla horaria y registrar ingreso sin cruce de horarios
**Historias asociadas:** HU-04, HU-05

```plantuml
@startuml
title ArenaCore · JS-01 — Consultar la grilla horaria y registrar ingreso sin cruce de horarios (HU-04, HU-05)
autonumber
actor "Operador\n(Recepción)" as OP
participant "Frontend\nReact/TS" as UI
participant "Identity\nService" as ID
participant "Courts\nService" as CS

note over OP, CS
  Job Story JS-01:
  Cuando un capitán de equipo llama o llega a recepción buscando cancha para esta noche,
  quiero ver la grilla horaria en segundos para confirmar disponibilidad sin cruzar horarios.
end note

== Consulta de disponibilidad (HU-04) ==
OP -> UI: Selecciona la fecha y la franja nocturna (18:00 - 23:00)
UI -> CS: GET /api/v1/disponibilidad?fecha={f}\n(Bearer JWT)
CS -> CS: Valida firma JWT RS256 y rol
opt JWKS aún no está en caché
  CS -> ID: GET /.well-known/jwks.json
  ID --> CS: Claves públicas RSA
end
CS -> CS: Consulta en db_courts canchas, reservas,\nsesiones ACTIVAS y mantenimientos de la fecha
CS --> UI: 200 · Grilla horaria por cancha (disponible / ocupada)
UI --> OP: Muestra la grilla en segundos

== Registro de ingreso o reserva (HU-05) ==
OP -> UI: Elige cancha y franja libre + datos del capitán
UI -> CS: POST /api/v1/sesiones-juego/checkin\n(Bearer JWT + Idempotency-Key)
CS -> CS: Busca la Idempotency-Key en db_courts

alt Clave ya procesada (ej. 'idem-res-901')
  CS --> UI: Devuelve la sesión original sin duplicar el registro
else Clave nueva
  alt Franja disponible
    CS -> CS: INSERT sesión ACTIVA\n(índice único cancha_id + fecha + bloque_horario)
    CS --> UI: 201 · Sesión ACTIVA (sesionJuegoId UUID + código de reserva)
    UI --> OP: Confirma ingreso del equipo
  else Franja ya ocupada (prevención de overbooking)
    CS -> CS: Restricción única de PostgreSQL rechaza el solapamiento
    CS --> UI: 409 Conflict
    UI --> OP: Sugiere otra franja o cancha
  end
end

note over UI, CS
  Reserva anticipada: POST /api/v1/reservas (mismo control de solapamiento e Idempotency-Key).
end note
@enduml
```

---

## JS-02 — Asociar el préstamo de implementos a la sesión activa
**Historia asociada:** HU-06

```plantuml
@startuml
title ArenaCore · JS-02 — Asociar el préstamo de implementos a la sesión activa (HU-06)
autonumber
actor "Operador\n(Recepción)" as OP
participant "Frontend\nReact/TS" as UI
participant "Courts\nService" as CS
participant "Equipment\nService" as EQ

note over OP, EQ
  Job Story JS-02:
  Cuando un equipo pide balón y petos antes de entrar a la cancha,
  quiero asociar el préstamo a su sesión activa para no olvidar cobrarlos ni perder inventario al final.
end note

== Identificar la sesión activa ==
OP -> UI: Abre la sesión del equipo (check-in ya registrado)
UI -> CS: GET /api/v1/sesiones-juego?activas=true\n(Bearer JWT)
CS --> UI: Partidos en curso (sesionJuegoId UUID, cancha, tiempo transcurrido)

== Consultar stock ==
OP -> UI: Selecciona 1 balón #5 y 1 juego de petos
UI -> EQ: GET /api/v1/implementos/disponibles\n(Bearer JWT)
EQ --> UI: Stock disponible por tipo de artículo

== Registrar el préstamo ==
OP -> UI: Confirma la entrega
UI -> EQ: POST /api/v1/prestamos\n(sesionJuegoId + items + Idempotency-Key)
EQ -> EQ: Valida JWT RS256 (JWKS en caché)
EQ -> EQ: Busca la Idempotency-Key en db_equipment

alt Clave ya procesada
  EQ --> UI: Devuelve la respuesta original (sin descontar el stock otra vez)
else Clave nueva
  alt Stock suficiente
    group Transacción local ACID (db_equipment)
      EQ -> EQ: Descuenta stock_disponible
      EQ -> EQ: INSERT préstamo ACTIVO + detalles_prestamo\n(sesion_juego_id = UUID externo de Courts)
      EQ -> EQ: Registra salida en movimientos_inventario (kardex)
    end
    EQ --> UI: 201 · Préstamo ACTIVO + comprobante de préstamo
    UI --> OP: Préstamo asociado a la sesión
  else Stock insuficiente
    EQ --> UI: Rechazo: stock insuficiente
    UI --> OP: Informa que no hay unidades disponibles
  end
end

note over UI, EQ
  La referencia entre Equipment y Courts es solo por UUID (sin llaves foráneas entre bases).
end note
@enduml
```

---

## JS-03 — Verificar la devolución y liquidar cancha + accesorios en una sola cuenta
**Historias asociadas:** HU-07, HU-08

```plantuml
@startuml
title ArenaCore · JS-03 — Verificar la devolución y liquidar cancha + accesorios en una sola cuenta (HU-07, HU-08)
autonumber
actor "Operador\n(Recepción)" as OP
participant "Frontend\nReact/TS" as UI
participant "Courts\nService" as CS
participant "Equipment\nService" as EQ
participant "Billing\nService" as BS

note over OP, BS
  Job Story JS-03:
  Cuando termina el partido y el equipo entrega los implementos,
  quiero verificar el estado físico y liquidar cancha + accesorios en una sola cuenta para cobrar rápido.
end note

== 1. Verificar y registrar la devolución (HU-07) ==
OP -> UI: Revisa cada implemento y registra su estado (BUENO / DANADO / PERDIDO)
UI -> EQ: POST /api/v1/prestamos/{id}/devolver\n(Bearer JWT)
EQ -> EQ: Valida JWT RS256 (JWKS en caché)
group Transacción local ACID (db_equipment)
  EQ -> EQ: Actualiza cantidad devuelta y estado físico en detalles_prestamo
  EQ -> EQ: Reingresa al stock lo devuelto en buen estado\ny registra bajas por daño/pérdida (kardex)
end
alt Todo devuelto en estado BUENO
  EQ --> UI: Préstamo DEVUELTO
else Hay daño o pérdida
  EQ --> UI: Préstamo DEVUELTO_CON_NOVEDAD (cargo adicional para liquidación)
end

== 2. Solicitar la liquidación consolidada (HU-08) ==
OP -> UI: Solicita la liquidación del partido
UI -> CS: POST /api/v1/sesiones-juego/{id}/solicitar-liquidacion\n(Bearer JWT)
CS -> EQ: GET /internal/v1/prestamos/sesion/{sesionId}/cargos\n(Token de servicio)
EQ --> CS: Alquiler de implementos + penalidades por daño/pérdida

note over CS, EQ
  Llamadas HTTP fuera de transacciones @Transactional (ADR-006)
end note

CS -> BS: POST /internal/v1/liquidaciones\n(horas de cancha + cargos de implementos + Idempotency-Key)
BS -> BS: Busca la Idempotency-Key en db_billing

alt Clave ya procesada
  BS --> CS: Devuelve la liquidación original
else Clave nueva
  group Transacción local ACID (db_billing)
    BS -> BS: Aplica tarifa diurna/nocturna vigente\ny alquiler/reposición de implementos
    BS -> BS: Copia tarifas como snapshot en detalles_liquidacion
    BS -> BS: Calcula el total y guarda liquidación PENDIENTE
  end
  BS --> CS: Liquidación PENDIENTE (Total COP)
end

CS --> UI: Total consolidado a cobrar
UI --> OP: Muestra una sola cuenta\n(ej. F5 nocturno $110.000 + balón $10.000 = $120.000 COP)
@enduml
```

---

## JS-04 — Registrar el pago, emitir el recibo y cuadrar el arqueo de caja
**Historias asociadas:** HU-09, HU-10

```plantuml
@startuml
title ArenaCore · JS-04 — Registrar el pago, emitir el recibo y cuadrar el arqueo de caja (HU-09, HU-10)
autonumber
actor "Operador\n(Recepción)" as OP
participant "Frontend\nReact/TS" as UI
participant "Courts\nService" as CS
participant "Billing\nService" as BS

note over OP, BS
  Job Story JS-04:
  Cuando recibo el dinero en efectivo o transferencia Nequi/Bancolombia,
  quiero registrar el pago y emitir el recibo para que mi arqueo de caja cuadre al cierre.
end note

== 0. Precondición: sesión de caja abierta ==
opt El operador no tiene una sesión de caja ABIERTA
  OP -> UI: Abre el turno de caja con base inicial en efectivo
  UI -> BS: POST /api/billing/cajas/sesiones\n(Bearer JWT + Idempotency-Key)
  BS --> UI: Sesión de caja ABIERTA
end

== 1. Registrar el pago (HU-09) ==
OP -> UI: Recibe el dinero (efectivo / transferencia) y confirma el pago completo
UI -> BS: POST /api/billing/pagos/{id}/resolver\n(Bearer JWT + Idempotency-Key)
BS -> BS: Valida JWT RS256 (JWKS en caché), liquidación PENDIENTE,\ncaja ABIERTA y saldo cubierto por completo

alt Idempotency-Key ya procesada
  BS --> UI: Devuelve el resultado original
else Pago completo y caja abierta
  group Transacción ACID local (db_billing)
    BS -> BS: Registra el pago APROBADO (EFECTIVO / TRANSFERENCIA)
    BS -> BS: Registra el movimiento de caja (inmutable)
    BS -> BS: Emite el comprobante
    BS -> BS: Marca la liquidación como PAGADA
  end
  BS --> UI: Pago confirmado + comprobante
  UI -> BS: GET /api/billing/comprobantes/{id}
  BS --> UI: Recibo oficial para impresión o descarga
  UI --> OP: Entrega el recibo al cliente
else Pago incompleto o sin caja abierta
  BS --> UI: Pago rechazado
  UI --> OP: Informa el motivo
end

== 2. Cerrar la sesión de partido y liberar la cancha (HU-10) ==
OP -> UI: Cierra la sesión de partido
UI -> CS: POST /api/v1/sesiones-juego/{id}/cerrar\n(Bearer JWT)
CS -> BS: GET /internal/v1/liquidaciones/{id}\n(Token de servicio)
BS --> CS: Estado de la liquidación

alt Estado terminal PAGADA
  CS -> CS: Cierra la sesión de juego y libera la cancha
  CS --> UI: Partido finalizado exitosamente
else Liquidación no PAGADA
  CS --> UI: Rechaza el cierre (la cancha sigue ocupada)
end

== 3. Arqueo al cierre del turno ==
OP -> UI: Consulta el arqueo de su sesión de caja
UI -> BS: GET /api/billing/cajas/sesiones/{id}\n(Bearer JWT)
BS --> UI: Resumen de ingresos en efectivo y transferencias del turno
UI --> OP: El arqueo cuadra con los movimientos de caja registrados
@enduml
```

---

## JS-05 — Actualizar tarifas vigentes sin alterar los cobros históricos
**Historia asociada:** HU-11

```plantuml
@startuml
title ArenaCore · JS-05 — Actualizar tarifas vigentes sin alterar los cobros históricos (HU-11)
autonumber
actor "Administrador" as ADM
actor "Operador\n(Recepción)" as OP
participant "Frontend\nReact/TS" as UI
participant "Courts\nService" as CS
participant "Billing\nService" as BS

note over ADM, BS
  Job Story JS-05:
  Cuando cambian los precios de hora diurna, hora nocturna o alquiler de implementos,
  quiero actualizar las tarifas vigentes sin alterar los cobros históricos.
end note

== 1. Actualizar las tarifas vigentes ==
ADM -> UI: Ingresa las nuevas tarifas (hora diurna, hora nocturna, alquiler de implementos)
UI -> BS: PUT /api/billing/tarifas/vigentes\n(Bearer JWT)
BS -> BS: Valida JWT RS256 (JWKS en caché) y rol ROLE_ADMINISTRADOR

alt Usuario sin rol de administrador
  BS --> UI: 403 Forbidden
  UI --> ADM: Acceso denegado
else Administrador
  group Transacción local ACID (db_billing)
    BS -> BS: Cierra la vigencia de la tarifa actual\n(tarifas_cancha / tarifas_implemento)
    BS -> BS: Inserta la nueva tarifa con su vigencia\n(el historial de precios se conserva)
  end
  BS --> UI: 200 · Tarifas actualizadas
  UI --> ADM: Confirma los nuevos precios
end

== 2. Las nuevas liquidaciones usan la tarifa vigente ==
OP -> UI: Solicita la liquidación de un partido posterior
UI -> CS: POST /api/v1/sesiones-juego/{id}/solicitar-liquidacion\n(Bearer JWT)
CS -> BS: POST /internal/v1/liquidaciones\n(Token de servicio + Idempotency-Key)
BS -> BS: Toma la tarifa vigente (nueva) y la copia\ncomo snapshot en detalles_liquidacion
BS --> CS: Liquidación PENDIENTE con los precios nuevos
CS --> UI: Total a cobrar
UI --> OP: Muestra el total

== 3. Las liquidaciones históricas no cambian ==
ADM -> UI: Consulta una liquidación anterior al cambio
UI -> BS: GET /api/billing/liquidaciones/{id}\n(Bearer JWT)
BS --> UI: Mismos importes originales\n(snapshot inmutable en detalles_liquidacion)
UI --> ADM: Detalle histórico intacto
@enduml
```

---

## Flujo Operativo Principal Consolidado (End-to-End)

### Descripción por Fases
1. **Fase 1 — Inicio de sesión y obtención de JWT RS256:** El operador envía credenciales a `POST /api/auth/login` en `identity-service`, recibe un JWT firmado con RS256 y los demás servicios validan localmente usando las claves públicas cacheadas de `GET /.well-known/jwks.json`.
2. **Fase 2 — Reserva / Check-in y préstamo de implementos:** `courts-service` valida ausencia de solapamiento en `db_courts` y crea la sesión `ACTIVA` con `Idempotency-Key`; si hay solicitud de implementos, `equipment-service` descuenta stock en `db_equipment` vinculando el préstamo al `sesionJuegoId` (UUID).
3. **Fase 3 — Devolución, liquidación consolidada y cierre:** `equipment-service` registra devolución/daños; `courts-service` orquesta la consulta de cargos a `equipment-service` y solicita la liquidación a `billing-service`; tras el pago completo en caja (`PAGADA`), `courts-service` verifica el estado terminal y libera la cancha.

### Diagrama PlantUML Consolidado

```plantuml
@startuml
title ArenaCore - Check-in Cancha, Préstamo Implementos, Liquidación y Cierre
autonumber
actor Operador
participant "Frontend\nReact/TS" as UI
participant "Identity\nService" as ID
participant "Courts\nService" as CS
participant "Equipment\nService" as EQ
participant "Billing\nService" as BS

== 1. Autenticación ==
Operador -> UI: Ingresa credenciales
UI -> ID: POST /api/auth/login
ID --> UI: JWT firmado (RS256)

== 2. Check-in de Cancha ==
Operador -> UI: Selecciona cancha y franja horaria
UI -> CS: POST /api/v1/sesiones-juego/checkin\n(Bearer JWT + Idempotency-Key)
CS -> ID: GET /.well-known/jwks.json (caché)
CS -> CS: Valida no-overbooking y crea Sesión ACTIVA
CS --> UI: Sesión creada (sesionJuegoId UUID)

== 3. Préstamo de Implementos ==
Operador -> UI: Registra préstamo de balón y petos
UI -> EQ: POST /api/v1/prestamos\n(sesionJuegoId + Idempotency-Key)
EQ -> EQ: Descuenta stock disponible y crea Préstamo ACTIVO
EQ --> UI: Comprobante de préstamo emitido

== 4. Devolución y Liquidación Consolidada ==
Operador -> UI: Registra devolución de implementos
UI -> EQ: POST /api/v1/prestamos/{id}/devolver
EQ --> UI: Préstamo DEVUELTO (cargos calculados)

Operador -> UI: Solicita liquidación de partido
UI -> CS: POST /api/v1/sesiones-juego/{id}/solicitar-liquidacion
CS -> EQ: GET /internal/v1/prestamos/sesion/{id}/cargos
EQ --> CS: Detalle de alquiler y penalidades
CS -> BS: POST /internal/v1/liquidaciones\n(Cancha + Implementos + Idempotency-Key)
BS -> BS: Aplica tarifas diurnas/nocturnas y guarda Liquidación PENDIENTE
BS --> CS: Liquidación PENDIENTE (Total COP)
CS --> UI: Muestra total a cobrar

== 5. Pago en Caja y Cierre de Turno ==
Operador -> UI: Confirma pago recibido
UI -> BS: POST /api/billing/pagos/{id}/resolver
BS -> BS: Transacción ACID: Pago APROBADO + Movimiento Caja + Comprobante
BS --> UI: Pago confirmado y recibo

UI -> CS: POST /api/v1/sesiones-juego/{id}/cerrar
CS -> BS: GET /internal/v1/liquidaciones/{id} (Verifica estado PAGADA)
BS --> CS: Estado terminal: PAGADA
CS -> CS: Cierra sesión de juego y libera cancha
CS --> UI: Partido finalizado exitosamente
@enduml
```
