# ProMen (@promen_uz) — Telegram Do‘kon va Mini App

O‘zbekiston bo‘ylab yetkazib berish xizmatiga ega **ProMen** erkaklar kiyim-kechak va poyabzal do‘koni uchun to‘liq full-stack tizim (Telegram Bot + Express/MongoDB API + React Mini App + Admin Panel).

## Loyiha tuzilishi

- `client/` — React + Vite + Tailwind CSS (Pure JavaScript) Mini App va `/admin` panel
- `server/` — Node.js + Express + Mongoose + Multer (`/uploads` rasm yuklash)
- `bot/` — Telegraf Telegram bot (`/start`, WebApp tugmasi, `/aloqa`, `/myid`)
- `.env.example` — muhit o‘zgaruvchilari namunasi

## Token va sozlamalarni qayerga qo‘yish kerak?

Loyiha ildiz papkasida `.env` faylini oching (yoki `.env.example` dan nusxa oling) va quyidagi qiymatlarni kiriting:

```env
# 1. @BotFather dan olingan Telegram bot tokeni
BOT_TOKEN=sizning_bot_tokeningiz

# 2. Buyurtmalar boradigan admin Telegram Chat ID
#    Buni olish uchun botga /myid buyrug‘ini yuboring
ADMIN_CHAT_ID=sizning_telegram_id

# 3. Deploy qilingan HTTPS Mini App havolasi (masalan: https://promen.vercel.app)
MINI_APP_URL=https://sizning-domeningiz.uz

# 4. MongoDB Atlas ulanish havolasi
MONGODB_URI=mongodb+srv://user:parol@cluster0.mongodb.net/promen_uz

# 5. Server porti va /admin panel paroli
PORT=5000
ADMIN_PASSCODE=promen2026
```

## Ishga tushirish

1. **Kutubxonalarni o‘rnatish:**
   ```bash
   npm --prefix server install
   npm --prefix bot install
   npm --prefix client install
   ```

2. **Boshlang‘ich 6 ta mahsulotni bazaga yozish (Seed):**
   ```bash
   npm run seed
   ```
   > Eslatma: Mahsulot rasmlari `client/public/products/` ichida joylashgan. `/admin` panel orqali yangi rasm yuklashingiz (Multer) yoki tayyor URL kiritishingiz mumkin.

3. **Dasturni ishga tushirish (3 ta terminalda):**
   - Backend API: `npm run dev:server`
   - Telegram Bot: `npm run dev:bot`
   - Frontend Mini App: `npm run dev:client`

## Admin Panel

Brauzerda `http://localhost:5173/admin` sahifasini oching va `.env` dagi `ADMIN_PASSCODE` (standart: `promen2026`) bilan kiring.

## Aloqa

- Telefon: `+998931604000`
- Telegram: `@Pro_MEN1` / `@promen_uz`
