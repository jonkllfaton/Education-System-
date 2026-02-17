const router = require('express').Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authValidators } = require('../validators');
const { body } = require('express-validator');
const { validate } = require('../validators');

router.post('/login', authValidators.login, authController.login);
router.get('/me', authenticate, authController.me);
router.put('/password', authenticate,
  [body('currentPassword').notEmpty(), body('newPassword').isLength({ min: 6 }), validate],
  authController.changePassword
);

module.exports = router;
