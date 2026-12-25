import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { Telegraf, Markup } from 'telegraf';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '..', '.env'), override: true });
dotenv.config({ path: path.resolve(__dirname, '.env'), override: true });

const BOT_TOKEN = process.env.BOT_TOKEN;
const MINI_APP_URL = (process.env.MINI_APP_URL || '').replace(/\/$/, '');
const SERVER_URL = (process.env.SERVER_URL || 'http://localhost:5000').replace(/\/$/, '');

const ADMIN_IDS = (process.env.ADMIN_IDS || process.env.ADMIN_CHAT_ID || '')
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);

if (!BOT_TOKEN || BOT_TOKEN === 'your_telegram_bot_token_here') {
  console.error('[Bot] BOT_TOKEN .env faylida sozlanmagan!');
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);
const pendingDrafts = new Map();

const isHttpsMiniApp =
  MINI_APP_URL.startsWith('https://') && !MINI_APP_URL.includes('your-mini-app-domain');

function isAdmin(userId) {
  return ADMIN_IDS.includes(String(userId));
}

async function trackBotUser(from) {
  if (!from?.id) return;
  try {
    await fetch(`${SERVER_URL}/api/analytics/bot-user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegramId: String(from.id),
        username: from.username || '',
        firstName: from.first_name || '',
        lastName: from.last_name || '',
      }),
    });
  } catch (err) {
    console.warn('[Bot] BotUser saqlashda xato:', err.message);
  }
}

function parseForwardedCaption(caption = '') {
  const lines = caption
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // Extract price in UZS
  let price = 0;
  const mingMatch = caption.match(/(\d+(?:[.,]\d+)?)\s*ming/i);
  const fullPriceMatch = caption.match(/(\d{1,3}(?:[\s.,]\d{3})+|\d{5,8})\s*(?:so['’‘`]?m|sum|uzs)?/i);

  if (mingMatch) {
    price = Math.round(parseFloat(mingMatch[1].replace(',', '.')) * 1000);
  } else if (fullPriceMatch) {
    price = Number(fullPriceMatch[1].replace(/[\s.,]/g, ''));
  }

  // Guess category from keywords
  const lower = caption.toLowerCase();
  let category = 'Poyabzal';
  if (/sportivka|kostyum|shim|triko|tracksuit/.test(lower)) {
    category = 'Sportivkalar';
  } else if (/kepka|shapka|beysbolka|shlyapa|cap/.test(lower)) {
    category = 'Kepka & Shapka';
  } else if (/sviter|kofta|futbolka|jemper|sweater|hoodie|xudi/.test(lower)) {
    category = 'Sviter';
  }

  // Suggested title: first line without price/hashtags
  let name = lines.find((l) => !l.startsWith('#') && l.length > 2) || 'Yangi mahsulot';
  name = name.replace(/^[^a-zA-Z0-9А-Яа-яЎўҚқҒғҲҳ]+/, '').slice(0, 60).trim() || 'Yangi mahsulot';

  return {
    name,
    price,
    category,
    description: caption.trim(),
  };
}

function formatDraftPreview(draft) {
  const priceText = draft.price > 0 ? `${draft.price.toLocaleString('ru-RU')} UZS` : 'Kiritilmagan (0 UZS)';
  return [
    `📦 <b>Yangi mahsulot loyihasi</b>`,
    ``,
    `🏷 <b>Nomi:</b> ${draft.name}`,
    `💰 <b>Narxi:</b> ${priceText}`,
    `📂 <b>Kategoriya:</b> ${draft.category}`,
    draft.description ? `\n📝 <i>${draft.description.slice(0, 180)}</i>` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function draftKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback('✅ Ha, tovarga qo‘shish', 'confirm_product')],
    [
      Markup.button.callback('✏️ Narx/nomini tahrirlash', 'edit_product'),
      Markup.button.callback('❌ Bekor qilish', 'cancel_product'),
    ],
  ]);
}

bot.start(async (ctx) => {
  await trackBotUser(ctx.from);
  const admin = isAdmin(ctx.from?.id);
  const name = ctx.from?.first_name ? `, ${ctx.from.first_name}` : '';

  if (admin) {
    const text = [
      `Assalomu alaykum${name}! 👋`,
      ``,
      `Siz <b>ProMen</b> do‘koni adminisiz.`,
      `Quyidagidan kerakli bo‘limni tanlang yoki kanal/guruhdan rasm forward qilib tez tovar qo‘shing:`,
    ].join('\n');

    if (isHttpsMiniApp) {
      await ctx.replyWithHTML(
        text,
        Markup.inlineKeyboard([
          [Markup.button.webApp('🛠 Admin panelni ochish', `${MINI_APP_URL}/admin`)],
          [Markup.button.webApp('🛍 Do‘konni ko‘rish (oddiy foydalanuvchi)', MINI_APP_URL)],
        ])
      );
    } else {
      await ctx.replyWithHTML(
        `${text}\n\n⚠️ <i>MINI_APP_URL .env da HTTPS qilib sozlangach, WebApp tugmalari chiqadi.</i>`
      );
    }
    return;
  }

  // Regular user flow
  const userText = [
    `Assalomu alaykum${name}! 👋`,
    ``,
    `<b>ProMen</b> — zamonaviy erkaklar kiyim-kechak va poyabzallari do‘koniga xush kelibsiz.`,
    ``,
    `🚚 <b>Yetkazib berish:</b> O‘zbekiston bo‘ylab tez va ishonchli yetkazib berish.`,
    `📞 <b>Aloqa:</b> +998 93 160 40 00`,
    ``,
    isHttpsMiniApp
      ? `Katalogni ko‘rish va buyurtma berish uchun quyidagi <b>“Do‘konni ochish”</b> tugmasini bosing.`
      : `⚠️ <i>Do‘kon havolasi tez orada ulanadi.</i>`,
  ].join('\n');

  if (isHttpsMiniApp) {
    await ctx.replyWithHTML(
      userText,
      Markup.inlineKeyboard([[Markup.button.webApp('🛍 Do‘konni ochish', MINI_APP_URL)]])
    );
  } else {
    await ctx.replyWithHTML(userText);
  }
});

