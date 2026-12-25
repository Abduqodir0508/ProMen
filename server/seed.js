import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Product from './models/Product.js';
import { starterProducts } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

async function runSeed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('[Seed] MONGODB_URI topilmadi (.env ni tekshiring).');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    console.log('[Seed] MongoDB ga ulandi');

    await Product.deleteMany({});
    const inserted = await Product.insertMany(starterProducts);
    console.log(`[Seed] ${inserted.length} ta boshlang‘ich mahsulot muvaffaqiyatli qo‘shildi.`);
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Xatolik:', err.message);
    process.exit(1);
  }
}

runSeed();
