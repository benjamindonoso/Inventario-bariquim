const express = require('express');
const pool = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken, requireRole('admin'));

router.get('/summary', async (req, res) => {
  try {
    const products = await pool.query('SELECT COUNT(*) FROM products WHERE active = true');
    const stock = await pool.query('SELECT COALESCE(SUM(stock),0) AS total FROM products WHERE active = true');
    const lowStock = await pool.query(
      'SELECT COUNT(*) FROM products WHERE active = true AND stock <= minimum_stock'
    );
    const recent = await pool.query(
      `SELECT m.*, p.name AS product_name, u.name AS user_name
       FROM stock_movements m
       JOIN products p ON p.id = m.product_id
       JOIN users u ON u.id = m.user_id
       ORDER BY m.created_at DESC LIMIT 10`
    );
    res.json({
      total_products: parseInt(products.rows[0].count, 10),
      total_stock: parseInt(stock.rows[0].total, 10),
      low_stock: parseInt(lowStock.rows[0].count, 10),
      recent_movements: recent.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener resumen' });
  }
});

module.exports = router;
