const express = require('express');
const router = express.Router();
const { Client, Center } = require('../models');
const { protect, atLeast, centerScope } = require('../middleware/auth');
const { Op } = require('sequelize');

router.use(protect, centerScope);

// GET /api/clients
router.get('/', async (req, res, next) => {
  try {
    const { center, search, status, sortBy = 'name', page = 1, limit = 50 } = req.query;
    let where = {};

    if (center) where.centerId = center;

    if (status) where.status = status;
    
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const sortMap = {
      name: ['name', 'ASC'],
      amount: ['amount', 'DESC'],
      date: ['joinDate', 'DESC']
    };
    const sort = sortMap[sortBy] || ['name', 'ASC'];

    const { count, rows } = await Client.findAndCountAll({
      where,
      include: [{ model: Center, as: 'center', attributes: ['id', 'name'] }],
      order: [sort],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit)
    });

    res.json({ success: true, data: rows, total: count, page: Number(page), pages: Math.ceil(count / limit) });
  } catch (err) { next(err); }
});

// GET /api/clients/:id
router.get('/:id', async (req, res, next) => {
  try {
    const client = await Client.findByPk(req.params.id, {
      include: [{ model: Center, as: 'center', attributes: ['id', 'name'] }]
    });
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });
    res.json({ success: true, data: client });
  } catch (err) { next(err); }
});

// POST /api/clients  (manager+)
router.post('/', atLeast('manager'), async (req, res, next) => {
  try {
    const client = await Client.create(req.body);
    res.status(201).json({ success: true, data: client });
  } catch (err) { next(err); }
});

// PUT /api/clients/:id  (manager+)
router.put('/:id', atLeast('manager'), async (req, res, next) => {
  try {
    const client = await Client.findByPk(req.params.id);
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });
    await client.update(req.body);
    res.json({ success: true, data: client });
  } catch (err) { next(err); }
});

// DELETE /api/clients/:id  (admin+)
router.delete('/:id', atLeast('admin'), async (req, res, next) => {
  try {
    await Client.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Client deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
