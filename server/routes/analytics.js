import express from 'express';
import mongoose from 'mongoose';
import BotUser from '../models/BotUser.js';
import SiteStat from '../models/SiteStat.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// POST /api/analytics/bot-user (Called by Telegram bot on /start)
router.post('/bot-user', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ ok: true, skipped: 'db_disconnected' });
    }

    const { telegramId, username, firstName, lastName } = req.body;
    if (!telegramId) {
      return res.status(400).json({ error: 'telegramId majburiy' });
    }

    const now = new Date();
    const user = await BotUser.findOneAndUpdate(
      { telegramId: String(telegramId) },
      {
        $set: {
          username: username || '',
          firstName: firstName || '',
          lastName: lastName || '',
          lastSeenAt: now,
        },
        $setOnInsert: {
          firstSeenAt: now,
        },
      },
      { upsert: true, new: true }
    );

    res.json({ ok: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/analytics/visit (Called when Mini App opens)
router.post('/visit', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ ok: true, skipped: 'db_disconnected' });
    }

    await SiteStat.findOneAndUpdate(
      { key: 'mini_app_visits' },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );

    const { telegramId, username, firstName, lastName } = req.body || {};
    if (telegramId) {
      const now = new Date();
      await BotUser.findOneAndUpdate(
        { telegramId: String(telegramId) },
        {
          $inc: { miniAppOpenedCount: 1 },
          $set: {
            username: username || '',
            firstName: firstName || '',
            lastName: lastName || '',
            lastMiniAppOpenAt: now,
            lastSeenAt: now,
          },
          $setOnInsert: {
            firstSeenAt: now,
          },
        },
        { upsert: true }
      );
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/stats (Admin dashboard stats)
router.get('/stats', requireAdmin, async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        totalBotUsers: 0,
        miniAppVisits: 0,
        totalOrders: 0,
        totalProducts: 7,
        totalRevenueUZS: 0,
        confirmedRevenueUZS: 0,
        dbConnected: false,
      });
    }

    const [
      totalBotUsers,
      visitStat,
      totalOrders,
      totalProducts,
      revenueAgg,
      confirmedAgg,
    ] = await Promise.all([
      BotUser.countDocuments(),
      SiteStat.findOne({ key: 'mini_app_visits' }),
      Order.countDocuments(),
      Product.countDocuments(),
      Order.aggregate([
        { $group: { _id: null, total: { $sum: '$totalUZS' } } },
      ]),
      Order.aggregate([
        { $match: { status: { $in: ['Confirmed', 'Shipped', 'Delivered'] } } },
        { $group: { _id: null, total: { $sum: '$totalUZS' } } },
      ]),
    ]);

    res.json({
      totalBotUsers,
      miniAppVisits: visitStat?.count || 0,
      totalOrders,
      totalProducts,
      totalRevenueUZS: revenueAgg[0]?.total || 0,
      confirmedRevenueUZS: confirmedAgg[0]?.total || 0,
      dbConnected: true,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
