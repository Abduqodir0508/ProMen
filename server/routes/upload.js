import express from 'express';
import { upload } from '../middleware/upload.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// POST /api/upload (Admin)
router.post('/', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Rasm fayli yuborilmadi' });
  }

  const relativeUrl = `/uploads/${req.file.filename}`;
  res.status(201).json({
    url: relativeUrl,
    filename: req.file.filename,
  });
});

// POST /api/admin/verify
router.post('/verify', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

export default router;
