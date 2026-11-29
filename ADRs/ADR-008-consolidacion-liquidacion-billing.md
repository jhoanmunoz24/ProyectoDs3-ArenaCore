# ADR-008: Consolidar la liquidación de cancha e implementos en billing-service

- **Estado:** Aceptado
- **Fecha:** 2026-11-26

## Contexto
El uso de cancha pertenece a `courts-service` y el préstamo/daño de implementos pertenece a `equipment-service`. Sin embargo, al finalizar un partido el capitán espera recibir **una única cuenta y un único comprobante oficial** que sume cancha + accesorios + penalidades (JS-03).

## Decisión
Designar a `billing-service` como el único dueño del motor tarifario y de la consolidación contable. Al solicitar la liquidación, `courts-service` recopila los cargos de implementos desde `equipment-service` y envía el paquete consolidado a `POST /internal/v1/liquidaciones` vinculado mediante `sesion_juego_id` (UUID). `billing-service` aplica las tarifas vigentes y guarda una copia inmutable (**Data Embedding / Snapshot**) en `detalles_liquidacion`.

## Alternativas Consideradas
- **Emitir dos cobros independientes (uno en Courts y otro en Equipment):** Descartada porque empeora la experiencia en recepción, duplica recibos y fragmenta el arqueo de caja.

## Consecuencias
- **Positivas:** Emite una única factura/comprobante unificado, centraliza el arqueo de caja y garantiza inmutabilidad histórica ante cambios futuros de tarifas (HU-11).
- **Negativas / Trade-offs:** Requiere orquestación previa entre `courts-service` y `equipment-service` antes de invocar `billing-service`.
