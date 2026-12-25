import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectDB } from './db.js';
import Product from './models/Product.js';
import { starterProducts } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '..', '.env'), override: true });
dotenv.config({ path: path.resolve(__dirname, '.env'), override: true });

async function runSeed() {
  try {
    await connectDB();
    console.log('[Seed] MongoDB ga ulandi');

    await Product.deleteMany({});
    const inserted = await Product.insertMany(starterProducts);
    console.log(`[Seed] ${inserted.length} ta demo mahsulot muvaffaqiyatli qo‘shildi.`);
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Xatolik:', err.message);
    process.exit(1);
  }
}

runSeed();
