import express from 'express';

const router = express.Router();

// GET /api/media/tg/:fileId — Streams Telegram file_id without storing binaries in MongoDB
router.get('/tg/:fileId', async (req, res) => {
  const token = process.env.BOT_TOKEN;
  const { fileId } = req.params;

  if (!token || !fileId) {
    return res.status(400).json({ error: 'BOT_TOKEN yoki fileId yetishmayapti' });
  }

  try {
    const metaRes = await fetch(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`
    );
    const meta = await metaRes.json();
    if (!meta.ok || !meta.result?.file_path) {
      return res.status(404).json({ error: 'Telegram fayli topilmadi' });
    }

    const fileUrl = `https://api.telegram.org/file/bot${token}/${meta.result.file_path}`;
    const imgRes = await fetch(fileUrl);
    if (!imgRes.ok) {
      return res.status(502).json({ error: 'Telegram faylini yuklab bo‘lmadi' });
    }

    const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');

    const buffer = Buffer.from(await imgRes.arrayBuffer());
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
