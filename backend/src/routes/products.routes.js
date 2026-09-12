const express = require('express');
const pool = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

// Buscar productos por nombre o código de barras
router.get('/', async (req, res) => {
  const { search } = req.query;
  try {
    let result;
    if (search) {
      result = await pool.query(
        `SELECT p.*, c.name AS category_name FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.active = true AND (p.name ILIKE $1 OR p.barcode ILIKE $1)
         ORDER BY p.name LIMIT 50`,
        [`%${search}%`]
      );
    } else {
      result = await pool.query(
        `SELECT p.*, c.name AS category_name FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.active = true ORDER BY p.name LIMIT 100`
      );
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al buscar productos' });
  }
});

// Buscar por código de barras exacto (usado al escanear)
router.get('/barcode/:code', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM products WHERE barcode = $1 AND active = true',
      [req.params.code]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error del servidor' });
  }
});

// Solo admin: productos activos cuyo stock está en el mínimo o por debajo,
// ordenados del más crítico (mayor déficit) al menos crítico.
router.get('/low-stock', requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*, c.name AS category_name FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.active = true AND p.stock <= p.minimum_stock
       ORDER BY (p.stock - p.minimum_stock) ASC, p.name`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener productos con stock bajo' });
  }
});

// Solo admin: crear producto.
// Si no se especifica código de barras (caso normal al cargar productos nuevos
// sin etiqueta física todavía), se genera uno interno automáticamente a partir
// del id, por ejemplo "PRD-000042". Si más adelante consiguen códigos de barra
// reales, pueden editarlos desde "Editar producto".
router.post('/', requireRole('admin'), async (req, res) => {
  const { barcode, name, category_id, stock, minimum_stock, variant } = req.body;
  if (!name) return res.status(400).json({ error: 'El nombre es requerido' });
  const cleanVariant = (variant || 'Entera').trim() || 'Entera';

  try {
    // Protección contra duplicados: mismo nombre (sin importar mayúsculas ni
    // espacios de más) + misma variante, entre productos activos. Esto es lo
    // que hace que "hercampuri" y "Hercampuri" cuenten como el mismo producto,
    // pero "Hercampuri" (Entera) y "Hercampuri" (Polvo) se permitan como
    // productos distintos.
    const existing = await pool.query(
      `SELECT id, name, barcode, variant FROM products
       WHERE active = true
         AND regexp_replace(lower(trim(name)), '\\s+', ' ', 'g') = regexp_replace(lower(trim($1)), '\\s+', ' ', 'g')
         AND lower(trim(variant)) = lower(trim($2))`,
      [name, cleanVariant]
    );
    if (existing.rows.length > 0) {
      const dup = existing.rows[0];
      return res.status(409).json({
        error: `Ya existe un producto activo llamado "${dup.name}" con la variante "${dup.variant}" (código ${dup.barcode || 'sin código'}). Si quieres sumar stock, edítalo en vez de crear uno nuevo.`,
      });
    }

    const result = await pool.query(
      `INSERT INTO products (barcode, name, category_id, stock, minimum_stock, variant)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [barcode || null, name, category_id || null, stock || 0, minimum_stock || 0, cleanVariant]
    );
    let product = result.rows[0];

    if (!barcode) {
      const generated = `PRD-${String(product.id).padStart(6, '0')}`;
      const updated = await pool.query(
        'UPDATE products SET barcode = $1 WHERE id = $2 RETURNING *',
        [generated, product.id]
      );
      product = updated.rows[0];
    }

    res.status(201).json(product);
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      if (err.constraint === 'ux_products_name_variant_active') {
        return res.status(409).json({ error: 'Ya existe un producto activo con ese nombre y esa variante.' });
      }
      return res.status(409).json({ error: 'Ese código de barras ya existe' });
    }
    res.status(500).json({ error: 'Error al crear producto' });
  }
});

// Solo admin: editar producto (no permite editar el stock directamente,
// eso solo ocurre mediante movimientos)
router.put('/:id', requireRole('admin'), async (req, res) => {
  const { barcode, name, category_id, minimum_stock, variant } = req.body;
  const cleanVariant = (variant || 'Entera').trim() || 'Entera';
  try {
    const existing = await pool.query(
      `SELECT id, name, barcode, variant FROM products
       WHERE active = true
         AND id <> $3
         AND regexp_replace(lower(trim(name)), '\\s+', ' ', 'g') = regexp_replace(lower(trim($1)), '\\s+', ' ', 'g')
         AND lower(trim(variant)) = lower(trim($2))`,
      [name, cleanVariant, req.params.id]
    );
    if (existing.rows.length > 0) {
      const dup = existing.rows[0];
      return res.status(409).json({
        error: `Ya existe otro producto activo llamado "${dup.name}" con la variante "${dup.variant}".`,
      });
    }

    const result = await pool.query(
      `UPDATE products SET barcode=$1, name=$2, category_id=$3, minimum_stock=$4, variant=$5
       WHERE id=$6 RETURNING *`,
      [barcode || null, name, category_id || null, minimum_stock || 0, cleanVariant, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      if (err.constraint === 'ux_products_name_variant_active') {
        return res.status(409).json({ error: 'Ya existe otro producto activo con ese nombre y esa variante.' });
      }
      return res.status(409).json({ error: 'Ese código de barras ya existe' });
    }
    res.status(500).json({ error: 'Error al actualizar producto' });
  }
});

// Solo admin: eliminar producto (borrado lógico: se marca inactive = false
// en vez de borrar la fila, para no perder el historial de movimientos que
// ya lo referencian).
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE products SET active = false WHERE id = $1 AND active = true RETURNING id',
      [req.params.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Producto no encontrado o ya estaba eliminado' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar producto' });
  }
});

module.exports = router;
