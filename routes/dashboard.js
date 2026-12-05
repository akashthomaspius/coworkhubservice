const express = require('express');
const router = express.Router();
const { Client, Seat, Booking, Expense } = require('../models');
const { protect, centerScope } = require('../middleware/auth');
const { sequelize } = require('../config/db');
const { fn, col, Op } = require('sequelize');

router.use(protect, centerScope);

// GET /api/dashboard/stats
router.get('/stats', async (req, res, next) => {
  try {
    const { center } = req.query;
    let where = center ? { centerId: center } : {};

    const [clientStats, seatStats, bookingStats, expenseStats] = await Promise.all([
      Client.findAll({
        attributes: [
          'status',
          [fn('COUNT', col('id')), 'count'],
          [fn('SUM', col('amount')), 'revenue']
        ],
        where,
        group: ['status'],
        raw: true
      }),
      Seat.findAll({
        attributes: [
          'status',
          [fn('COUNT', col('id')), 'count']
        ],
        where,
        group: ['status'],
        raw: true
      }),
      Booking.findAll({
        attributes: [
          'status',
          [fn('COUNT', col('id')), 'count']
        ],
        where,
        group: ['status'],
        raw: true
      }),
      Expense.findAll({
        attributes: [
          [fn('SUM', col('amount')), 'total']
        ],
        where,
        raw: true
      })
    ]);

    const activeClients = clientStats.find(c => c.status === 'active') || { count: 0, revenue: 0 };
    const totalRevenue = clientStats.reduce((s, c) => s + (Number(c.revenue) || 0), 0);
    const totalExpenses = Number(expenseStats[0]?.total || 0);

    const seatMap = Object.fromEntries(seatStats.map(s => [s.status, Number(s.count)]));
    const totalSeats = Object.values(seatMap).reduce((a, b) => a + b, 0);
    const occupiedSeats = seatMap['occupied'] || 0;

    const bookingMap = Object.fromEntries(bookingStats.map(b => [b.status, Number(b.count)]));

    res.json({
      success: true,
      data: {
        revenue: totalRevenue,
        expenses: totalExpenses,
        profit: totalRevenue - totalExpenses,
        occupancy: totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0,
        activeClients: Number(activeClients.count),
        totalClients: clientStats.reduce((s, c) => s + Number(c.count), 0),
        seats: { total: totalSeats, occupied: occupiedSeats, available: seatMap['available'] || 0 },
        bookings: bookingMap
      }
    });
  } catch (err) { next(err); }
});

// GET /api/dashboard/revenue-trend
router.get('/revenue-trend', async (req, res, next) => {
  try {
    const { center } = req.query;
    let where = center ? { centerId: center } : {};

    const trend = await Client.findAll({
      attributes: [
        [sequelize.fn('TO_CHAR', sequelize.col('joinDate'), 'YYYY-MM'), 'month'],
        [fn('SUM', col('amount')), 'revenue'],
        [fn('COUNT', col('id')), 'clients']
      ],
      where,
      group: [sequelize.fn('TO_CHAR', sequelize.col('joinDate'), 'YYYY-MM')],
      order: [[sequelize.fn('TO_CHAR', sequelize.col('joinDate'), 'YYYY-MM'), 'ASC']],
      limit: 12,
      raw: true,
      subQuery: false
    });

    res.json({ success: true, data: trend });
  } catch (err) { next(err); }
});

// GET /api/dashboard/expense-breakdown
router.get('/expense-breakdown', async (req, res, next) => {
  try {
    const { center } = req.query;
    let where = center ? { centerId: center } : {};

    const breakdown = await Expense.findAll({
      attributes: [
        'category',
        [fn('SUM', col('amount')), 'total'],
        [fn('COUNT', col('id')), 'count']
      ],
      where,
      group: ['category'],
      order: [[sequelize.literal('total'), 'DESC']],
      raw: true,
      subQuery: false
    });

    res.json({ success: true, data: breakdown });
  } catch (err) { next(err); }
});

module.exports = router;
