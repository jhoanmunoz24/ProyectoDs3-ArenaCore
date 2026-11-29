# 06. Microservicios Candidatos y Universal Sizing Formula — ArenaCore

En **_Microservices: Up and Running_** (Cap. 4), descubrir los *Bounded Contexts* ([05_bounded_contexts.md](05_bounded_contexts.md)) es solo el insumo inicial: **la cantidad y el tamaño final de los microservicios debe justificarse explícitamente** usando la **Universal Sizing Formula**, la **reducción de costos de coordinación** (Cap. 1) y **Team Topologies** (Cap. 2).

---

## 1. Aplicación de la *Universal Sizing Formula*

La *Universal Sizing Formula* busca el tamaño óptimo de servicio donde se maximiza la autonomía de equipo sin exceder la carga cognitiva ni disparar el costo operativo de la infraestructura distribuida:

| Factor de la Fórmula | Evaluación en ArenaCore |
| :--- | :--- |
| **1. Tamaño del equipo y *Team Topologies* (Cap. 2)** | El equipo está integrado por **4 desarrolladores** (Samuel Grajales, Jhoan Muñoz, Cristian Ospina y Fabián Camayo). Una topología de **4 microservicios** permite propiedad clara de **1 servicio por desarrollador**, minimizando conflictos de merge y costos de coordinación (Cap. 1). |
| **2. Carga cognitiva (*Cognitive Load*)** | Cada contexto tiene entre 4 y 7 tablas y 4–5 controladores REST: suficientemente acotado para que un desarrollador comprenda el 100% de su servicio sin sobrecarga, y suficientemente sustancial para aportar valor de negocio independiente. |
| **3. Tasa y motivos de cambio (*Rate of Change*)** | Las reglas tarifarias y contables (`Billing`) cambian por decisiones comerciales; la agenda/horarios (`Courts`) por operación deportiva; el inventario (`Equipment`) por manejo de bodega; y los accesos (`Identity`) por políticas de seguridad. Separarlos evita redesplegar caja o inventario por un cambio en la grilla de canchas. |
| **4. Invariantes y contención de datos** | `Courts` protege concurrencia de *no-overbooking*; `Equipment` protege stock en kardex; `Billing` protege inmutabilidad financiera ACID. Cada invariante vive aislada en su propia base PostgreSQL (*Database-per-Service*). |
| **5. Aislamiento de fallos (*Fault Isolation*)** | Si `equipment-service` entra en mantenimiento o falla, el complejo **sigue reservando y operando canchas** en `courts-service` y validando tokens localmente con JWKS en caché. |
| **6. Costo operativo en Developer Workspace (Cap. 8)** | 4 servicios Spring Boot + 4 instancias PostgreSQL 16 se ejecutan sin problemas en una máquina local estándar con Docker Compose (`make start`), manteniendo el setup por debajo de 1 hora. |

---

## 2. Evaluación de Topologías Alternativas (Por qué 4 y NO 1, 2 u 8)

| Alternativa | Análisis | Veredicto |
| :--- | :--- | :--- |
| **1 Monolito** | Acopla el ciclo contable inmutable con la agenda y la bodega en una sola BD; aumenta colisiones entre los 4 desarrolladores y elimina el aislamiento de fallos y despliegues. | **Descartada** |
| **2 Microservicios** (`Identity` + `Operación/Caja`) | Convierte `Courts + Equipment + Billing` en un mini-monolito acoplado donde un ajuste de tarifas o inventario obliga a probar y redesplegar el motor de reservas. | **Descartada** |
| **4 Microservicios** (`identity-service`, `courts-service`, `equipment-service`, `billing-service`) | Correspondencia 1:1 con los 4 *Bounded Contexts*, carga cognitiva equilibrada para 4 desarrolladores, aislamiento de invariantes y bajo costo de coordinación. | **Seleccionada ([ADR-001](../ADRs/ADR-001-cuatro-microservicios.md))** |
| **7+ Nano-servicios** (ej. separar `Sedes`, `Reservas`, `Tarifas`, `Caja`, `Comprobantes`, `Stock`, `Préstamos`) | Rompe transacciones que deben ser ACID locales (como `Pago + MovimientoCaja + Comprobante`), multiplica la latencia de red y supera la capacidad operativa de un equipo de 4 personas. | **Descartada** |

---

## 3. Mapeo Final de Microservicios Seleccionados

| Bounded Context | Microservicio | Base de Datos | Puerto App / BD |
| :--- | :--- | :--- | :--- |
| Identity | `identity-service` | `db_identity` | `8081` / `55431` |
| Courts | `courts-service` | `db_courts` | `8080` / `55432` |
| Equipment | `equipment-service` | `db_equipment` | `8082` / `55433` |
| Billing | `billing-service` | `db_billing` | `8083` / `55434` |
