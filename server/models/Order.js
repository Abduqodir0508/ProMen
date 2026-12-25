import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    title: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    size: {
      type: String,
      required: true,
    },
    colorName: {
      type: String,
      default: '',
    },
    colorHex: {
      type: String,
      default: '#111827',
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    coverRef: {
      type: String,
      default: '',
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      required: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    region: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    telegramUser: {
      id: { type: String, default: '' },
      username: { type: String, default: '' },
      firstName: { type: String, default: '' },
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: [(arr) => arr.length > 0, 'Order must contain at least one item'],
    },
    totalUZS: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['New', 'Confirmed', 'Shipped', 'Delivered'],
      default: 'New',
    },
  },
  {
    timestamps: true,
  }
);

const Order = mongoose.model('Order', orderSchema);

export default Order;
