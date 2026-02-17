const { body, param, query, validationResult } = require('express-validator');

/**
 * Handle validation errors
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const studentValidators = {
  create: [
    body('first_name').trim().notEmpty().isLength({ max: 100 }).withMessage('First name required (max 100 chars)'),
    body('last_name').trim().notEmpty().isLength({ max: 100 }).withMessage('Last name required (max 100 chars)'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('phone').optional().matches(/^\+?[\d\s\-().]{7,20}$/).withMessage('Invalid phone format'),
    body('date_of_birth').optional().isDate().withMessage('Invalid date (YYYY-MM-DD)'),
    body('gender').optional().isIn(['Male','Female','Non-binary','Prefer not to say']),
    body('enrollment_year').isInt({ min: 1950, max: new Date().getFullYear() + 1 }).withMessage('Invalid enrollment year'),
    body('status').optional().isIn(['Active','Inactive','Graduated','Suspended','Withdrawn','Deferred']),
    body('gpa').optional().isFloat({ min: 0, max: 4.0 }).withMessage('GPA must be between 0 and 4.0'),
    body('credits_earned').optional().isInt({ min: 0 }).withMessage('Credits must be non-negative'),
    validate,
  ],
  update: [
    param('id').isUUID().withMessage('Invalid student ID'),
    body('email').optional().isEmail().normalizeEmail(),
    body('gpa').optional().isFloat({ min: 0, max: 4.0 }),
    body('status').optional().isIn(['Active','Inactive','Graduated','Suspended','Withdrawn','Deferred']),
    validate,
  ],
  list: [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(['Active','Inactive','Graduated','Suspended','Withdrawn','Deferred']),
    validate,
  ],
};

const authValidators = {
  login: [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required'),
    validate,
  ],
};

module.exports = { validate, studentValidators, authValidators };
