const crypto = require('crypto');
const db = require('../db/client');

/**
 * Middleware para verificar HMAC de webhooks de Shopify
 */
function verifyShopifyHmac(req, res, next) {
  const hmac = req.query.hmac || req.get('x-shopify-hmac-sha256');
  const body = req.rawBody || JSON.stringify(req.body);

  if (!hmac) {
    return res.status(401).json({ error: 'Missing HMAC' });
  }

  const hash = crypto
    .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
    .update(body, 'utf8')
    .digest('base64');

  if (hash !== hmac) {
    return res.status(401).json({ error: 'Invalid HMAC' });
  }

  next();
}

/**
 * Middleware para verificar que el shop está instalado y obtener su token
 */
async function verifyInstalledShop(req, res, next) {
  const shop = req.query.shop || req.body.shop;

  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }

  try {
    const result = await db.query('SELECT * FROM shopify_stores WHERE shop_domain = $1', [shop]);

    if (result.rows.length === 0) {
      return res.status(403).json({ error: 'Store not installed' });
    }

    req.store = result.rows[0];
    next();
  } catch (err) {
    console.error('[Auth] Database error:', err);
    res.status(500).json({ error: 'Authentication error' });
  }
}

/**
 * Middleware para verificar API key de admin (internal use)
 */
function verifyAdminKey(req, res, next) {
  const apiKey = req.get('x-api-key') || req.query.api_key;
  const expectedKey = process.env.SPFPAY_ADMIN_KEY;

  if (!expectedKey) {
    console.warn('[Auth] SPFPAY_ADMIN_KEY not configured');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  if (!apiKey || apiKey !== expectedKey) {
    return res.status(401).json({ error: 'Invalid API key' });
  }

  next();
}

module.exports = {
  verifyShopifyHmac,
  verifyInstalledShop,
  verifyAdminKey,
};
