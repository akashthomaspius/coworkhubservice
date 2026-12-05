const express = require('express');
const router = express.Router();
const { Center } = require('../models');
const { protect, atLeast } = require('../middleware/auth');
const { Op } = require('sequelize');

router.use(protect);

// GET /api/centers
router.get('/', async (req, res, next) => {
  try {
    let where = {};
    if (req.user.role !== 'super_admin') {
      const centers = await req.user.getCenters();
      if (centers.length > 0) {
        where.id = { [Op.in]: centers.map(c => c.id) };
      }
    }
    const centersList = await Center.findAll({ where, order: [['name', 'ASC']] });
    res.json({ success: true, data: centersList });
  } catch (err) { next(err); }
});

// GET /api/centers/:id
router.get('/:id', async (req, res, next) => {
  try {
    const center = await Center.findByPk(req.params.id);
    if (!center) return res.status(404).json({ success: false, message: 'Center not found' });
    res.json({ success: true, data: center });
  } catch (err) { next(err); }
});

// POST /api/centers  (admin+)
router.post('/', atLeast('admin'), async (req, res, next) => {
  try {
    const center = await Center.create(req.body);
    res.status(201).json({ success: true, data: center });
  } catch (err) { next(err); }
});

// PUT /api/centers/:id  (admin+)
router.put('/:id', atLeast('admin'), async (req, res, next) => {
  try {
    const center = await Center.findByPk(req.params.id);
    if (!center) return res.status(404).json({ success: false, message: 'Center not found' });
    await center.update(req.body);
    res.json({ success: true, data: center });
  } catch (err) { next(err); }
});

// DELETE /api/centers/:id  (super_admin only)
router.delete('/:id', atLeast('super_admin'), async (req, res, next) => {
  try {
    await Center.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Center deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
