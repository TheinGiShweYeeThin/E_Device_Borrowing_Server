const { hash, verify } = require('@node-rs/argon2');
const db = require('../config/db');

const authController = {
  register: async (req, res) => {
    try {
      const { name, password, role = 'student' } = req.body;

      if (!name || !password) {
        return res.status(400).json({ error: 'Name and password are required' });
      }

      db.query('SELECT id FROM users WHERE name = ?', [name], async (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        if (results.length > 0) return res.status(400).json({ error: 'Username already exists' });

        const passwordHash = await hash(password);
        
        db.query(
          'INSERT INTO users (name, password, role) VALUES (?, ?, ?)',
          [name, passwordHash, role],
          (error, results) => {
            if (error) return res.status(500).json({ error: error.message });
            res.status(201).json({
              message: 'User registered successfully',
              userId: results.insertId
            });
          }
        );
      });
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  login: async (req, res) => {
    try {
      const { name, password } = req.body;
      if (!name || !password) return res.status(400).json({ error: 'Name and password are required' });

      db.query('SELECT id, name, password, role FROM users WHERE name = ?', [name], async (error, results) => {
        if (error) return res.status(500).json({ error: error.message });
        if (results.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

        const user = results[0];
        
        if (user.password.startsWith('$argon2')) {
          const isValidPassword = await verify(user.password, password);
          if (!isValidPassword) return res.status(401).json({ error: 'Invalid credentials' });
        } else {
          if (user.password !== password) return res.status(401).json({ error: 'Invalid credentials' });
        }

        res.json({
          message: 'Login successful',
          user: { id: user.id, name: user.name, role: user.role }
        });
      });
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
};

module.exports = authController;