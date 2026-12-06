const router = require('express').Router();
const c = require('../utils/asyncHandler');
const theaters = require('../controllers/theaterController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.get('/', requireAuth, requireAdmin, c(theaters.listAll));
router.post('/', requireAuth, requireAdmin, c(theaters.create));
router.post('/:id/shows', requireAuth, requireAdmin, c(theaters.assignShow));
module.exports = router;
