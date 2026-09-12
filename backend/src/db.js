const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'db',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'inventario',
  password: process.env.DB_PASSWORD || 'inventario',
  database: process.env.DB_NAME || 'inventario',
});

module.exports = pool;
