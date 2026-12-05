const express = require('express');
const router = express.Router();
const { Notification } = require('../models');
const { protect, centerScope } = require('../middleware/auth');
const { Op } = require('sequelize');

router.use(protect, centerScope);

// GET /api/notifications
router.get('/', async (req, res, next) => {
  try {
    const { center, read } = req.query;
    let where = {};
    if (center) where.centerId = center;
    if (read !== undefined) where.read = read === 'true';

    const notifications = await Notification.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: 50
    });
    
    const unreadCount = await Notification.count({
      where: { ...where, read: false }
    });
    
    res.json({ success: true, data: notifications, unreadCount });
  } catch (err) { next(err); }
});

// POST /api/notifications
router.post('/', async (req, res, next) => {
  try {
    const notification = await Notification.create(req.body);
    res.status(201).json({ success: true, data: notification });
  } catch (err) { next(err); }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findByPk(req.params.id);
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
    await notification.update({ read: true });
    res.json({ success: true, data: notification });
  } catch (err) { next(err); }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', async (req, res, next) => {
  try {
    const { center } = req.body;
    let where = { read: false };
    if (center) where.centerId = center;
    await Notification.update({ read: true }, { where });
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) { next(err); }
});

module.exports = router;
