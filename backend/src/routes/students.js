const router = require('express').Router();
const studentController = require('../controllers/studentController');
const { authenticate, authorize } = require('../middleware/auth');
const { studentValidators } = require('../validators');

router.use(authenticate);

router.get('/stats', studentController.stats);
router.get('/', studentValidators.list, studentController.list);
router.get('/:id', studentController.getById);
router.post('/', authorize('admin','staff'), studentValidators.create, studentController.create);
router.put('/:id', authorize('admin','staff'), studentValidators.update, studentController.update);
router.delete('/:id', authorize('admin'), studentController.delete);
router.post('/bulk-import', authorize('admin','staff'), studentController.bulkImport);

module.exports = router;
