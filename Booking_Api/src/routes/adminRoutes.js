const router = require('express').Router();
const c = require('../utils/asyncHandler');
const admin = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.use(requireAuth, requireAdmin);
router.get('/users', c(admin.listUsers));
router.patch('/users/:id/role', c(admin.updateUserRole));

module.exports = router;
