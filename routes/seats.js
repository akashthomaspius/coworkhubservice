const express = require('express');
const router = express.Router();
const { Seat, Client } = require('../models');
const { protect, atLeast, centerScope } = require('../middleware/auth');
const { Op } = require('sequelize');

router.use(protect, centerScope);

// GET /api/seats
router.get('/', async (req, res, next) => {
  try {
    const { center, floor, status } = req.query;
    let where = {};
    if (center) where.centerId = center;
    if (floor) where.floor = Number(floor);
    if (status) where.status = status;
    
    const seats = await Seat.findAll({
      where,
      include: [{ model: Client, as: 'client', attributes: ['id', 'name', 'email'] }],
      order: [['number', 'ASC']]
    });
    res.json({ success: true, data: seats });
  } catch (err) { next(err); }
});

// GET /api/seats/:id
router.get('/:id', async (req, res, next) => {
  try {
    const seat = await Seat.findByPk(req.params.id, {
      include: [{ model: Client, as: 'client', attributes: ['id', 'name', 'email'] }]
    });
    if (!seat) return res.status(404).json({ success: false, message: 'Seat not found' });
    res.json({ success: true, data: seat });
  } catch (err) { next(err); }
});

// POST /api/seats  (admin+)
router.post('/', atLeast('admin'), async (req, res, next) => {
  try {
    const seat = await Seat.create(req.body);
    res.status(201).json({ success: true, data: seat });
  } catch (err) { next(err); }
});

// PUT /api/seats/:id  (manager+)
router.put('/:id', atLeast('manager'), async (req, res, next) => {
  try {
    const seat = await Seat.findByPk(req.params.id);
    if (!seat) return res.status(404).json({ success: false, message: 'Seat not found' });
    await seat.update(req.body);
    res.json({ success: true, data: seat });
  } catch (err) { next(err); }
});

// PATCH /api/seats/:id/assign  (manager+)
router.patch('/:id/assign', atLeast('manager'), async (req, res, next) => {
  try {
    const { clientName, clientId } = req.body;
    const seat = await Seat.findByPk(req.params.id);
    if (!seat) return res.status(404).json({ success: false, message: 'Seat not found' });
    await seat.update({
      status: 'occupied',
      clientName,
      clientId: clientId || null
    });
    res.json({ success: true, data: seat });
  } catch (err) { next(err); }
});

// PATCH /api/seats/:id/release  (manager+)
router.patch('/:id/release', atLeast('manager'), async (req, res, next) => {
  try {
    const seat = await Seat.findByPk(req.params.id);
    if (!seat) return res.status(404).json({ success: false, message: 'Seat not found' });
    await seat.update({
      status: 'available',
      clientName: null,
      clientId: null
    });
    res.json({ success: true, data: seat });
  } catch (err) { next(err); }
});

// PATCH /api/seats/:id/ready  (manager+)
router.patch('/:id/ready', atLeast('manager'), async (req, res, next) => {
  try {
    const seat = await Seat.findByPk(req.params.id);
    if (!seat) return res.status(404).json({ success: false, message: 'Seat not found' });
    await seat.update({
      status: 'available',
      clientName: null,
      clientId: null
    });
    res.json({ success: true, data: seat });
  } catch (err) { next(err); }
});

// DELETE /api/seats/:id  (admin+)
router.delete('/:id', atLeast('admin'), async (req, res, next) => {
  try {
    await Seat.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Seat deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
