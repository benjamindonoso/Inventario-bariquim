require('dotenv').config();
const pool = require('../src/db');

// Detecta productos ACTIVOS que ya son duplicados por nombre (ignorando
// mayúsculas/minúsculas y espacios de más). Está pensado para correrse
// ANTES de aplicar la migración 002, que agrega una restricción única
// sobre nombre + variante: si ya existen duplicados, esa migración fallará
// hasta que se resuelvan.
async function main() {
  const result = await pool.query(`
    SELECT
      regexp_replace(lower(trim(name)), '\\s+', ' ', 'g') AS nombre_normalizado,
      array_agg(id ORDER BY id) AS ids,
      array_agg(name ORDER BY id) AS nombres,
      array_agg(barcode ORDER BY id) AS codigos
    FROM products
    WHERE active = true
    GROUP BY 1
    HAVING count(*) > 1
    ORDER BY 1
  `);

  if (result.rows.length === 0) {
    console.log('No se encontraron productos activos duplicados por nombre. Puedes migrar con seguridad.');
    process.exit(0);
  }

  console.log(`Se encontraron ${result.rows.length} grupo(s) de productos con nombres duplicados:\n`);
  for (const row of result.rows) {
    console.log(`- "${row.nombre_normalizado}":`);
    row.ids.forEach((id, i) => {
      console.log(`    id=${id}  nombre="${row.nombres[i]}"  codigo=${row.codigos[i] || '(sin código)'}`);
    });
    console.log('  -> Antes de migrar: si son el mismo producto, deja uno activo y elimina el resto');
    console.log('     (o traspasa el stock a uno solo). Si en realidad son variantes distintas');
    console.log('     (ej. una es "hierba" y otra "polvo"), edítalas para dejarlo claro en el nombre');
    console.log('     y luego usa el nuevo campo "Variante" al editar el producto.\n');
  }
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
