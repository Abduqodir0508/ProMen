import mongoose from 'mongoose';

const siteStatSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    count: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const SiteStat = mongoose.model('SiteStat', siteStatSchema);

export default SiteStat;
