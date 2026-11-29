# JS-02 — Asociar el préstamo de implementos a la sesión activa

- **JTBD asociado:** [JTBD-02](../JTBD/JTBD.md)
- **Actor:** Recepcionista / Operador
- **Historia de Usuario:** HU-06
- **Diagrama de Secuencia:** [Secuencia JS-02](../Secuencias/Secuencias.md#js-02--asociar-el-préstamo-de-implementos-a-la-sesión-activa)

## Job Story
> **Cuando** un equipo pide balón y petos antes de entrar a la cancha,  
> **quiero** consultar el stock disponible y asociar el préstamo a su sesión activa,  
> **para** no olvidar cobrarlos ni perder inventario al final del partido.

## Criterios y Contratos Clave
- **Queries / Actions:** `ListarSesionesActivas` (`GET /api/v1/sesiones-juego?activas=true`), `ConsultarStock` (`GET /api/v1/implementos/disponibles`), `RegistrarPrestamo` (`POST /api/v1/prestamos`).
- **Integridad:** Transacción local ACID en `db_equipment` que descuenta `stock_disponible`, crea `prestamos` + `detalles_prestamo` y registra salida en `movimientos_inventario` (kardex).
- **Desacoplamiento:** Vinculación exclusiva mediante UUID externo `sesion_juego_id` (sin llaves foráneas hacia `db_courts`) + `Idempotency-Key`.
