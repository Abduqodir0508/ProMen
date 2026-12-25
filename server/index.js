import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';

import { connectDB, getDBStatus } from './db.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import uploadRoutes from './routes/upload.js';
import analyticsRoutes from './routes/analytics.js';
import mediaRoutes from './routes/media.js';
import Product from './models/Product.js';
import { starterProducts } from './seedData.js';
import { uploadsDir } from './middleware/upload.js';
import { requireAdmin } from './middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '..', '.env'), override: true });
dotenv.config({ path: path.resolve(__dirname, '.env'), override: true });

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded product images
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/api/health', async (_req, res) => {
  const status = getDBStatus();
  if (!status.connected) {
    try {
      await connectDB();
    } catch {
      // status will reflect failure
    }
  }
  const latest = getDBStatus();
  res.status(latest.connected ? 200 : 503).json({
    ok: latest.connected,
    service: 'ProMen (@promen_uz) API',
    dbState: latest.readyState,
    dbConnected: latest.connected,
    dbError: latest.lastError || null,
  });
});

// Admin verification
app.post('/api/admin/verify', requireAdmin, (req, res) => {
  res.json({ ok: true, auth: req.adminAuth });
});

// API Routes
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/media', mediaRoutes);

// Global error handler (including Multer errors)
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err.message);
  res.status(err.status || 400).json({ error: err.message || 'Server xatosi' });
});

// Serve built React client in production if dist exists
const clientDist = path.resolve(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) {
      res.status(200).send('ProMen API ishlamoqda. Frontend uchun /client ni ishga tushiring.');
    }
  });
});

async function autoSeedIfEmpty() {
  try {
    const count = await Product.countDocuments();
    if (count === 0) {
      await Product.insertMany(starterProducts);
      console.log('[Auto-Seed] MongoDB bo‘sh edi, 7 ta boshlang‘ich mahsulot qo‘shildi.');
    }
  } catch (err) {
    console.warn('[Auto-Seed] Xatolik:', err.message);
  }
}

async function startServer() {
  try {
    await connectDB();
    await autoSeedIfEmpty();
  } catch (err) {
    console.warn('[Server] MongoDB ulanmasdan ishga tushdi:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`[Server] http://localhost:${PORT} da ishga tushdi`);
  });
}

startServer();
