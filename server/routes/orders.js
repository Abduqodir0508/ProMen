import express from 'express';
import Order from '../models/Order.js';
import { requireAdmin } from '../middleware/auth.js';
import { sendOrderNotification } from '../services/telegramNotifier.js';

const router = express.Router();

function generateOrderNumber() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const ts = Date.now().toString().slice(-4);
  return `PM-${ts}${rand}`;
}

// POST /api/orders (Customer checkout)
router.post('/', async (req, res) => {
  try {
    const { customerName, phone, region, address, items, telegramUser } = req.body;

    if (!customerName || !phone || !region || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        error: 'Ism, telefon raqam, shahar/viloyat va kamida bitta mahsulot kiritilishi shart',
      });
    }

    const totalUZS = items.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
      0
    );

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      customerName: customerName.trim(),
      phone: phone.trim(),
      region: region.trim(),
      address: (address || '').trim(),
      telegramUser: telegramUser || {},
      items: items.map((item) => ({
        productId: item.productId || item._id,
        name: item.name,
        price: Number(item.price),
        size: String(item.size),
        quantity: Number(item.quantity || 1),
        image: item.image || '',
      })),
      totalUZS,
      status: 'New',
    });

    // Fire Telegram notification (non-blocking for response if Telegram is slow)
    const notifyResult = await sendOrderNotification(order);

    res.status(201).json({
      order,
      telegramNotified: notifyResult.sent,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/orders (Admin)
router.get('/', requireAdmin, async (_req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/orders/:id/status (Admin)
router.patch('/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['New', 'Confirmed', 'Shipped', 'Delivered'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Noto‘g‘ri buyurtma holati' });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({ error: 'Buyurtma topilmadi' });
    }

    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
