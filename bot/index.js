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
const mediaGroupBuffers = new Map();

const isHttpsMiniApp =
  MINI_APP_URL.startsWith('https://') && !MINI_APP_URL.includes('your-mini-app-domain');

function isAdmin(userId) {
  return ADMIN_IDS.includes(String(userId));
}

async function setPersistentShopMenuButton(chatId) {
  if (!isHttpsMiniApp) return;
  try {
    const payload = {
      menu_button: {
        type: 'web_app',
        text: "🛍 Do'kon",
        web_app: { url: MINI_APP_URL },
      },
    };
    if (chatId) payload.chat_id = chatId;
    await bot.telegram.callApi('setChatMenuButton', payload);
  } catch (err) {
    console.warn('[Bot] setChatMenuButton xatosi:', err.message);
  }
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

const COLOR_HINTS = [
  { regex: /to['’‘`]?q\s*ko['’‘`]?k|navy/i, name: "To'q ko'k", hex: '#1E3A8A' },
  { regex: /ko['’‘`]?k|blue/i, name: "Ko'k", hex: '#2563EB' },
  { regex: /yashil|green/i, name: 'Yashil', hex: '#15803D' },
  { regex: /qora|black|noir/i, name: 'Qora', hex: '#171717' },
  { regex: /oq|white|ivory/i, name: 'Oq', hex: '#F9FAFB' },
  { regex: /kulrang|grafit|grey|gray/i, name: 'Kulrang', hex: '#6B7280' },
  { regex: /qum|bej|sand|beige/i, name: 'Qum rang', hex: '#D5C7B2' },
  { regex: /jigarrang|brown/i, name: 'Jigarrang', hex: '#78350F' },
  { regex: /qizil|red|bordo/i, name: 'Qizil', hex: '#B91C1C' },
];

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

  // Guess category
  const lower = caption.toLowerCase();
  let category = 'Sportivkalar';
  if (/krossovka|tufli|poyabzal|oyoq|sneaker/.test(lower)) {
    category = 'Poyabzal';
  } else if (/kepka|shapka|beysbolka|cap/.test(lower)) {
    category = 'Kepka & Shapka';
  } else if (/sviter|kofta|futbolka|jemper|sweater|hoodie|xudi/.test(lower)) {
    category = 'Sviter';
  }

  // Extract sizes if present in caption
  let sizes = ['S', 'M', 'L'];
  if (category === 'Poyabzal') {
    sizes = ['40', '41', '42', '43', '44', '45'];
  } else if (category === 'Kepka & Shapka') {
    sizes = ['Universal'];
  }
  const sizeMatches = caption.match(/\b(XS|S|M|L|XL|XXL|3[6-9]|4[0-6])\b/gi);
  if (sizeMatches && sizeMatches.length >= 2) {
    sizes = Array.from(new Set(sizeMatches.map((s) => s.toUpperCase()))).slice(0, 8);
  }

  // Extract color hint
  const colorMatch = COLOR_HINTS.find((c) => c.regex.test(caption));
  const colorName = colorMatch ? colorMatch.name : 'Asosiy rang';
  const colorHex = colorMatch ? colorMatch.hex : '#111827';

  // Suggested title
  let title = lines.find((l) => !l.startsWith('#') && l.length > 2) || 'Yangi mahsulot';
  title = title.replace(/^[^a-zA-Z0-9А-Яа-яЎўҚқҒғҲҳ]+/, '').slice(0, 120).trim() || 'Yangi mahsulot';

  return {
    title,
    price,
    category,
    sizes,
    colorName,
    colorHex,
    description: caption.trim().slice(0, 300),
  };
}

function extractSourceRef(msg) {
  if (msg.forward_from_chat?.username && msg.forward_from_message_id) {
    return `@${msg.forward_from_chat.username}/${msg.forward_from_message_id}`.slice(0, 64);
  }
  if (msg.forward_from_chat?.id && msg.forward_from_message_id) {
    return `tg:${msg.forward_from_chat.id}:${msg.forward_from_message_id}`.slice(0, 64);
  }
  return '';
}

