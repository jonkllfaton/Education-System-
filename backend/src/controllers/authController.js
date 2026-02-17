const bcrypt = require('bcryptjs');
const { query } = require('../models/db');
const { generateToken } = require('../middleware/auth');
const { auditLog } = require('../middleware/audit');
const logger = require('../utils/logger');

const authController = {
  async login(req, res) {
    const { email, password } = req.body;
    try {
      const { rows } = await query(
        'SELECT id, email, name, role, password, is_active FROM users WHERE email=$1',
        [email]
      );
      const user = rows[0];
      if (!user || !user.is_active) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

      // Update last_login
      await query('UPDATE users SET last_login=NOW() WHERE id=$1', [user.id]);
      await auditLog({ userId: user.id, action: 'LOGIN', entityType: 'user', entityId: user.id, ipAddress: req.ip });

      const token = generateToken(user);
      res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    } catch (err) {
      logger.error('Login error:', err);
      res.status(500).json({ message: 'Server error' });
    }
  },

  async me(req, res) {
    res.json(req.user);
  },

  async changePassword(req, res) {
    const { currentPassword, newPassword } = req.body;
    try {
      const { rows } = await query('SELECT password FROM users WHERE id=$1', [req.user.id]);
      const valid = await bcrypt.compare(currentPassword, rows[0].password);
      if (!valid) return res.status(400).json({ message: 'Current password incorrect' });

      const hash = await bcrypt.hash(newPassword, 12);
      await query('UPDATE users SET password=$1 WHERE id=$2', [hash, req.user.id]);
      res.json({ message: 'Password updated' });
    } catch (err) {
      logger.error('Change password error:', err);
      res.status(500).json({ message: 'Server error' });
    }
  },
};

module.exports = authController;
