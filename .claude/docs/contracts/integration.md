# Contrato de integración Central ↔ SaaS (v2)

Cualquier SaaS de Beytcorp se integra con la central implementando este contrato. Ferrexie es la
primera implementación (`ferrexie/backend/app/platform/`).

**Una sola dirección: el SaaS consulta a la central.** La central no conoce la dirección de ningún
SaaS, no le envía nada y no necesita red hacia ellos. Cada SaaS solo necesita salir por HTTPS a la
central con su API key. (La v1 usaba webhooks firmados y reporte de consumo; se retiraron en la
migración 0013.)

Cada plataforma muestra lo suyo, sin copiar datos de más:

| Dónde | Qué ve el cliente |
|---|---|
| Central (portal de Beytcorp) | Suscripciones, periodos e historial de pagos |
| Cada SaaS | Plan vigente, vencimiento, límites del plan y consumo |

## Credenciales por SaaS

En `/admin/products/{id}/integration` el owner genera la **API key** del SaaS. Se muestra una sola
vez (la central guarda su SHA-256 y un prefijo para reconocerla). Generar otra invalida la anterior
de inmediato. El SaaS la usa así: `Authorization: Bearer <api_key>`, y solo ve las tenencias de su
propio SaaS.

Configuración en el SaaS: `BEYTCORP_CENTRAL_URL` y `BEYTCORP_API_KEY`.

## Licencia

Es lo que el SaaS guarda localmente por tenant para crear la empresa y decidir el acceso:

```json
{
  "tenant_id": "6f1c…",
  "version": 7,
  "issued_at": "2026-11-14T15:04:05Z",
  "tenant": {
    "id": "6f1c…", "tax_id_type": "ruc", "tax_id": "20123456786",
    "legal_name": "Comercial Andina SAC", "trade_name": "Andina"
  },
  "access_until": "2027-01-03",
  "subscription": {
    "plan_code": "pro", "plan_name": "Pro", "is_trial": false,
    "billing_cycle": "monthly", "starts_on": "2026-12-01", "ends_on": "2026-12-31"
  },
  "scheduled": {"plan_code": "basico", "plan_name": "Básico", "starts_on": "2027-01-01"}
}
```

- `tenant`: datos de la empresa. El SaaS crea el tenant con `tenant.id` (es el id de la tenencia en
  la central) y actualiza razón social y nombre comercial cuando cambian.
- `access_until`: último día (fecha Lima) con acceso, **con los 3 días de gracia incluidos** si el
  periodo es pagado y con las renovaciones programadas encadenadas. `null` = sin suscripción
  vigente. Si `hoy > subscription.ends_on` y `hoy <= access_until`, el tenant está en gracia y
  conviene avisarle.
- `subscription`: el periodo activo (o `null`). `is_trial` sirve para mostrar el aviso de prueba.
  `billing_cycle` es `null` en la prueba.
- `scheduled`: el próximo periodo ya registrado (renovación o cambio de plan), o `null`.
- `version`: crece con cada cambio de la licencia (BC-17). El SaaS ignora una licencia con versión
  menor o igual a la que ya tiene.

**Límites del plan:** la licencia no los trae. Cada SaaS define en su código qué permite cada plan
según `subscription.plan_code` (p. ej. `pro` = 10 usuarios). Un `plan_code` que el SaaS no conoce
debe tratarse como error de configuración (avisar a soporte), no como "sin límite".

## Reglas para el SaaS

1. **Vencimiento sin red:** en cada petición, compara `access_until` de su copia local con la fecha
   de hoy (Lima). Hay acceso si `access_until >= hoy`. No hace falta consultar a la central para
   cortar el acceso al vencer.
2. **Cuándo consultar** (siempre la licencia de un solo tenant):
   - al **iniciar sesión** un usuario de la empresa, antes de decidir si entra (así una renovación
     recién registrada se aplica al intentar entrar);
   - con **«Sincronizar ahora»** en la pantalla de su plan;
   - al **dar de alta la empresa** en el SaaS (el owner pega el `tenant_id` que le da la central).
3. **Si la central no responde** (timeout corto, p. ej. 5 s): usa su copia local, sin bloquear a
   nadie por eso.
4. Opcional: al arrancar o una vez al día, `GET /licenses?updated_since=<última consulta>` para
   poner al día todas sus empresas de una vez.

## API para los SaaS (SaaS → central)

`Authorization: Bearer <api_key>`. Una API key inválida responde 401.

| Método y ruta | Uso |
|---|---|
| `GET /api/v1/integration/tenancies/{tenant_id}/license` | Licencia de un tenant (404 si no es de este SaaS). Al iniciar sesión, «Sincronizar ahora» y alta. |
| `GET /api/v1/integration/licenses?updated_since=<iso>` | Licencias de sus tenencias; con `updated_since`, solo las que cambiaron desde ese momento. Arreglo de licencias. |

La primera consulta de una tenencia queda registrada en la central (`provisioned_at`): el owner ve
en la consola si el SaaS ya la recibió.

## Alta de una empresa

1. En la central, el owner crea la tenencia (cliente + SaaS + plan) con su pago o su prueba.
2. Copia el `tenant_id` de la tenencia.
3. En la consola del SaaS, registra la empresa con ese id: el SaaS consulta la licencia, crea el
   tenant con `tenant` y guarda la licencia.
4. El SaaS invita a su administrador inicial (cada SaaS gestiona sus usuarios: la central no envía
   administradores ni contraseñas).
