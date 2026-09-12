require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../src/db');

async function main() {
  const [, , username, password, ...nameParts] = process.argv;
  const name = nameParts.join(' ');
  if (!username || !password || !name) {
    console.log('Uso: node scripts/create-admin.js <usuario> <contraseña> <Nombre completo>');
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (name, username, password_hash, role, active)
     VALUES ($1, $2, $3, 'admin', true)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, active = true`,
    [name, username, hash]
  );
  console.log(`Administrador "${username}" creado/actualizado correctamente.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
