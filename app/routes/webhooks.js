const express = require('express');
const db = require('../db/client');
const { verifyShopifyHmac } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /webhooks/recurrente
 * Webhook de confirmación de pago desde Recurrente Guatemala
 *
 * Payload esperado:
 * {
 *   "event": "payment.completed" | "payment.failed",
 *   "transaction_id": "RFC_123456",
 *   "order_id": "123456789",
 *   "amount": 100.50,
 *   "currency": "GTQ",
 *   "status": "completed" | "failed",
 *   "intent_id": "uuid-of-intent",
 *   "metadata": {...}
 * }
 */
router.post('/recurrente', async (req, res) => {
  const { event, transaction_id, order_id, amount, currency, status, intent_id, metadata } = req.body;

  console.log(`[Webhook Recurrente] Event: ${event}, Order: ${order_id}, Status: ${status}`);

  if (!intent_id || !order_id) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    // Verificar que la intención existe
    const intentResult = await db.query(
      `SELECT * FROM payment_intents WHERE id = $1`,
      [intent_id]
    );

    if (intentResult.rows.length === 0) {
      console.warn(`[Webhook] Intent not found: ${intent_id}`);
      return res.status(404).json({ error: 'Intent not found' });
    }

    const intent = intentResult.rows[0];
    const { v4: uuidv4 } = require('uuid');

    // Crear registro de transacción
    const txId = uuidv4();
    await db.query(
      `INSERT INTO payment_transactions 
       (id, payment_intent_id, shop_domain, order_id, recurrente_transaction_id, amount, currency, status, raw_response, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)`,
      [
        txId,
        intent_id,
        intent.shop_domain,
        order_id,
        transaction_id,
        amount,
        currency,
        status,
        JSON.stringify(req.body),
      ]
    );

    // Actualizar estado del intent
    if (status === 'completed') {
      await db.query(
        `UPDATE payment_intents SET status = 'completed' WHERE id = $1`,
        [intent_id]
      );

      // TODO: Aquí llamar Shopify Admin API para marcar order como pagada
      console.log(`[Webhook] Payment completed for order: ${order_id}`);
    } else if (status === 'failed') {
      await db.query(
        `UPDATE payment_intents SET status = 'failed' WHERE id = $1`,
        [intent_id]
      );
      console.warn(`[Webhook] Payment failed for order: ${order_id}`);
    }

    // Responder con éxito al webhook
    res.json({
      success: true,
      message: 'Webhook processed',
      transaction_id: txId,
    });
  } catch (err) {
    console.error('[Webhook] Error processing Recurrente webhook:', err);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

/**
 * POST /webhooks/shopify
 * Webhook de eventos de Shopify (órdenes, clientes, etc)
 */
router.post('/shopify', verifyShopifyHmac, async (req, res) => {
  const topic = req.get('x-shopify-topic');
  const shop = req.get('x-shopify-shop-api-version');

  console.log(`[Webhook Shopify] Topic: ${topic}`);

  try {
    // Guardar webhook en base de datos para procesamiento asíncrono
    await db.query(
      `INSERT INTO webhooks (shop_domain, webhook_id, topic, payload)
       VALUES ($1, $2, $3, $4)`,
      [
        shop,
        `${Date.now()}-${Math.random()}`,
        topic,
        JSON.stringify(req.body),
      ]
    );

    // Procesar según topic
    switch (topic) {
      case 'orders/created':
        console.log(`[Webhook] New order created: ${req.body.id}`);
        // TODO: Implementar lógica según necesidad
        break;

      case 'orders/updated':
        console.log(`[Webhook] Order updated: ${req.body.id}`);
        break;

      case 'app/uninstalled':
        console.log('[Webhook] App uninstalled');
        // TODO: Limpiar datos asociados
        break;

      default:
        console.log(`[Webhook] Unhandled topic: ${topic}`);
    }

    res.json({ success: true });
  } catch (err) {
    console.error('[Webhook Shopify] Error:', err);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

/**
 * GET /webhooks/status/:intent_id
 * Obtener estado de un pago (polling desde frontend)
 */
router.get('/status/:intentId', async (req, res) => {
  const { intentId } = req.params;

  try {
    const result = await db.query(
      `SELECT * FROM payment_intents WHERE id = $1`,
      [intentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Intent not found' });
    }

    const intent = result.rows[0];

    res.json({
      intent_id: intent.id,
      status: intent.status,
      amount: intent.amount,
      currency: intent.currency,
      order_id: intent.order_id,
      created_at: intent.created_at,
      updated_at: intent.updated_at,
    });
  } catch (err) {
    console.error('[Webhook] Status error:', err);
    res.status(500).json({ error: 'Failed to get status' });
  }
});

module.exports = router;
