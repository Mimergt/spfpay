const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  user: process.env.POSTGRES_USER || 'spfpay',
  password: process.env.POSTGRES_PASSWORD,
  host: process.env.POSTGRES_HOST || 'db',
  port: process.env.POSTGRES_PORT || 5432,
  database: process.env.POSTGRES_DB || 'spfpay',
});

// Inicializar schema al conectar
async function initializeSchema() {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schema);
    console.log('[DB] Schema initialized successfully');
  } catch (err) {
    console.error('[DB] Error initializing schema:', err.message);
  }
}

// Esperar a que se inicialice
pool.on('connect', async () => {
  await initializeSchema();
});

module.exports = pool;
