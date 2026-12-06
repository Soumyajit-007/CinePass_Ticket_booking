const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Role = require('../models/Role');
const AppError = require('../utils/AppError');
const { createVerificationToken } = require('../utils/tokens');
const { sendMail } = require('../utils/mailer');
const { saveProfileImage, readProfileImage, deleteProfileImage } = require('../services/imageStorage');

const issueToken = (user) => jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

exports.signup = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw new AppError('name, email and password are required', 400);
  if (password.length < 8) throw new AppError('Password must be at least 8 characters', 400);
  const role = await Role.findOne({ name: 'user' });
  const { token, hash } = createVerificationToken();
  const user = await User.create({ name, email, password, role: role._id,
    emailVerificationTokenHash: hash, emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) });
  const link = `${process.env.CLIENT_URL}/verify-email?token=${token}&email=${encodeURIComponent(user.email)}`;
  await sendMail({ to: user.email, subject: 'Verify your CinePass email', text: `Verify your email: ${link}` });
  res.status(201).json({ success: true, message: 'Account created. Check your email to verify it.' });
};

exports.verifyEmail = async (req, res) => {
  const { token, email } = req.body;
  if (!token || !email) throw new AppError('token and email are required', 400);
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({ email: email.toLowerCase(), emailVerificationTokenHash: hash, emailVerificationExpiresAt: { $gt: new Date() } }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');
  if (!user) throw new AppError('Verification link is invalid or expired', 400);
  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();
  res.json({ success: true, message: 'Email verified. You can now log in.' });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+password').populate('role', 'name');
  if (!user || !(await user.checkPassword(password || ''))) throw new AppError('Invalid email or password', 401);
  if (!user.isEmailVerified) throw new AppError('Verify your email before logging in', 403);
  res.json({ success: true, token: issueToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role.name } });
};

exports.getProfile = async (req, res) => {
  const user = req.user.toObject();
  user.profilePicture = user.profilePicture ? '/api/auth/profile-picture' : null;
  res.json({ success: true, user });
};

exports.updateProfile = async (req, res) => {
  const allowed = ['name', 'phone'];
  for (const key of allowed) if (req.body[key] !== undefined) req.user[key] = req.body[key];
  let uploadedObject;
  const previousObject = req.user.profilePicture;
  if (req.file) {
    uploadedObject = await saveProfileImage(req.user.id, req.file);
    req.user.profilePicture = uploadedObject;
  }
  try {
    await req.user.save();
  } catch (error) {
    if (uploadedObject) await deleteProfileImage(uploadedObject, req.user.id).catch(() => {});
    throw error;
  }
  if (uploadedObject && previousObject) {
    await deleteProfileImage(previousObject, req.user.id).catch(error => console.error('Old profile image cleanup failed:', error.message));
  }
  const user = req.user.toObject();
  user.profilePicture = user.profilePicture ? '/api/auth/profile-picture' : null;
  res.json({ success: true, user });
};

exports.getProfilePicture = async (req, res) => {
  if (!req.user.profilePicture) throw new AppError('No profile picture has been uploaded', 404);
  try {
    const { buffer, contentType } = await readProfileImage(req.user.profilePicture, req.user.id);
    res.set({ 'Content-Type': contentType, 'Content-Length': buffer.length, 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff' });
    res.send(buffer);
  } catch (error) {
    if (error.code === 404) throw new AppError('Profile picture not found', 404);
    throw error;
  }
};
