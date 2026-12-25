import mongoose from 'mongoose';

let cached = globalThis._promenMongoose;
if (!cached) {
  cached = globalThis._promenMongoose = { conn: null, promise: null, lastError: null };
}

export async function connectDB() {
  if (mongoose.connection.readyState === 1 && cached.conn) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes('username:password')) {
    cached.lastError = 'MONGODB_URI .env faylida sozlanmagan';
    throw new Error(cached.lastError);
  }

  if (!cached.promise) {
    mongoose.set('bufferCommands', false);
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 20000,
      })
      .then((m) => {
        cached.conn = m;
        cached.lastError = null;
        console.log('[MongoDB] Muvaffaqiyatli ulandi');
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        cached.conn = null;
        cached.lastError = err.message;
        console.error('[MongoDB] Ulanishda xato:', err.message);
        throw err;
      });
  }

  return cached.promise;
}

export function getDBStatus() {
  return {
    readyState: mongoose.connection.readyState,
    connected: mongoose.connection.readyState === 1,
    lastError: cached.lastError,
  };
}
