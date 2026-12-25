export function formatPriceUZS(amount) {
  return `${Number(amount || 0).toLocaleString('ru-RU')} UZS`;
}

export function formatOrderMessage(order) {
  const lines = [
    `🛍 <b>Yangi buyurtma — ${order.orderNumber}</b>`,
    ``,
    `👤 <b>Mijoz:</b> ${escapeHtml(order.customerName)}`,
    `📞 <b>Telefon:</b> ${escapeHtml(order.phone)}`,
    `📍 <b>Shahar/Viloyat:</b> ${escapeHtml(order.region)}`,
  ];

  if (order.address) {
    lines.push(`🏠 <b>Manzil/Izoh:</b> ${escapeHtml(order.address)}`);
  }

  if (order.telegramUser?.username) {
    lines.push(`✈️ <b>Telegram:</b> @${escapeHtml(order.telegramUser.username)}`);
  } else if (order.telegramUser?.id) {
    lines.push(`✈️ <b>Telegram ID:</b> <code>${escapeHtml(order.telegramUser.id)}</code>`);
  }

  lines.push('', '📦 <b>Mahsulotlar:</b>');

  order.items.forEach((item, idx) => {
    const subtotal = item.price * item.quantity;
    const colorPart = item.colorName ? `${escapeHtml(item.colorName)}, ` : '';
    lines.push(
      `${idx + 1}. ${escapeHtml(item.title || item.name)} (${colorPart}${escapeHtml(item.size)}) × ${item.quantity} — ${formatPriceUZS(subtotal)}`
    );
  });

  lines.push('', `💰 <b>Jami summa:</b> ${formatPriceUZS(order.totalUZS)}`);
  lines.push(`📊 <b>Holat:</b> ${order.status}`);

  return lines.join('\n');
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendOrderNotification(order) {
  const token = process.env.BOT_TOKEN;
  const chatId = process.env.ADMIN_CHAT_ID;

  if (!token || token === 'your_telegram_bot_token_here') {
    console.warn('[TelegramNotifier] BOT_TOKEN sozlanmagan, xabar yuborilmadi.');
    return { sent: false, reason: 'missing_bot_token' };
  }

  if (!chatId || chatId === 'your_telegram_admin_chat_id_here') {
    console.warn('[TelegramNotifier] ADMIN_CHAT_ID sozlanmagan, xabar yuborilmadi.');
    return { sent: false, reason: 'missing_admin_chat_id' };
  }

  const text = formatOrderMessage(order);
  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const data = await response.json();
    if (!data.ok) {
      console.error('[TelegramNotifier] Telegram API error:', data.description);
      return { sent: false, reason: data.description };
    }

    return { sent: true };
  } catch (err) {
    console.error('[TelegramNotifier] Fetch error:', err.message);
    return { sent: false, reason: err.message };
  }
}
