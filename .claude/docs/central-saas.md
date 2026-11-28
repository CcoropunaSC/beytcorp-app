# Central SaaS de Beytcorp — arquitectura y reglas

Versión 1.0 (2026-11-14). Backend de gestión comercial de los SaaS de Beytcorp: clientes
(organizaciones), catálogo de SaaS, planes y precios, tenencias, suscripciones y vigencias,
pagos, portal de clientes (solo lectura) y una API de licencias que cada SaaS consulta.

Trasladado desde el módulo `platform` de ferrexie (EP-01) y generalizado para varios SaaS. Ferrexie
queda solo con sus módulos operativos y recibe su licencia de esta central (ver
`contracts/integration.md`).

## Stack

Igual que ferrexie: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2 async + asyncpg, Alembic,
PostgreSQL 16, Celery + Redis (proceso diario), Argon2id y JWT.

Fuente de verdad del modelo: `.claude/db/schema.sql` (línea base, migración 0001). Después de
aplicarse en un entorno no se edita: cada cambio es una migración Alembic nueva.

## Actores

| Actor | Ámbito | Qué hace |
|---|---|---|
| `owner` | Staff | Único rol del backoffice: catálogo y contenido, planes, integraciones, clientes, suscripciones y declaración de pagos. Puede haber varios owners. |
| `customer_admin` | Portal | Único usuario de su organización en el portal: consulta sus suscripciones, pagos y acceso a cada SaaS (solo lectura; el consumo se ve en cada SaaS). No gestiona usuarios ni hace pedidos. |
| Sistema | Automático | Proceso diario de vigencias. |
| SaaS | Externo | Consulta la licencia de sus tenants con su API key. La central nunca se conecta a un SaaS. |

Un usuario del staff no tiene cliente; uno del portal pertenece a un solo cliente. Los usuarios
operativos de cada SaaS (cajeros, almaceneros...) viven en cada SaaS, no aquí.

## Capas y aislamiento

- Estructura por módulo de negocio: `router` (HTTP) → `service` (reglas, transacción) →
  `repository` (SQL). Errores de dominio traducidos a Problem Details (RFC 9457).
- Tres superficies de API, todas bajo `/api/v1`:
  - `/public/*`: catálogo publicado, sin autenticación (lo consume la landing).
  - `/portal/*`: clientes. Sesión con el rol `beytcorp_app` (sin BYPASSRLS) y
    `SET LOCAL app.customer_id`: RLS impide ver datos de otro cliente.
  - `/admin/*`: staff. Sesión con el rol `beytcorp_staff` (BYPASSRLS); cada cambio se audita.
  - `/integration/*`: SaaS autenticados con su API key (sesión de staff, acotada al SaaS).
- Una petición = una transacción. Idempotency-Key opcional en los POST que crean registros.
- Dinero en `Decimal` / `NUMERIC(12,2)`. Fechas de negocio en America/Lima.

## Reglas de negocio

