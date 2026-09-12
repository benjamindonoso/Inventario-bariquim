const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken, requireRole('admin'));

router.get('/', async (req, res) => {
  const result = await pool.query(
    'SELECT id, name, username, role, active, created_at FROM users ORDER BY name'
  );
  res.json(result.rows);
});

router.post('/', async (req, res) => {
  const { name, username, password, role } = req.body;
  if (!name || !username || !password || !role) {
    return res.status(400).json({ error: 'Todos los campos son requeridos' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (name, username, password_hash, role) VALUES ($1,$2,$3,$4)
       RETURNING id, name, username, role, active`,
      [name, username, hash, role]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'El usuario ya existe' });
    res.status(500).json({ error: 'Error al crear usuario' });
  }
});

router.put('/:id', async (req, res) => {
  const { name, role, active, password } = req.body;
  try {
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      await pool.query('UPDATE users SET password_hash=$1 WHERE id=$2', [hash, req.params.id]);
    }
    const result = await pool.query(
      `UPDATE users SET name=$1, role=$2, active=$3 WHERE id=$4
       RETURNING id, name, username, role, active`,
      [name, role, active, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar usuario' });
  }
});

// Eliminar usuario (borrado lógico: se marca active = false en vez de
// borrar la fila, porque dispositivos y movimientos ya guardados referencian
// este usuario y necesitamos conservar ese historial).
router.delete('/:id', async (req, res) => {
  const targetId = Number(req.params.id);

  if (targetId === req.user.id) {
    return res.status(400).json({ error: 'No puedes eliminar tu propio usuario' });
  }

  try {
    const target = await pool.query('SELECT role, active FROM users WHERE id = $1', [targetId]);
    if (target.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    if (!target.rows[0].active) {
      return res.status(404).json({ error: 'Ese usuario ya estaba eliminado' });
    }

    // Evita dejar el sistema sin ningún administrador activo.
    if (target.rows[0].role === 'admin') {
      const admins = await pool.query(
        "SELECT COUNT(*) FROM users WHERE role = 'admin' AND active = true"
      );
      if (parseInt(admins.rows[0].count, 10) <= 1) {
        return res.status(400).json({ error: 'No puedes eliminar al único administrador activo' });
      }
    }

    await pool.query('UPDATE users SET active = false WHERE id = $1', [targetId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar usuario' });
  }
});

module.exports = router;
