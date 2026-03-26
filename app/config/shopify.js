const shopify = require('@shopify/shopify-api').shopifyApp;
const { ApiVersion, Session } = require('@shopify/shopify-api');

// Configurar cliente de Shopify
const shopifyConfig = {
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecret: process.env.SHOPIFY_API_SECRET,
  scopes: process.env.SHOPIFY_SCOPES?.split(',') || [
    'write_orders',
    'read_orders',
    'write_products',
    'read_products',
    'write_fulfillments',
    'read_fulfillments',
  ],
  host: process.env.SHOPIFY_HOST || 'spfpay.epic.gt',
  apiVersion: ApiVersion.July24,
  isEmbeddedApp: false,
  logger: {
    log: (msg) => console.log(`[Shopify] ${msg}`),
    warn: (msg) => console.warn(`[Shopify WARN] ${msg}`),
    error: (msg) => console.error(`[Shopify ERROR] ${msg}`),
  },
};

const shopifyInstance = shopify(shopifyConfig);

module.exports = {
  shopify: shopifyInstance,
  shopifyConfig,
};
