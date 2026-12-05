const express = require('express');
const router = express.Router();
const { User, Center } = require('../models');
const {
  signAccessToken, signRefreshToken, verifyRefreshToken,
  hashToken, setRefreshCookie, clearRefreshCookie, expiresInMs
} = require('../utils/jwt');
const { protect, atLeast } = require('../middleware/auth');

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role, centers } = req.body;
    const userCount = await User.count();
    const assignedRole = userCount === 0 ? 'super_admin' : (role || 'staff');

    const user = await User.create({ name, email, password, role: assignedRole });
    if (centers && centers.length > 0) {
      await user.setCenters(centers);
    }

    const accessToken = signAccessToken(user.id);
    const refreshToken = signRefreshToken(user.id);

    const tokenList = user.getDataValue('refreshTokens') || [];
    tokenList.push({ token: hashToken(refreshToken), createdAt: new Date() });
    user.set('refreshTokens', tokenList);
    user.set('lastLogin', new Date());
    await user.save();

    setRefreshCookie(res, refreshToken);
    res.status(201).json({
      success: true,
      accessToken,
      expiresIn: expiresInMs(accessToken),
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) { next(err); }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user || !user.isActive || !(await user.correctPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const accessToken = signAccessToken(user.id);
    const refreshToken = signRefreshToken(user.id);

    const tokenList = user.getDataValue('refreshTokens') || [];
    tokenList.push({ token: hashToken(refreshToken), createdAt: new Date() });
    user.set('refreshTokens', tokenList);
    user.pruneRefreshTokens();
    user.set('lastLogin', new Date());
    await user.save();

    setRefreshCookie(res, refreshToken);
    res.json({
      success: true,
      accessToken,
      expiresIn: expiresInMs(accessToken),
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) { next(err); }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return res.status(401).json({ success: false, message: 'No refresh token' });

    const decoded = verifyRefreshToken(token);
    const hashed = hashToken(token);
    const user = await User.findOne({ where: { id: decoded.id } });

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    const tokenList = (user.getDataValue('refreshTokens') || []).filter(t => t.token !== hashed);
    const newRefreshToken = signRefreshToken(user.id);
    tokenList.push({ token: hashToken(newRefreshToken), createdAt: new Date() });
    user.set('refreshTokens', tokenList);
    user.pruneRefreshTokens();
    await user.save();

    const accessToken = signAccessToken(user.id);
    setRefreshCookie(res, newRefreshToken);
    res.json({
      success: true,
      accessToken,
      expiresIn: expiresInMs(accessToken)
    });
  } catch (err) { next(err); }
});

// POST /api/auth/logout
router.post('/logout', async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      const hashed = hashToken(token);
      const user = await User.findOne({ 
        where: { 
          refreshTokens: { [require('sequelize').Op.contains]: [{ token: hashed }] }
        }
      });
      if (user) {
        const tokenList = (user.getDataValue('refreshTokens') || []).filter(t => t.token !== hashed);
        user.set('refreshTokens', tokenList);
        await user.save();
      }
    }
    clearRefreshCookie(res);
    res.json({ success: true, message: 'Logged out' });
  } catch (err) { next(err); }
});

// POST /api/auth/logout-all
router.post('/logout-all', protect, async (req, res, next) => {
  try {
    req.user.set('refreshTokens', []);
    await req.user.save();
    clearRefreshCookie(res);
    res.json({ success: true, message: 'Logged out from all devices' });
  } catch (err) { next(err); }
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
  const { id, name, email, role, lastLogin } = req.user;
  res.json({ success: true, user: { id, name, email, role, lastLogin } });
});

// PATCH /api/auth/change-password
router.patch('/change-password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = req.user;
    if (!(await user.correctPassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }
    user.set('password', newPassword);
    user.set('refreshTokens', []);
    await user.save();
    clearRefreshCookie(res);
    res.json({ success: true, message: 'Password changed. Please log in again.' });
  } catch (err) { next(err); }
});

// GET /api/auth/users  (admin+)
router.get('/users', protect, atLeast('admin'), async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['refreshTokens'] },
      order: [['createdAt', 'DESC']]
    });
    res.json({ success: true, data: users });
  } catch (err) { next(err); }
});

// POST /api/auth/users  (admin+)
router.post('/users', protect, atLeast('admin'), async (req, res, next) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (err) { next(err); }
});

// PATCH /api/auth/users/:id  (admin+)
router.patch('/users/:id', protect, atLeast('admin'), async (req, res, next) => {
  try {
    const { password, ...fields } = req.body;
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await user.update(fields);
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

// DELETE /api/auth/users/:id  (super_admin only)
router.delete('/users/:id', protect, atLeast('super_admin'), async (req, res, next) => {
  try {
    await User.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'User deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
