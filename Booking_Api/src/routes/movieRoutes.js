const router = require('express').Router();
const c = require('../utils/asyncHandler');
const movies = require('../controllers/movieController');
const theaters = require('../controllers/theaterController');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', c(movies.list));
router.get('/:id/theaters', c(theaters.listForMovie));
router.get('/:id/poster', c(movies.getPoster));
router.post('/', requireAuth, requireAdmin, c(movies.create));
router.post('/:id/poster', requireAuth, requireAdmin, upload.single('poster'), c(movies.uploadPoster));
router.patch('/:id', requireAuth, requireAdmin, c(movies.update));
router.delete('/:id', requireAuth, requireAdmin, c(movies.remove));
module.exports = router;
