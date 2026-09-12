const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const router = express.Router();

// Inicio de sesión. Registra el dispositivo la primera vez (queda pendiente
// de autorización por el administrador antes de poder operar).
router.post('/login', async (req, res) => {
  const { username, password, device_name } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Usuario y contraseña son requeridos' });
  }
  try {
    const result = await pool.query(
      'SELECT * FROM users WHERE username = $1 AND active = true',
      [username]
    );
    const user = result.rows[0];
    if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Credenciales inválidas' });

    let deviceId = null;
    if (device_name) {
      const existing = await pool.query(
        'SELECT * FROM devices WHERE user_id = $1 AND device_name = $2',
        [user.id, device_name]
      );
      if (existing.rows.length > 0) {
        deviceId = existing.rows[0].id;
        if (!existing.rows[0].authorized) {
          return res.status(403).json({ error: 'Dispositivo pendiente de autorización por el administrador' });
        }
      } else {
        const inserted = await pool.query(
          `INSERT INTO devices (user_id, device_name, authorized) VALUES ($1, $2, $3) RETURNING id`,
          [user.id, device_name, user.role === 'admin']
        );
        deviceId = inserted.rows[0].id;
        if (user.role !== 'admin') {
          return res.status(403).json({ error: 'Dispositivo registrado. Pide al administrador que lo autorice e inicia sesión de nuevo.' });
        }
      }
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, role: user.role, device_id: deviceId },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.json({
      token,
      user: { id: user.id, name: user.name, role: user.role, username: user.username },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

module.exports = router;
