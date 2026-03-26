# SPFPay Shopify Integration Setup

## Configuración de la Aplicación Privada en Shopify

### Paso 1: Crear la App en Shopify Partner Dashboard

1. Accede a [Shopify Partner Dashboard](https://partners.shopify.com)
2. Ve a **Apps and integrations** → **App**
3. Haz clic en **Create app**
4. Selecciona **Create an app**
   - **App name**: SPFPay
   - **App type**: Public app (pour futuro) o Private app (para MVP)

### Paso 2: Configurar Permisos (Scopes)

Dentro de tu app en Partner Dashboard:

1. **Configuration** → **Admin API scopes**
2. Habilita estos permisos:
   - `write_orders` - Escribir órdenes
   - `read_orders` - Leer órdenes
   - `write_products` - Escribir productos
   - `read_products` - Leer productos
   - `write_fulfillments` - Escribir fulfillments
   - `read_fulfillments` - Leer fulfillments

3. **Save** y haz clic en **Reinstall** si es necesario

### Paso 3: Obtener Credenciales

1. Ve a **Configuration**
2. Busca **Admin API**
3. Copia:
   - **API Key** → `SHOPIFY_API_KEY`
   - **API Secret** → `SHOPIFY_API_SECRET`

### Paso 4: Configurar URLs de Redirección (Redirect URIs)

En **Configuration** → **Redirect URIs**, agrega:

```
https://spfpay.epic.gt/auth/callback
```

## Configuración del Archivo .env

Actualiza `/opt/spfpay/.env` en el servidor:

```bash
# Shopify
SHOPIFY_API_KEY=tu_api_key_aqui
SHOPIFY_API_SECRET=tu_api_secret_aqui
SHOPIFY_HOST=spfpay.epic.gt

# Recurrente (será configurado después)
RECURRENTE_API_KEY=tu_clave_recurrente
RECURRENTE_SECRET=tu_secret_recurrente
RECURRENTE_BASE_URL=https://api.recurrente.gt

# SPFPay
SPFPAY_ADMIN_KEY=genera_una_clave_segura_aqui
SPFPAY_BASE_URL=https://spfpay.epic.gt
```

## Instalación Inicial de la App

Una vez configurado, abre en tu navegador:

```
https://spfpay.epic.gt/auth/install?shop=tunegocio.myshopify.com
```

Reemplaza `tunegocio` con el nombre real de tu tienda de pruebas.

El flujo:
1. Serás redirigido a Shopify para autorizar
2. SPFPay obtiene el `access_token` permanente
3. La tienda se registra en la BD

## Testing de Endpoints

### 1. Crear Intención de Pago

```bash
curl -X POST https://spfpay.epic.gt/api/pay-intents \
  -H "Content-Type: application/json" \
  -H "x-shop-domain: tunegocio.myshopify.com" \
  -d '{
    "shop": "tunegocio.myshopify.com",
    "order_id": "123456789",
    "amount": 100.50,
    "currency": "GTQ",
    "customer_email": "customer@example.com",
    "callback_url": "https://tunegocio.myshopify.com/orders/123456789"
  }'
```

**Respuesta esperada:**
```json
{
  "success": true,
  "intent_id": "uuid-aqui",
  "redirect_url": "https://spfpay.epic.gt/checkout/uuid-aqui",
  "expires_at": "2026-03-26T20:00:00Z"
}
```

### 2. Consultar Estado del Pago

```bash
curl https://spfpay.epic.gt/webhooks/status/uuid-aqui
```

## Próximos Pasos

1. ✅ Integración con Shopify Auth
2. ⏳ Integración con Recurrente checkout
3. ⏳ Webhook de confirmación de pago
4. ⏳ Llamada a Shopify Admin API para marcar orden como pagada
5. ⏳ Testing end-to-end en ambiente de pruebas
6. ⏳ Seguridad y validaciones
7. ⏳ Documentación de API pública

## Troubleshooting

### Error: "Invalid shop domain"
- Verifica que uses el formato `tunegocio.myshopify.com`

### Error: "SHOPIFY_API_KEY not configured"
- Verifica que las variables de entorno se actualizaron correctamente en `.env`
- Redeploy: `docker compose up -d --build`

### No hay certificado HTTPS
- Verifica que Cloudflare DNS apunta correctamente a `216.238.89.55`
- Espera a que Caddy auto-renueve el certificado (puede tardar 5-10 minutos)

