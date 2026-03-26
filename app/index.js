require('dotenv').config();
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

// Middleware para parsear JSON y capturar raw body (para HMAC verification)
app.use(express.json({ verify: (req, res, buf) => req.rawBody = buf.toString('utf8') }));

// Rutas
const authRoutes = require('./routes/auth');
const paymentRoutes = require('./routes/payments');
const webhookRoutes = require('./routes/webhooks');

// Health check
app.get('/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    service: 'spfpay-app',
    version: 'v0.1.0-shopify',
    time: new Date().toISOString(),
  });
});

// Auth routes
app.use('/auth', authRoutes);

// Payment routes
app.use('/api', paymentRoutes);

// Webhook routes
app.use('/webhooks', webhookRoutes);

// Root endpoint
app.get('/', (_req, res) => {
  res.json({
    name: 'SPFPay Backend',
    version: '0.1.0',
    status: 'running',
    endpoints: {
      auth: [
        'GET /auth/install?shop=store.myshopify.com',
        'GET /auth/callback',
        'POST /auth/uninstall',
      ],
      payments: [
        'POST /api/pay-intents',
        'GET /checkout/:intent_id',
        'POST /api/orders/:order_id/mark-paid',
      ],
      webhooks: [
        'POST /webhooks/recurrente',
        'POST /webhooks/shopify',
        'GET /webhooks/status/:intent_id',
      ],
    },
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('[Error]', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

app.listen(port, () => {
  console.log(`[SPFPay] App listening on port ${port}`);
  console.log(`[SPFPay] Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`[SPFPay] Shopify API Key: ${process.env.SHOPIFY_API_KEY ? 'Configured' : 'Missing'}`);
  console.log(`[SPFPay] Database: ${process.env.POSTGRES_HOST || 'db'}:${process.env.POSTGRES_PORT || 5432}`);
});
