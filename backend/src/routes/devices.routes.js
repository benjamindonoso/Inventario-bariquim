const express = require('express');
const pool = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken, requireRole('admin'));

router.get('/', async (req, res) => {
  const result = await pool.query(
    `SELECT d.*, u.name AS user_name FROM devices d
     JOIN users u ON u.id = d.user_id ORDER BY d.created_at DESC`
  );
  res.json(result.rows);
});

router.put('/:id/authorize', async (req, res) => {
  const { authorized } = req.body;
  const result = await pool.query(
    'UPDATE devices SET authorized = $1 WHERE id = $2 RETURNING *',
    [!!authorized, req.params.id]
  );
  res.json(result.rows[0]);
});

module.exports = router;
