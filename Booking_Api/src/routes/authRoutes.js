const router = require('express').Router();
const c = require('../utils/asyncHandler');
const auth = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/signup', c(auth.signup));
router.post('/verify-email', c(auth.verifyEmail));
router.post('/login', c(auth.login));
router.get('/profile', requireAuth, c(auth.getProfile));
router.get('/profile-picture', requireAuth, c(auth.getProfilePicture));
router.patch('/profile', requireAuth, upload.single('profilePicture'), c(auth.updateProfile));
module.exports = router;
