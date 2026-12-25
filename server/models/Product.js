import mongoose from 'mongoose';
import { storageLimits, isForbiddenBinaryRef } from '../config/storageLimits.js';

const variantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    hex: {
      type: String,
      trim: true,
      maxlength: 9,
      default: '#111827',
    },
    refs: {
      type: [String],
      default: [],
      validate: [
        {
          validator: (arr) => Array.isArray(arr) && arr.length <= storageLimits.maxImagesPerVariant,
          message: `Har bir rangda ko‘pi bilan ${storageLimits.maxImagesPerVariant} ta rasm bo‘lishi mumkin`,
        },
        {
          validator: (arr) =>
            arr.every(
              (r) =>
                typeof r === 'string' &&
                r.length > 0 &&
                r.length <= storageLimits.maxRefLength &&
                !isForbiddenBinaryRef(r)
            ),
          message: `Rasm havolasi <= ${storageLimits.maxRefLength} belgi bo‘lishi va base64/data:image bo‘lmasligi shart`,
        },
      ],
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      default: 'Sportivkalar',
      enum: ['Poyabzal', 'Sportivkalar', 'Kepka & Shapka', 'Sviter'],
    },
    sizes: {
      type: [String],
      default: () => [...storageLimits.defaultSizes],
    },
    coverRef: {
      type: String,
      required: true,
      trim: true,
      maxlength: storageLimits.maxRefLength,
      validate: {
        validator: (v) => !isForbiddenBinaryRef(v),
        message: 'data:image yoki base64 rasm saqlash taqiqlangan',
      },
    },
    sourceRef: {
      type: String,
      default: '',
      trim: true,
      maxlength: 64,
    },
    variants: {
      type: [variantSchema],
      default: [],
    },
    watermarkLabel: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
      maxlength: 20,
    },
    inStock: {
      type: Boolean,
      default: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.pre('save', function enforceCompactSize(next) {
  const bytes = Buffer.byteLength(JSON.stringify(this.toObject()), 'utf8');
  if (bytes > storageLimits.maxProductBytes) {
    return next(
      new Error(
        `Mahsulot hujjati juda katta (${bytes} bayt). Maksimal ruxsat etilgan hajm: ${storageLimits.maxProductBytes} bayt.`
      )
    );
  }
  next();
});

const Product = mongoose.model('Product', productSchema);

export default Product;
