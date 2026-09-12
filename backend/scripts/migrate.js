require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../src/db');

async function main() {
  const dir = path.join(__dirname, '../migrations');
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    console.log(`Aplicando ${file}...`);
    await pool.query(sql);
  }

  console.log('Migraciones aplicadas correctamente.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Error al aplicar migraciones:', err.message);
  process.exit(1);
});