bot.command(['aloqa', 'help'], async (ctx) => {
  await ctx.replyWithHTML(
    [
      `<b>ProMen — Aloqa va Yetkazib berish</b>`,
      ``,
      `📞 Telefon: +998931604000`,
      `🚚 Yetkazib berish: O‘zbekiston bo‘ylab (1–3 kun)`,
    ].join('\n')
  );
});

bot.command('myid', async (ctx) => {
  await ctx.replyWithHTML(
    `Sizning Telegram ID raqamingiz:\n<code>${ctx.from.id}</code>`
  );
});

// Admin forward-to-create product handler
bot.on('photo', async (ctx) => {
  if (!isAdmin(ctx.from?.id)) return;

  const photos = ctx.message.photo || [];
  const bestPhoto = photos[photos.length - 1];
  if (!bestPhoto) return;

  const caption = ctx.message.caption || '';
  const parsed = parseForwardedCaption(caption);

  const draft = {
    fileId: bestPhoto.file_id,
    ...parsed,
    awaitingEdit: false,
  };

  pendingDrafts.set(String(ctx.from.id), draft);

  await ctx.replyWithPhoto(bestPhoto.file_id, {
    caption: formatDraftPreview(draft),
    parse_mode: 'HTML',
    ...draftKeyboard(),
  });
});

bot.action('confirm_product', async (ctx) => {
  const userId = String(ctx.from.id);
  const draft = pendingDrafts.get(userId);
  if (!draft) {
    return ctx.answerCbQuery('Loyiha topilmadi yoki eskirgan.');
  }

  await ctx.answerCbQuery('Saqlanmoqda...');

  try {
    const fileLink = await ctx.telegram.getFileLink(draft.fileId);
    const res = await fetch(`${SERVER_URL}/api/products/from-bot`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-bot-token': BOT_TOKEN,
        'x-bot-admin-id': userId,
      },
      body: JSON.stringify({
        name: draft.name,
        description: draft.description,
        price: draft.price,
        category: draft.category,
        imageUrl: fileLink.href,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Saqlashda xato');
    }

    pendingDrafts.delete(userId);
    await ctx.editMessageCaption(
      `✅ <b>Tovar muvaffaqiyatli qo‘shildi!</b>\n\n🏷 ${data.name}\n💰 ${Number(data.price).toLocaleString('ru-RU')} UZS\n📂 ${data.category}\n\nEndi Mini App do‘konda ko‘rinadi.`,
      { parse_mode: 'HTML' }
    );
  } catch (err) {
    await ctx.reply(`❌ Xatolik yuz berdi: ${err.message}`);
  }
});

bot.action('edit_product', async (ctx) => {
  const userId = String(ctx.from.id);
  const draft = pendingDrafts.get(userId);
  if (!draft) {
    return ctx.answerCbQuery('Loyiha topilmadi.');
  }

  draft.awaitingEdit = true;
  pendingDrafts.set(userId, draft);
  await ctx.answerCbQuery();
  await ctx.replyWithHTML(
    [
      `✏️ <b>Tahrirlash uchun quyidagi formatda xabar yuboring:</b>`,
      `<code>Nomi | Narxi | Kategoriya</code>`,
      ``,
      `Masalan:`,
      `<code>ProMen Sand Runner | 490000 | Poyabzal</code>`,
      ``,
      `<i>Kategoriyalar: Poyabzal, Sportivkalar, Kepka &amp; Shapka, Sviter</i>`,
      `<i>Yoki faqat narxni yozing (masalan: 450000).</i>`,
    ].join('\n')
  );
});

bot.action('cancel_product', async (ctx) => {
  pendingDrafts.delete(String(ctx.from.id));
  await ctx.answerCbQuery('Bekor qilindi');
  await ctx.editMessageCaption('❌ Tovar qo‘shish bekor qilindi.');
});

bot.on('text', async (ctx) => {
  const userId = String(ctx.from?.id);
  if (!isAdmin(userId)) return;

  const draft = pendingDrafts.get(userId);
  if (!draft || !draft.awaitingEdit) return;

  const text = ctx.message.text.trim();
  if (text.startsWith('/')) return;

  if (/^\d[\d\s.,]*$/.test(text)) {
    draft.price = Number(text.replace(/[\s.,]/g, ''));
  } else {
    const parts = text.split('|').map((p) => p.trim());
    if (parts[0]) draft.name = parts[0];
    if (parts[1]) draft.price = Number(parts[1].replace(/[^\d]/g, '')) || draft.price;
    if (parts[2]) {
      const validCats = ['Poyabzal', 'Sportivkalar', 'Kepka & Shapka', 'Sviter'];
      const match = validCats.find((c) => c.toLowerCase() === parts[2].toLowerCase());
      if (match) draft.category = match;
    }
  }

  draft.awaitingEdit = false;
  pendingDrafts.set(userId, draft);

  await ctx.replyWithPhoto(draft.fileId, {
    caption: formatDraftPreview(draft),
    parse_mode: 'HTML',
    ...draftKeyboard(),
  });
});

bot.launch().then(() => {
  console.log('[Bot] ProMen Telegram bot ishga tushdi');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
