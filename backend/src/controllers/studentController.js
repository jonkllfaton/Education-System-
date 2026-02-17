const studentService = require('../services/studentService');
const { auditLog } = require('../middleware/audit');
const logger = require('../utils/logger');

const studentController = {
  async list(req, res) {
    try {
      const result = await studentService.list(req.query);
      res.json(result);
    } catch (err) {
      logger.error('List students error:', err);
      res.status(500).json({ message: 'Failed to fetch students' });
    }
  },

  async getById(req, res) {
    try {
      const student = await studentService.getById(req.params.id);
      if (!student) return res.status(404).json({ message: 'Student not found' });
      res.json(student);
    } catch (err) {
      logger.error('Get student error:', err);
      res.status(500).json({ message: 'Failed to fetch student' });
    }
  },

  async create(req, res) {
    try {
      const student = await studentService.create(req.body, req.user.id);
      await auditLog({ userId: req.user.id, action: 'CREATE', entityType: 'student', entityId: student.id, newValues: req.body, ipAddress: req.ip });
      res.status(201).json(student);
    } catch (err) {
      if (err.status === 409) return res.status(409).json({ message: err.message, field: err.field });
      logger.error('Create student error:', err);
      res.status(500).json({ message: 'Failed to create student' });
    }
  },

  async update(req, res) {
    try {
      const old = await studentService.getById(req.params.id);
      if (!old) return res.status(404).json({ message: 'Student not found' });

      const updated = await studentService.update(req.params.id, req.body);
      await auditLog({ userId: req.user.id, action: 'UPDATE', entityType: 'student', entityId: req.params.id, oldValues: old, newValues: req.body, ipAddress: req.ip });
      res.json(updated);
    } catch (err) {
      if (err.status === 409) return res.status(409).json({ message: err.message });
      if (err.status === 400) return res.status(400).json({ message: err.message });
      logger.error('Update student error:', err);
      res.status(500).json({ message: 'Failed to update student' });
    }
  },

  async delete(req, res) {
    try {
      const deleted = await studentService.delete(req.params.id);
      if (!deleted) return res.status(404).json({ message: 'Student not found' });
      await auditLog({ userId: req.user.id, action: 'DELETE', entityType: 'student', entityId: req.params.id, ipAddress: req.ip });
      res.json({ message: 'Student deleted' });
    } catch (err) {
      logger.error('Delete student error:', err);
      res.status(500).json({ message: 'Failed to delete student' });
    }
  },

  async bulkImport(req, res) {
    try {
      const { records } = req.body;
      if (!Array.isArray(records) || records.length === 0) {
        return res.status(400).json({ message: 'No records provided' });
      }
      if (records.length > 2000) {
        return res.status(400).json({ message: 'Max 2000 records per import' });
      }
      const result = await studentService.bulkImport(records, req.user.id);
      await auditLog({ userId: req.user.id, action: 'IMPORT', entityType: 'student', newValues: { count: records.length, result }, ipAddress: req.ip });
      res.json(result);
    } catch (err) {
      logger.error('Bulk import error:', err);
      res.status(500).json({ message: 'Import failed' });
    }
  },

  async stats(req, res) {
    try {
      const stats = await studentService.getStats();
      res.json(stats);
    } catch (err) {
      logger.error('Stats error:', err);
      res.status(500).json({ message: 'Failed to fetch stats' });
    }
  },
};

module.exports = studentController;