| ID | Regla |
|---|---|
| BC-01 | Un cliente es una organización con documento (tipo + número) único. Un RUC debe ser válido (módulo 11). Un documento registrado por error se corrige con motivo (`PUT /admin/customers/{id}/tax-id`, bitácora `customer.tax_id_corrected`) **solo mientras ningún SaaS haya recibido al cliente** (ninguna tenencia con `provisioned_at`; trigger de la migración 0014) y si cumple el documento exigido por los SaaS que ya tiene; sube la versión de sus licencias. No hay cierre de clientes: si deja de serlo, no renueva y pierde el acceso al vencer su periodo. Un cliente no se elimina. |
| BC-02 | Un usuario del portal pertenece a un solo cliente. |
| BC-03 | Un SaaS tiene un código estable (inmutable) que lo identifica en URLs. Solo los publicados aparecen en el catálogo público. Un SaaS con planes no se elimina: se retira. |
| BC-04 | **Retirada** (migración 0013): la central no define features ni límites. Cada SaaS define en su código qué permite cada plan según su `plan_code`, y muestra el consumo a sus clientes. |
| BC-05 | Un plan pertenece a un SaaS. Su configuración (código, orden, días de prueba, moneda y ciclos) no se edita; sí nombre, descripción, activo, público, destacado y el **precio de cada ciclo** (`PUT /admin/plans/{id}/prices`, política §8): cada periodo guarda su precio y las renovaciones usan el vigente; se valida el orden comercial (BC-08). Para otra configuración se crea un plan nuevo. Un plan usado por una suscripción no se elimina: se desactiva |
| BC-06 | Un plan tiene precio en al menos uno de los ciclos (mensual, trimestral, semestral, anual), todos en la moneda del plan. |
| BC-07 | **Retirada** (migración 0013): los planes ya no tienen entitlements. La descripción del plan (una línea por beneficio) es lo que muestra la landing. |
| BC-08 | Orden comercial por SaaS: el orden (`rank`) es único. Un plan de mayor orden cuesta más en cada ciclo que ofrecen ambos que el inmediato inferior. Que no dé menos lo cuida cada SaaS al definir sus límites. |
| BC-09 | Una tenencia es la instancia de un cliente en un SaaS; su id es el `tenant_id` en ese SaaS. Un cliente tiene a lo más una tenencia por SaaS. No hay cierre de tenencias ni de clientes: el acceso lo controla solo la vigencia. Los estados de cierre (`closed`) y el periodo `cancelled` se retiraron de la base (migración 0010); ya no se emite `tenancy.closed`. |
| BC-10 | Una tenencia tiene a lo más una suscripción activa y a lo más un cambio o renovación programado; uno nuevo reemplaza al anterior y un upgrade lo anula. |
| BC-11 | Vigente: suscripción activa con `ends_on >= hoy` (Lima), evaluado por fecha aunque el proceso diario no haya corrido. **Gracia** (política §3.3): un periodo pagado vencido mantiene el acceso `GRACE_DAYS` = 3 días fijos (estado `grace`) y se suspende al cuarto día; una prueba termina en su fecha, sin gracia. La gracia no amplía el periodo. El proceso diario vence el periodo al terminar la gracia |
| BC-12 | **Subir de plan** (`POST …/subscriptions/change`, solo planes de mayor orden). Vigente y pagado (política §4.1): inmediato, con el mismo ciclo, **desde hoy hasta el vencimiento original**; cobra la diferencia: valor del plan superior por los días que quedan (hoy incluido) menos el valor no consumido del actual; si no es positiva, se rechaza (se acuerda al renovar). En prueba: ver BC-14. En gracia o suspendida no hay cambio de plan (§4.1): es una **renovación con el plan superior** (fechas de BC-13). Con un periodo programado, no |
| BC-13 | Tres operaciones separadas por la dirección del plan, todas renovaciones salvo la subida inmediata: **Renovar** (`…/renew`) con el **mismo plan** (el ciclo se puede cambiar, §5; otro plan se rechaza con `renew_keeps_plan`); **Bajar de plan** (`…/downgrade`, solo planes de menor orden, §4.2) en la renovación, al precio vigente; y la subida en gracia o suspendida (BC-12). Fechas de la renovación: vigente o en prueba, el nuevo periodo empieza al día siguiente del fin (programado); en gracia, desde el vencimiento original, activo de inmediato (§3.3); suspendida o sin suscripción, desde hoy. Sin periodo anterior (todos anulados), «Renovar» elige el plan |
| BC-14 | La prueba solo se otorga al crear la tenencia, si el plan tiene días de prueba: sin ciclo y sin cobro. **Una sola prueba por tenencia** (índice único de la migración 0015, aunque se anule): un cliente no toma dos pruebas del mismo SaaS. Durante la prueba: renovar (cualquier plan) programa el periodo pagado al terminar la prueba; **subir a un plan superior** lo activa **desde hoy**, con el ciclo elegido y su precio completo (sin crédito: la prueba no tiene pago), y la prueba termina hoy (`replaced`). El plan superior nunca abre otra prueba aunque tenga días de prueba. Con la prueba vencida, solo renovar. |
| BC-15 | Toda suscripción con cobro tiene exactamente un pago confirmado, por su `amount_due`, con fecha no futura. Un pago no se edita ni se borra. Origen: registro manual del staff, reporte del portal validado o pasarela. |
| BC-16 | Sin pedidos ni reportes de pago en el portal (retirados en la migración 0009): las renovaciones y cambios de plan se coordinan fuera del sistema y el owner los registra en la consola con el pago recibido. Más adelante, una pasarela permitirá que la empresa se suscriba sola (`payments.source = gateway`, ya preparado). |
| BC-17 | Licencia: cada cambio que afecta la vigencia, el plan o los datos de la empresa de una tenencia incrementa su versión (`license_version`, y `updated_at` para `updated_since`). El SaaS la consulta y descarta versiones menores o iguales a la que tiene. |
| BC-18 | Integración por consulta (migración 0013): la central no envía eventos ni conoce la dirección de los SaaS. Cada SaaS se autentica con su API key (solo se guarda su SHA-256) y solo ve sus tenencias. La central no gestiona usuarios de los SaaS ni recibe su consumo. |
| BC-19 | Proceso diario: activa lo programado cuyo inicio llegó, vence lo terminado (periodo o prueba) y sube la versión de las licencias afectadas. Idempotente. |
| BC-20 | Toda acción crítica queda en `audit.audit_logs` (append-only), sin contraseñas, hashes, tokens ni claves. |
| BC-21 | Una empresa tiene un **único usuario** en el portal, su `customer_admin` (índice único `users_one_per_customer_uq`). Lo crea el owner desde la consola si falta; el owner solo le restablece la contraseña (temporal, generada en el navegador, se copia y se entrega una vez). No se edita, no se da de baja ni se elimina. El portal no gestiona usuarios. |
| BC-22 | El periodo de una suscripción nueva empieza el día del alta (hoy, hora de Lima). No se elige fecha de inicio, ni pasada ni futura: la API rechaza `starts_on` (422). Tampoco al importar un tenant existente. |
| BC-23 | No hay devoluciones ni suspensiones: un periodo pagado da acceso hasta su fin. Solo se **anula el último periodo registrado** (sin contar los ya anulados) y solo **hasta 3 días después de registrarlo** (`VOID_WINDOW_DAYS`, fecha de Lima), aunque siga vigente: pasado el plazo se considera aceptado: `POST /admin/tenancies/{id}/subscriptions/void-last` con motivo. Nada se borra: el periodo queda `voided` ("Anulado") con fecha (`ended_at`) y motivo (`cancel_reason`), visibles solo en la consola (el portal no muestra el periodo anulado ni su pago); su pago (append-only) se conserva marcado como anulado y no cuenta como cobrado. El periodo anterior vuelve a regir si el anulado lo había cerrado: tras una subida (quedó «Cambio de plan») o tras una renovación activada en la gracia, si esa gracia sigue corriendo. Un anulado no cuenta como periodo anterior al renovar. Con un periodo programado (pagado) no se renueva ni se cambia de plan: nunca se cancela ni se reemplaza; si fue un error, se anula antes. El estado "Cancelada" ya no se produce. Bitácora: `subscription.voided`. |

## Proceso de integración (resumen)

1. El owner genera la API key del SaaS en la consola y la configura en el SaaS.
2. El owner crea la tenencia de un cliente con su plan y copia su `tenant_id`.
3. En la consola del SaaS se registra la empresa con ese id: el SaaS consulta la licencia, crea el
   tenant con sus datos e invita a su administrador.
4. Cada cambio posterior sube la versión de la licencia. El SaaS la vuelve a consultar al iniciar
   sesión un usuario de la empresa y con «Sincronizar ahora»; el vencimiento lo controla con su
   copia local (`access_until`), aunque la central esté caída.

Detalle en `contracts/integration.md`.
