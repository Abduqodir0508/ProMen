import express from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { connectDB } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { starterProducts } from '../seedData.js';
import { storageLimits, isForbiddenBinaryRef } from '../config/storageLimits.js';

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

function sanitizeVariants(variants = []) {
  if (!Array.isArray(variants)) return [];
  return variants
    .map((v) => {
      const name = String(v?.name || '').trim().slice(0, 30);
      const hex = String(v?.hex || '#111827').trim().slice(0, 9) || '#111827';
      const refs = Array.isArray(v?.refs)
        ? v.refs
            .map((r) => String(r || '').trim())
            .filter((r) => r && !isForbiddenBinaryRef(r))
            .slice(0, storageLimits.maxImagesPerVariant)
        : [];
      return { name, hex, refs };
    })
    .filter((v) => v.name);
}

function hasForbiddenBinary(body) {
  if (body.coverRef && isForbiddenBinaryRef(body.coverRef)) return true;
  if (Array.isArray(body.variants)) {
    for (const v of body.variants) {
      if (Array.isArray(v?.refs) && v.refs.some(isForbiddenBinaryRef)) {
        return true;
      }
    }
  }
  return false;
}

// GET /api/products
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;

    try {
      await connectDB();
    } catch {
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
            p.title.toLowerCase().includes(q) ||
            (p.description || '').toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
        );
      }
      return res.json(fallback);
    }

    const totalCount = await Product.countDocuments();
    if (totalCount === 0) {
      await Product.insertMany(starterProducts);
      console.log('[Auto-Seed] Boshlang‘ich mahsulotlar avtomatik qo‘shildi.');
    }

    const filter = {};
    if (category && category !== 'All') {
      filter.category = category;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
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
    if (hasForbiddenBinary(req.body)) {
      return res.status(400).json({
        error: 'Base64 yoki data:image formati taqiqlangan. Faqat qisqa URL yoki file_id kiriting.',
      });
    }

    const {
      title,
      name,
      description,
      price,
      category,
      sizes,
      coverRef,
      image,
      sourceRef,
      variants,
      watermarkLabel,
      inStock,
      featured,
    } = req.body;

    const finalTitle = String(title || name || '').trim();
    const cleanVariants = sanitizeVariants(variants);
    const finalCover = String(
      coverRef || image || cleanVariants[0]?.refs?.[0] || ''
    ).trim();

    if (!finalTitle || price === undefined || !finalCover) {
      return res.status(400).json({ error: 'Nomi, narxi va asosiy rasm havolasi majburiy' });
    }

    const normalizedSizes = Array.isArray(sizes)
      ? sizes.map((s) => String(s).trim()).filter(Boolean)
      : String(sizes || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const product = await Product.create({
      title: finalTitle.slice(0, 120),
      description: String(description || '').trim().slice(0, 300),
      price: Number(price),
      category: category || 'Sportivkalar',
      sizes: normalizedSizes.length > 0 ? normalizedSizes : [...storageLimits.defaultSizes],
      coverRef: finalCover.slice(0, storageLimits.maxRefLength),
      sourceRef: String(sourceRef || '').trim().slice(0, 64),
      variants: cleanVariants,
      watermarkLabel: (watermarkLabel || finalTitle.split(' ')[0] || 'PROMEN')
        .toUpperCase()
        .slice(0, 20),
      inStock: inStock !== undefined ? Boolean(inStock) : true,
      featured: Boolean(featured),
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/products/from-bot (Compact forward-to-create with file_ids, zero binary in DB)
router.post('/from-bot', requireAdmin, async (req, res) => {
  if (!(await ensureDBOr503(res))) return;

  try {
    if (hasForbiddenBinary(req.body)) {
      return res.status(400).json({ error: 'Base64/binary ma’lumot taqiqlangan' });
    }

    const {
      title,
      description,
      price,
      category,
      sizes,
      coverRef,
      sourceRef,
      variants,
    } = req.body;

    if (!title || !coverRef) {
      return res.status(400).json({ error: 'Nomi va coverRef majburiy' });
    }

    const cleanVariants = sanitizeVariants(variants);
    const normalizedSizes =
      Array.isArray(sizes) && sizes.length > 0
        ? sizes.map((s) => String(s).trim()).filter(Boolean)
        : [...storageLimits.defaultSizes];

    const product = await Product.create({
      title: String(title).trim().slice(0, 120),
      description: String(description || '').trim().slice(0, 300),
      price: Number(price || 0),
      category: category || 'Sportivkalar',
      sizes: normalizedSizes,
      coverRef: String(coverRef).trim().slice(0, storageLimits.maxRefLength),
      sourceRef: String(sourceRef || '').trim().slice(0, 64),
      variants: cleanVariants,
      watermarkLabel: (String(title).trim().split(' ')[0] || 'PROMEN')
        .toUpperCase()
        .slice(0, 20),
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
    if (hasForbiddenBinary(req.body)) {
      return res.status(400).json({ error: 'Base64 yoki data:image formati taqiqlangan' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Mahsulot topilmadi' });
    }

    const {
      title,
      name,
      description,
      price,
      category,
      sizes,
      coverRef,
      image,
      sourceRef,
      variants,
      watermarkLabel,
      inStock,
      featured,
    } = req.body;

    if (title !== undefined || name !== undefined) {
      product.title = String(title || name).trim().slice(0, 120);
    }
    if (description !== undefined) {
      product.description = String(description).trim().slice(0, 300);
    }
    if (price !== undefined) {
      product.price = Number(price);
    }
    if (category !== undefined) {
      product.category = category;
    }
    if (sizes !== undefined) {
      const normalized = Array.isArray(sizes)
        ? sizes.map((s) => String(s).trim()).filter(Boolean)
        : String(sizes || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
      product.sizes = normalized.length > 0 ? normalized : [...storageLimits.defaultSizes];
    }
    if (variants !== undefined) {
      product.variants = sanitizeVariants(variants);
    }
    if (coverRef !== undefined || image !== undefined) {
      product.coverRef = String(coverRef || image).trim().slice(0, storageLimits.maxRefLength);
    }
    if (sourceRef !== undefined) {
      product.sourceRef = String(sourceRef).trim().slice(0, 64);
    }
    if (watermarkLabel !== undefined) {
      product.watermarkLabel = String(watermarkLabel).trim().toUpperCase().slice(0, 20);
    }
    if (inStock !== undefined) {
      product.inStock = Boolean(inStock);
    }
    if (featured !== undefined) {
      product.featured = Boolean(featured);
    }

    await product.save();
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
