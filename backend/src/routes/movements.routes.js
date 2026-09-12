const express = require('express');
const pool = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

// Registrar un movimiento (entrada, salida o devolución).
// El stock final SIEMPRE lo calcula el servidor, nunca lo envía el cliente.
router.post('/', async (req, res) => {
  const { product_id, type, quantity } = req.body;
  const validTypes = ['entrada', 'salida', 'devolucion', 'ajuste'];

  if (!product_id || !type || !quantity || Number(quantity) <= 0) {
    return res.status(400).json({ error: 'Datos incompletos' });
  }
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: 'Tipo de movimiento inválido' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const productResult = await client.query(
      'SELECT * FROM products WHERE id = $1 FOR UPDATE',
      [product_id]
    );
    if (productResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    const product = productResult.rows[0];
    // Postgres devuelve las columnas NUMERIC como texto para no perder precisión;
    // las convertimos a número y redondeamos a 2 decimales (kilos).
    const round2 = (n) => Math.round(n * 100) / 100;
    const qty = round2(Number(quantity));
    const stockBefore = round2(Number(product.stock));
    let stockAfter;

    if (type === 'salida') {
      stockAfter = round2(stockBefore - qty);
      if (stockAfter < 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Stock insuficiente' });
      }
    } else {
      stockAfter = round2(stockBefore + qty);
    }

    await client.query('UPDATE products SET stock = $1 WHERE id = $2', [stockAfter, product_id]);

    const movement = await client.query(
      `INSERT INTO stock_movements (product_id, user_id, device_id, type, quantity, stock_before, stock_after)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [product_id, req.user.id, req.user.device_id || null, type, qty, stockBefore, stockAfter]
    );

    await client.query('COMMIT');
    res.status(201).json(movement.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Error al registrar movimiento' });
  } finally {
    client.release();
  }
});

// Historial de movimientos (solo admin)
router.get('/', requireRole('admin'), async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 500);
  try {
    const result = await pool.query(
      `SELECT m.*, p.name AS product_name, u.name AS user_name
       FROM stock_movements m
       JOIN products p ON p.id = m.product_id
       JOIN users u ON u.id = m.user_id
       ORDER BY m.created_at DESC LIMIT $1`,
      [limit]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener movimientos' });
  }
});

module.exports = router;
