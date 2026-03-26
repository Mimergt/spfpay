const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/client');
const { verifyInstalledShop } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/pay-intents
 * Crear una nueva intención de pago (punto de entrada desde Shopify)
 * 
 * Body:
 * {
 *   "shop": "store.myshopify.com",
 *   "order_id": "123456789",
 *   "amount": 100.50,
 *   "currency": "GTQ",
 *   "customer_email": "customer@example.com",
 *   "cart_items": [...],
 *   "callback_url": "https://store.com/checkout/success"
 * }
 */
router.post('/pay-intents', verifyInstalledShop, async (req, res) => {
  const { order_id, amount, currency = 'GTQ', customer_email, callback_url } = req.body;
  const shop = req.store.shop_domain;

  if (!order_id || !amount) {
    return res.status(400).json({ error: 'Missing required fields: order_id, amount' });
  }

  try {
    const intentId = uuidv4();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // Expira en 15 minutos

    // Guardar intención de pago
    await db.query(
      `INSERT INTO payment_intents 
       (id, shop_domain, order_id, amount, currency, customer_email, status, expires_at, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        intentId,
        shop,
        order_id,
        amount,
        currency,
        customer_email,
        'pending',
        expiresAt,
        JSON.stringify({ callback_url }),
      ]
    );

    // URL de redirección a Recurrente
    const redirectUrl = `${process.env.SPFPAY_REDIRECT_URL || 'https://spfpay.epic.gt'}/checkout/${intentId}`;

    res.json({
      success: true,
      intent_id: intentId,
      redirect_url: redirectUrl,
      expires_at: expiresAt,
    });
  } catch (err) {
    console.error('[Pay] Create intent error:', err);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

/**
 * GET /checkout/:intent_id
 * Página de checkout que redirige a Recurrente
 */
router.get('/checkout/:intentId', async (req, res) => {
  const { intentId } = req.params;

  try {
    const result = await db.query(
      `SELECT * FROM payment_intents WHERE id = $1 AND status = 'pending'`,
      [intentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Payment intent not found or expired' });
    }

    const intent = result.rows[0];

    // Verificar que no ha expirado
    if (new Date(intent.expires_at) < new Date()) {
      return res.status(410).json({ error: 'Payment intent expired' });
    }

    // Construir URL de redirección a Recurrente
    // Este es un placeholder - ajustar según documentación de Recurrente
    const recurrenteCheckoutUrl = new URL(
      'https://recurrente.gt/checkout' // Placeholder
    );

    recurrenteCheckoutUrl.searchParams.append('amount', intent.amount);
    recurrenteCheckoutUrl.searchParams.append('currency', intent.currency);
    recurrenteCheckoutUrl.searchParams.append('customer_email', intent.customer_email);
    recurrenteCheckoutUrl.searchParams.append('order_id', intent.order_id);
    recurrenteCheckoutUrl.searchParams.append('intent_id', intentId);
    recurrenteCheckoutUrl.searchParams.append('callback_url', `${process.env.SPFPAY_BASE_URL || 'https://spfpay.epic.gt'}/webhooks/recurrente`);

    // Return HTML con redirect automático
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Procesando pago...</title>
        <meta charset="UTF-8">
      </head>
      <body>
        <h1>Redirigiendo a Recurrente...</h1>
        <p>Por favor espera mientras procesamos tu pago.</p>
        <script>
          window.location.href = '${recurrenteCheckoutUrl.toString()}';
        </script>
      </body>
      </html>
    `);
  } catch (err) {
    console.error('[Pay] Checkout error:', err);
    res.status(500).json({ error: 'Failed to process checkout' });
  }
});

/**
 * POST /api/orders/:order_id/mark-paid
 * (Interno) Marcar orden como pagada en Shopify
 * Requiere x-api-key header
 */
router.post('/orders/:orderId/mark-paid', async (req, res) => {
  const { orderId } = req.params;
  const apiKey = req.get('x-api-key');

  if (!apiKey || apiKey !== process.env.SPFPAY_ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    // Buscar transacción completada
    const txResult = await db.query(
      `SELECT * FROM payment_transactions 
       WHERE order_id = $1 AND status = 'completed'
       ORDER BY created_at DESC LIMIT 1`,
      [orderId]
    );

    if (txResult.rows.length === 0) {
      return res.status(404).json({ error: 'No completed transaction found' });
    }

    const transaction = txResult.rows[0];

    // Obtener store para acceso a Shopify API
    const storeResult = await db.query(
      `SELECT * FROM shopify_stores WHERE shop_domain = $1`,
      [transaction.shop_domain]
    );

    if (storeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    const store = storeResult.rows[0];

    // TODO: Llamar Shopify Admin API para marcar order como pagada
    // Esto será implementado en la siguiente fase

    res.json({
      success: true,
      message: 'Order marked as paid (pending full Shopify API integration)',
      order_id: orderId,
    });
  } catch (err) {
    console.error('[Pay] Mark paid error:', err);
    res.status(500).json({ error: 'Failed to mark order as paid' });
  }
});

module.exports = router;
