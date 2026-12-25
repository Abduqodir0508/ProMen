import crypto from 'crypto';

export function getAdminIds() {
  const raw = process.env.ADMIN_IDS || process.env.ADMIN_CHAT_ID || '';
  return raw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

export function verifyTelegramInitData(initData) {
  const botToken = process.env.BOT_TOKEN;
  if (!initData || !botToken) return null;

  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;

    params.delete('hash');
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');

    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(botToken)
      .digest();

    const expectedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    if (expectedHash !== hash) return null;

    const userRaw = params.get('user');
    const user = userRaw ? JSON.parse(userRaw) : null;
    if (!user?.id) return null;

    const adminIds = getAdminIds();
    if (!adminIds.includes(String(user.id))) return null;

    return { method: 'telegram', user };
  } catch {
    return null;
  }
}

export function requireAdmin(req, res, next) {
  // 1. Telegram WebApp initData verification
  const initData = req.headers['x-telegram-init-data'];
  if (initData) {
    const verified = verifyTelegramInitData(initData);
    if (verified) {
      req.adminAuth = verified;
      return next();
    }
  }

  // 2. Internal Bot-to-Server verification (uses BOT_TOKEN + ADMIN_IDS)
  const botTokenHeader = req.headers['x-bot-token'];
  const botAdminId = req.headers['x-bot-admin-id'];
  if (botTokenHeader && botAdminId && process.env.BOT_TOKEN) {
    if (
      botTokenHeader === process.env.BOT_TOKEN &&
      getAdminIds().includes(String(botAdminId))
    ) {
      req.adminAuth = { method: 'bot', adminId: String(botAdminId) };
      return next();
    }
  }

  // 3. Passcode fallback for browser /admin access
  const expected = process.env.ADMIN_PASSCODE || 'promen2026';
  const headerCode = req.headers['x-admin-passcode'];
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : '';
  const provided = headerCode || bearer;

  if (provided && provided === expected) {
    req.adminAuth = { method: 'passcode' };
    return next();
  }

  return res.status(401).json({ error: 'Ruxsat yo‘q (Admin autentifikatsiyasi talab qilinadi)' });
}
