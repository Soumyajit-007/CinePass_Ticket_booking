const router = require('express').Router();
const c = require('../utils/asyncHandler');
const bookings = require('../controllers/bookingController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.post('/', requireAuth, c(bookings.create));
router.get('/history', requireAuth, c(bookings.history));
router.get('/:id/ticket.pdf', requireAuth, c(bookings.downloadTicket));
router.post('/:id/email-ticket', requireAuth, c(bookings.emailTicket));
router.post('/:id/cancel', requireAuth, c(bookings.cancel));
router.post('/email-summary', requireAuth, c(bookings.emailSummary));
router.get('/reports/movies', requireAuth, requireAdmin, c(bookings.movieReport));
router.get('/reports/theaters', requireAuth, requireAdmin, c(bookings.theaterReport));
module.exports = router;
