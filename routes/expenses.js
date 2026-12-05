const express = require('express');
const router = express.Router();
const { Expense, Center } = require('../models');
const { protect, atLeast, centerScope } = require('../middleware/auth');
const { Op, fn, col, sequelize } = require('sequelize');

router.use(protect, centerScope);

// GET /api/expenses
router.get('/', async (req, res, next) => {
  try {
    const { center, category, search, page = 1, limit = 50 } = req.query;
    let where = {};
    if (center) where.centerId = center;
    if (category) where.category = category;
    if (search) where.description = { [Op.iLike]: `%${search}%` };

    const { count, rows } = await Expense.findAndCountAll({
      where,
      include: [{ model: Center, as: 'center', attributes: ['id', 'name'] }],
      order: [['date', 'DESC']],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit)
    });

    // Summary by category
    const summary = await Expense.findAll({
      attributes: [
        'category',
        [fn('SUM', col('amount')), 'total'],
        [fn('COUNT', col('id')), 'count']
      ],
      where,
      group: ['category'],
      raw: true
    });

    res.json({ success: true, data: rows, total: count, summary });
  } catch (err) { next(err); }
});

// GET /api/expenses/:id
router.get('/:id', async (req, res, next) => {
  try {
    const expense = await Expense.findByPk(req.params.id, {
      include: [{ model: Center, as: 'center', attributes: ['id', 'name'] }]
    });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, data: expense });
  } catch (err) { next(err); }
});

// POST /api/expenses  (manager+)
router.post('/', atLeast('manager'), async (req, res, next) => {
  try {
    const expense = await Expense.create(req.body);
    res.status(201).json({ success: true, data: expense });
  } catch (err) { next(err); }
});

// PUT /api/expenses/:id  (manager+)
router.put('/:id', atLeast('manager'), async (req, res, next) => {
  try {
    const expense = await Expense.findByPk(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    await expense.update(req.body);
    res.json({ success: true, data: expense });
  } catch (err) { next(err); }
});

// DELETE /api/expenses/:id  (admin+)
router.delete('/:id', atLeast('admin'), async (req, res, next) => {
  try {
    await Expense.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
