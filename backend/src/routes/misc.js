const router = require('express').Router();
const { query } = require('../models/db');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Departments
router.get('/departments', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT d.*, COUNT(s.id) FILTER (WHERE s.deleted_at IS NULL AND s.status='Active') AS active_students
       FROM departments d
       LEFT JOIN programs p ON p.department_id = d.id
       LEFT JOIN students s ON s.program_id = p.id
       WHERE d.is_active=true
       GROUP BY d.id ORDER BY d.name`
    );
    res.json(rows);
  } catch { res.status(500).json({ message: 'Server error' }); }
});

// Programs
router.get('/programs', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT p.*, d.name AS department_name, d.code AS department_code,
              COUNT(s.id) FILTER (WHERE s.deleted_at IS NULL) AS total_students
       FROM programs p
       LEFT JOIN departments d ON p.department_id = d.id
       LEFT JOIN students s ON s.program_id = p.id
       WHERE p.is_active=true
       GROUP BY p.id, d.name, d.code ORDER BY p.name`
    );
    res.json(rows);
  } catch { res.status(500).json({ message: 'Server error' }); }
});

// Audit logs (admin only)
router.get('/audit-logs', authorize('admin'), async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const offset = (Math.max(parseInt(req.query.page) || 1, 1) - 1) * limit;
    const { rows } = await query(
      `SELECT al.*, u.name AS user_name, u.email AS user_email
       FROM audit_logs al LEFT JOIN users u ON al.user_id=u.id
       ORDER BY al.created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    res.json(rows);
  } catch { res.status(500).json({ message: 'Server error' }); }
});

// Import logs
router.get('/import-logs', authorize('admin','staff'), async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT il.*, u.name AS user_name FROM import_logs il
       LEFT JOIN users u ON il.user_id=u.id
       ORDER BY il.started_at DESC LIMIT 20`
    );
    res.json(rows);
  } catch { res.status(500).json({ message: 'Server error' }); }
});

module.exports = router;
