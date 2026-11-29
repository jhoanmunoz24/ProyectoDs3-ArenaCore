# ADR-004: Seguridad descentralizada con JWT RS256 y JWKS

- **Estado:** Aceptado
- **Fecha:** 2026-11-26

## Contexto
Todas las peticiones a `courts-service`, `equipment-service` y `billing-service` requieren autenticación y autorización basada en roles (`ROLE_ADMINISTRADOR`, `ROLE_OPERADOR`, `ROLE_CLIENTE`, `SERVICE_INTERNAL`). Validar cada petición llamando de forma síncrona a `identity-service` introduciría un punto único de fallo y cuello de botella.

## Decisión
`identity-service` emite tokens **JWT firmados con criptografía asimétrica RS256** (clave privada interna) y publica sus claves públicas en el endpoint estándar `GET /.well-known/jwks.json` (patrón DDD *Open Host Service*). Los demás microservicios descargan y cachean las claves públicas en memoria para validar los tokens localmente.

## Alternativas Consideradas
- **Tokens opacos con introspección remota a `identity-service`:** Descartada por latencia adicional y acoplamiento síncrono en cada request.
- **JWT simétrico HS256 con secreto compartido:** Descartada porque cualquier servicio comprometido podría firmar tokens arbitrarios.

## Consecuencias
- **Positivas:** Baja latencia, cero dependencia síncrona de `identity-service` por petición y rotación controlada de claves.
- **Negativas / Trade-offs:** La revocación inmediata antes de la expiración del token requiere tokens de vida corta o mecanismos adicionales en fases posteriores.
