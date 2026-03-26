const express = require('express');
const { shopify } = require('../config/shopify');
const db = require('../db/client');

const router = express.Router();

/**
 * GET /auth/install
 * Inicia flujo OAuth de Shopify para instalar la app
 */
router.get('/install', (req, res) => {
  const { shop } = req.query;

  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }

  // Validar formato del shop domain
  if (!shop.includes('.myshopify.com')) {
    return res.status(400).json({ error: 'Invalid shop domain' });
  }

  try {
    const redirectUrl = shopify.auth.begin({
      shop,
      callbackPath: '/auth/callback',
      isOnline: false, // Usar offline token para acceso permanente
    });

    res.redirect(redirectUrl);
  } catch (err) {
    console.error('[Auth] Install error:', err);
    res.status(500).json({ error: 'Failed to initialize OAuth flow' });
  }
});

/**
 * GET /auth/callback
 * Callback de OAuth después de que el usuario autoriza
 */
router.get('/callback', async (req, res) => {
  const { code, hmac, shop, state } = req.query;

  if (!code || !shop) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  try {
    // Intercambiar código por token de acceso
    const session = await shopify.auth.callback({
      rawRequest: req,
    });

    const { accessToken, scope } = session;

    // Guardar store en base de datos
    await db.query(
      `INSERT INTO shopify_stores (shop_domain, access_token, scope, expires_at, updated_at)
       VALUES ($1, $2, $3, NULL, CURRENT_TIMESTAMP)
       ON CONFLICT (shop_domain) 
       DO UPDATE SET access_token = $2, scope = $3, updated_at = CURRENT_TIMESTAMP`,
      [shop, accessToken, scope]
    );

    console.log(`[Auth] Store ${shop} installed successfully`);

    // Redirigir a dashboard o página de éxito
    res.redirect(`https://${shop}/admin/apps`);
  } catch (err) {
    console.error('[Auth] Callback error:', err);
    res.status(500).json({ error: 'Failed to complete OAuth flow', details: err.message });
  }
});

/**
 * GET /auth/uninstall
 * Maneja desinstalación de la app (opcional)
 */
router.post('/uninstall', async (req, res) => {
  const { shop } = req.body;

  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }

  try {
    await db.query('DELETE FROM shopify_stores WHERE shop_domain = $1', [shop]);
    console.log(`[Auth] Store ${shop} uninstalled`);
    res.json({ success: true });
  } catch (err) {
    console.error('[Auth] Uninstall error:', err);
    res.status(500).json({ error: 'Failed to uninstall' });
  }
});

module.exports = router;
