import fs from 'fs';
import path from 'path';
import express from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { connectDB } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { uploadsDir } from '../middleware/upload.js';
import { starterProducts } from '../seedData.js';

const router = express.Router();

async function ensureDBOr503(res) {
  try {
    await connectDB();
    return true;
  } catch (err) {
    res.status(503).json({
      error: `Ma’lumotlar bazasiga (MongoDB) ulanib bo‘lmadi: ${err.message}`,
    });
    return false;
  }
}

function validateObjectId(id, res) {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ error: 'Noto‘g‘ri mahsulot ID formati' });
    return false;
  }
  return true;
}

// GET /api/products?category=...&search=...&all=true
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;

    try {
      await connectDB();
    } catch {
      // Graceful fallback to starter catalog if DB is temporarily unreachable
      let fallback = starterProducts.map((item, idx) => ({
        ...item,
        _id: `starter-${idx + 1}`,
      }));

      if (category && category !== 'All') {
        fallback = fallback.filter((p) => p.category === category);
      }
      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        fallback = fallback.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.description || '').toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
        );
      }
      return res.json(fallback);
    }

    // Auto-seed if collection is empty
    const totalCount = await Product.countDocuments();
    if (totalCount === 0) {
      await Product.insertMany(starterProducts);
      console.log('[Auto-Seed] Boshlang‘ich 7 ta mahsulot avtomatik qo‘shildi.');
    }

    const filter = {};
    if (category && category !== 'All') {
      filter.category = category;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
    }

    const products = await Product.find(filter).sort({ featured: -1, createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  if (!(await ensureDBOr503(res))) return;
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Mahsulot topilmadi' });
    }
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products (Admin)
router.post('/', requireAdmin, async (req, res) => {
  if (!(await ensureDBOr503(res))) return;

  try {
    const {
      name,
      description,
      price,
      category,
      sizes,
      image,
      watermarkLabel,
      inStock,
      featured,
    } = req.body;

    if (!name || price === undefined || !category || !image) {
      return res.status(400).json({ error: 'Nomi, narxi, kategoriyasi va rasmi majburiy' });
    }

    const normalizedSizes = Array.isArray(sizes)
      ? sizes.map((s) => String(s).trim()).filter(Boolean)
      : String(sizes || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const defaultSizes =
      category === 'Poyabzal'
        ? ['40', '41', '42', '43', '44', '45']
        : category === 'Kepka & Shapka'
        ? ['Universal']
        : ['S', 'M', 'L', 'XL', 'XXL'];

    const product = await Product.create({
      name: name.trim(),
      description: (description || '').trim(),
      price: Number(price),
      category,
      sizes: normalizedSizes.length > 0 ? normalizedSizes : defaultSizes,
      image: image.trim(),
      watermarkLabel: (watermarkLabel || name.trim().split(' ')[0] || 'PROMEN').toUpperCase(),
      inStock: inStock !== undefined ? Boolean(inStock) : true,
      featured: Boolean(featured),
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/products/from-bot (Admin forward-to-create from Telegram)
router.post('/from-bot', requireAdmin, async (req, res) => {
  if (!(await ensureDBOr503(res))) return;

  try {
    const { name, description, price, category, imageUrl, sizes } = req.body;

    if (!name || !category || !imageUrl) {
      return res.status(400).json({ error: 'Nomi, kategoriyasi va rasm havolasi majburiy' });
    }

    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) {
      throw new Error('Telegram rasmini yuklab bo‘lmadi');
    }

    const buffer = Buffer.from(await imgRes.arrayBuffer());
    const ext = path.extname(new URL(imageUrl).pathname) || '.jpg';
    const filename = `tg-${Date.now()}${ext}`;
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);

    const defaultSizes =
      category === 'Poyabzal'
        ? ['40', '41', '42', '43', '44', '45']
        : category === 'Kepka & Shapka'
        ? ['Universal']
        : ['S', 'M', 'L', 'XL', 'XXL'];

    const product = await Product.create({
      name: name.trim(),
      description: (description || '').trim(),
      price: Number(price || 0),
      category,
      sizes: Array.isArray(sizes) && sizes.length > 0 ? sizes : defaultSizes,
      image: `/uploads/${filename}`,
      watermarkLabel: (name.trim().split(' ')[0] || 'PROMEN').toUpperCase(),
      inStock: true,
      featured: true,
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/products/:id (Admin)
router.put('/:id', requireAdmin, async (req, res) => {
  if (!(await ensureDBOr503(res))) return;
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const updates = { ...req.body };

    if (updates.sizes !== undefined) {
      updates.sizes = Array.isArray(updates.sizes)
        ? updates.sizes.map((s) => String(s).trim()).filter(Boolean)
        : String(updates.sizes || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    if (updates.price !== undefined) {
      updates.price = Number(updates.price);
    }

    const product = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return res.status(404).json({ error: 'Mahsulot topilmadi' });
    }

    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/products/:id (Toggle or set inStock)
router.patch('/:id', requireAdmin, async (req, res) => {
  if (!(await ensureDBOr503(res))) return;
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Mahsulot topilmadi' });
    }

    if (req.body && typeof req.body.inStock === 'boolean') {
      product.inStock = req.body.inStock;
    } else {
      product.inStock = !product.inStock;
    }

    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/products/:id/toggle (Admin)
router.patch('/:id/toggle', requireAdmin, async (req, res) => {
  if (!(await ensureDBOr503(res))) return;
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Mahsulot topilmadi' });
    }

    product.inStock = !product.inStock;
    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/products/:id (Admin)
router.delete('/:id', requireAdmin, async (req, res) => {
  if (!(await ensureDBOr503(res))) return;
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Mahsulot topilmadi' });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