function formatDraftPreview(draft) {
  const priceText = draft.price > 0 ? `${draft.price.toLocaleString('ru-RU')} UZS` : 'Kiritilmagan (0 UZS)';
  return [
    `📦 <b>Yangi mahsulot loyihasi (${draft.fileIds.length} ta rasm)</b>`,
    ``,
    `🏷 <b>Nomi:</b> ${draft.title}`,
    `💰 <b>Narxi:</b> ${priceText}`,
    `📂 <b>Kategoriya:</b> ${draft.category}`,
    `🎨 <b>Rang:</b> ${draft.colorName} (${draft.colorHex})`,
    `📏 <b>O‘lchamlar:</b> ${draft.sizes.join(', ')}`,
    draft.description ? `\n📝 <i>${draft.description.slice(0, 160)}</i>` : '',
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

async function sendDraftPreview(ctx, userId, draft) {
  pendingDrafts.set(userId, draft);
  await ctx.replyWithPhoto(draft.fileIds[0], {
    caption: formatDraftPreview(draft),
    parse_mode: 'HTML',
    ...draftKeyboard(),
  });
}

bot.start(async (ctx) => {
  await trackBotUser(ctx.from);
  await setPersistentShopMenuButton(ctx.chat?.id);

  const admin = isAdmin(ctx.from?.id);
  const name = ctx.from?.first_name ? `, ${ctx.from.first_name}` : '';

  if (admin) {
    const text = [
      `Assalomu alaykum${name}! 👋`,
      ``,
      `Siz <b>ProMen</b> do‘koni adminisiz.`,
      `Pastdagi <b>“🛍 Do'kon”</b> tugmasi orqali do‘konga kirishingiz yoki kanaldan rasm/albom forward qilib tez tovar qo‘shishingiz mumkin.`,
    ].join('\n');

    if (isHttpsMiniApp) {
      await ctx.replyWithHTML(
        text,
        Markup.inlineKeyboard([
          [Markup.button.webApp('🛠 Admin panelni ochish', `${MINI_APP_URL}/admin`)],
          [Markup.button.webApp('🛍 Do‘konni ko‘rish', MINI_APP_URL)],
        ])
      );
    } else {
      await ctx.replyWithHTML(
        `${text}\n\n⚠️ <i>MINI_APP_URL .env da HTTPS qilib sozlangach, WebApp tugmalari chiqadi.</i>`
      );
    }
    return;
  }

  const userText = [
    `Assalomu alaykum${name}! 👋`,
    ``,
    `<b>ProMen</b> — zamonaviy erkaklar kiyim-kechak va poyabzallari do‘koniga xush kelibsiz.`,
    ``,
    `🚚 <b>Yetkazib berish:</b> O‘zbekiston bo‘ylab (1–3 kun)`,
    `📞 <b>Aloqa:</b> +998 93 160 40 00`,
    ``,
    isHttpsMiniApp
      ? `Katalogni ochish uchun pastdagi <b>“🛍 Do'kon”</b> tugmasini bosing.`
      : `⚠️ <i>Do‘kon havolasi tez orada ulanadi.</i>`,
  ].join('\n');

  if (isHttpsMiniApp) {
    await ctx.replyWithHTML(
      userText,
      Markup.inlineKeyboard([[Markup.button.webApp("🛍 Do'konni ochish", MINI_APP_URL)]])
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
  await ctx.replyWithHTML(`Sizning Telegram ID raqamingiz:\n<code>${ctx.from.id}</code>`);
});

// Admin forward-to-create product handler (supports single photo + media_group_id albums)
bot.on('photo', async (ctx) => {
  if (!isAdmin(ctx.from?.id)) return;

  const userId = String(ctx.from.id);
  const photos = ctx.message.photo || [];
  const bestPhoto = photos[photos.length - 1];
  if (!bestPhoto) return;

  const mediaGroupId = ctx.message.media_group_id;
  const caption = ctx.message.caption || '';
  const sourceRef = extractSourceRef(ctx.message);

  if (mediaGroupId) {
    const key = `${userId}:${mediaGroupId}`;
    let entry = mediaGroupBuffers.get(key);
    if (!entry) {
      entry = {
        fileIds: [],
        caption: '',
        sourceRef: '',
        timer: null,
      };
      mediaGroupBuffers.set(key, entry);
    }

    if (entry.fileIds.length < 6) {
      entry.fileIds.push(bestPhoto.file_id);
    }
    if (caption && !entry.caption) {
      entry.caption = caption;
    }
    if (sourceRef && !entry.sourceRef) {
      entry.sourceRef = sourceRef;
    }

    if (entry.timer) clearTimeout(entry.timer);
    entry.timer = setTimeout(async () => {
      mediaGroupBuffers.delete(key);
      const parsed = parseForwardedCaption(entry.caption);
      await sendDraftPreview(ctx, userId, {
        fileIds: entry.fileIds,
        sourceRef: entry.sourceRef,
        ...parsed,
        awaitingEdit: false,
      });
    }, 1100);
    return;
  }

  const parsed = parseForwardedCaption(caption);
  await sendDraftPreview(ctx, userId, {
    fileIds: [bestPhoto.file_id],
    sourceRef,
    ...parsed,
    awaitingEdit: false,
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
    const res = await fetch(`${SERVER_URL}/api/products/from-bot`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-bot-token': BOT_TOKEN,
        'x-bot-admin-id': userId,
      },
      body: JSON.stringify({
        title: draft.title,
        description: draft.description,
        price: draft.price,
        category: draft.category,
        sizes: draft.sizes,
        coverRef: draft.fileIds[0],
        sourceRef: draft.sourceRef || '',
        variants: [
          {
            name: draft.colorName,
            hex: draft.colorHex,
            refs: draft.fileIds.slice(0, 6),
          },
        ],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Saqlashda xato');
    }

    pendingDrafts.delete(userId);
    await ctx.editMessageCaption(
      `✅ <b>Tovar muvaffaqiyatli qo‘shildi!</b>\n\n🏷 ${data.title}\n💰 ${Number(data.price).toLocaleString('ru-RU')} UZS\n📂 ${data.category}\n🎨 ${draft.colorName} (${draft.fileIds.length} ta rasm)\n\nEndi Mini App do‘konda ko‘rinadi.`,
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
      `<code>Nomi | Narxi | Kategoriya | Rang</code>`,
      ``,
      `Masalan:`,
      `<code>ProMen Sportivka | 430000 | Sportivkalar | To'q ko'k</code>`,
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
    if (parts[0]) draft.title = parts[0].slice(0, 120);
    if (parts[1]) draft.price = Number(parts[1].replace(/[^\d]/g, '')) || draft.price;
    if (parts[2]) {
      const validCats = ['Poyabzal', 'Sportivkalar', 'Kepka & Shapka', 'Sviter'];
      const match = validCats.find((c) => c.toLowerCase() === parts[2].toLowerCase());
      if (match) draft.category = match;
    }
    if (parts[3]) {
      draft.colorName = parts[3].slice(0, 30);
      const hint = COLOR_HINTS.find((c) => c.regex.test(parts[3]));
      if (hint) draft.colorHex = hint.hex;
    }
  }

  draft.awaitingEdit = false;
  pendingDrafts.set(userId, draft);

  await ctx.replyWithPhoto(draft.fileIds[0], {
    caption: formatDraftPreview(draft),
    parse_mode: 'HTML',
    ...draftKeyboard(),
  });
});

bot.launch().then(async () => {
  await setPersistentShopMenuButton();
  console.log('[Bot] ProMen Telegram bot ishga tushdi (persistent Menu Button sozlandi)');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
