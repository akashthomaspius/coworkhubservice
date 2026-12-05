const express = require('express');
const router = express.Router();
const { Booking, Center } = require('../models');
const { protect, atLeast, centerScope } = require('../middleware/auth');

router.use(protect, centerScope);

// GET /api/bookings
router.get('/', async (req, res, next) => {
  try {
    const { center, status, page = 1, limit = 50 } = req.query;
    let where = {};
    if (center) where.centerId = center;
    if (status) where.status = status;

    const { count, rows } = await Booking.findAndCountAll({
      where,
      include: [{ model: Center, as: 'center', attributes: ['id', 'name'] }],
      order: [['date', 'DESC']],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit)
    });

    res.json({ success: true, data: rows, total: count });
  } catch (err) { next(err); }
});

// GET /api/bookings/:id
router.get('/:id', async (req, res, next) => {
  try {
    const booking = await Booking.findByPk(req.params.id, {
      include: [{ model: Center, as: 'center', attributes: ['id', 'name'] }]
    });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    res.json({ success: true, data: booking });
  } catch (err) { next(err); }
});

// POST /api/bookings  (manager+)
router.post('/', atLeast('manager'), async (req, res, next) => {
  try {
    const booking = await Booking.create(req.body);
    res.status(201).json({ success: true, data: booking });
  } catch (err) { next(err); }
});

// PUT /api/bookings/:id  (manager+)
router.put('/:id', atLeast('manager'), async (req, res, next) => {
  try {
    const booking = await Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    await booking.update(req.body);
    res.json({ success: true, data: booking });
  } catch (err) { next(err); }
});

// PATCH /api/bookings/:id/confirm  (staff+)
router.patch('/:id/confirm', async (req, res, next) => {
  try {
    const booking = await Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    await booking.update({ status: 'confirmed' });
    res.json({ success: true, data: booking });
  } catch (err) { next(err); }
});

// PATCH /api/bookings/:id/reject  (staff+)
router.patch('/:id/reject', async (req, res, next) => {
  try {
    const booking = await Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    await booking.update({ status: 'rejected' });
    res.json({ success: true, data: booking });
  } catch (err) { next(err); }
});

// PATCH /api/bookings/:id/cancel
router.patch('/:id/cancel', async (req, res, next) => {
  try {
    const booking = await Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    await booking.update({ status: 'cancelled' });
    res.json({ success: true, data: booking });
  } catch (err) { next(err); }
});

// DELETE /api/bookings/:id  (admin+)
router.delete('/:id', atLeast('admin'), async (req, res, next) => {
  try {
    await Booking.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Booking deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
