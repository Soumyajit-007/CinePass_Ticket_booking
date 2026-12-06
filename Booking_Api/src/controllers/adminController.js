const mongoose = require('mongoose');
const User = require('../models/User');
const Role = require('../models/Role');
const AppError = require('../utils/AppError');

exports.listUsers = async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
  const filter = {};

  if (req.query.role) {
    if (!['user', 'admin'].includes(req.query.role)) throw new AppError('role must be user or admin', 400);
    const role = await Role.findOne({ name: req.query.role });
    filter.role = role?._id;
  }
  if (req.query.verified !== undefined) {
    if (!['true', 'false'].includes(req.query.verified)) throw new AppError('verified must be true or false', 400);
    filter.isEmailVerified = req.query.verified === 'true';
  }
  if (req.query.search) {
    const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ name: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).select('name email role isEmailVerified phone createdAt updatedAt')
      .populate('role', 'name').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter)
  ]);
  res.json({ success: true, users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
};

exports.updateUserRole = async (req, res) => {
  const { id } = req.params;
  const { role: roleName } = req.body;
  if (!mongoose.isValidObjectId(id)) throw new AppError('Invalid user ID', 400);
  if (!['user', 'admin'].includes(roleName)) throw new AppError('role must be user or admin', 400);
  if (id === String(req.user._id)) throw new AppError('You cannot change your own role', 400);

  const [target, newRole] = await Promise.all([
    User.findById(id).populate('role', 'name'),
    Role.findOne({ name: roleName })
  ]);
  if (!target) throw new AppError('User not found', 404);
  if (!newRole) throw new AppError('Role configuration is missing; restart the API to seed roles', 500);
  if (roleName === 'admin' && !target.isEmailVerified) throw new AppError('Verify the user email before granting admin access', 409);

  if (target.role.name === 'admin' && roleName === 'user') {
    const adminRole = target.role._id;
    const adminCount = await User.countDocuments({ role: adminRole });
    if (adminCount <= 1) throw new AppError('The last admin account cannot be demoted', 409);
  }
  if (target.role.name === roleName) return res.json({ success: true, user: target, message: 'User already has that role' });

  target.role = newRole._id;
  await target.save();
  await target.populate('role', 'name');
  res.json({ success: true, user: target, message: `User role updated to ${roleName}` });
};
