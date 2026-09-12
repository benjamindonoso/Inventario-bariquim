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

// Solo admin: crear producto.
// Si no se especifica código de barras (caso normal al cargar productos nuevos
// sin etiqueta física todavía), se genera uno interno automáticamente a partir
// del id, por ejemplo "PRD-000042". Si más adelante consiguen códigos de barra
// reales, pueden editarlos desde "Editar producto".
router.post('/', requireRole('admin'), async (req, res) => {
  const { barcode, name, category_id, stock, minimum_stock } = req.body;
  if (!name) return res.status(400).json({ error: 'El nombre es requerido' });
  try {
    const result = await pool.query(
      `INSERT INTO products (barcode, name, category_id, stock, minimum_stock)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [barcode || null, name, category_id || null, stock || 0, minimum_stock || 0]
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
    if (err.code === '23505') return res.status(409).json({ error: 'Ese código de barras ya existe' });
    res.status(500).json({ error: 'Error al crear producto' });
  }
});

// Solo admin: editar producto (no permite editar el stock directamente,
// eso solo ocurre mediante movimientos)
router.put('/:id', requireRole('admin'), async (req, res) => {
  const { barcode, name, category_id, minimum_stock } = req.body;
  try {
    const result = await pool.query(
      `UPDATE products SET barcode=$1, name=$2, category_id=$3, minimum_stock=$4
       WHERE id=$5 RETURNING *`,
      [barcode || null, name, category_id || null, minimum_stock || 0, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar producto' });
  }
});

// Solo admin: desactivar producto (borrado lógico)
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    await pool.query('UPDATE products SET active = false WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar producto' });
  }
});

module.exports = router;
