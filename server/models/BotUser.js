import mongoose from 'mongoose';

const botUserSchema = new mongoose.Schema(
  {
    telegramId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    username: {
      type: String,
      default: '',
      trim: true,
    },
    firstName: {
      type: String,
      default: '',
      trim: true,
    },
    lastName: {
      type: String,
      default: '',
      trim: true,
    },
    firstSeenAt: {
      type: Date,
      default: Date.now,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
    miniAppOpenedCount: {
      type: Number,
      default: 0,
    },
    lastMiniAppOpenAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const BotUser = mongoose.model('BotUser', botUserSchema);

export default BotUser;
