import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, default: '' },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true }
);

const productVariantSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, trim: true, uppercase: true },
    label: { type: String, required: true, trim: true },
    attributes: {
      colorName: { type: String, default: '' },
      colorHex: { type: String, default: '' },
      size: { type: String, default: '' },
      wattage: { type: String, default: '' },
      length: { type: String, default: '' },
      thickness: { type: String, default: '' },
    },
    pricePaise: { type: Number, required: true, min: 0 },
    originalPricePaise: { type: Number, min: 0, default: null },
    stock: { type: Number, required: true, min: 0, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    shortDescription: { type: String, trim: true, maxlength: 300, default: '' },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    productType: {
      type: String,
      enum: ['paint', 'electrical', 'tool', 'hardware', 'safety'],
      default: 'hardware',
    },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true },
    images: { type: [productImageSchema], default: [] },
    variants: { type: [productVariantSchema], default: [] },
    pricePaise: { type: Number, required: true, min: 0 },
    originalPricePaise: { type: Number, min: 0, default: null },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, min: 0, default: 10 },
    specifications: {
      type: Map,
      of: String,
      default: {},
    },
    paintSpecs: {
      colorName: { type: String, default: '' },
      colorHex: { type: String, default: '' },
      finish: { type: String, default: '' },
      usage: { type: String, default: '' }, // Interior / Exterior / Both
      containerSize: { type: String, default: '' },
      coverageArea: { type: String, default: '' },
      dryingTime: { type: String, default: '' },
      surfaceCompatibility: { type: String, default: '' },
    },
    electricalSpecs: {
      voltage: { type: String, default: '' },
      wattage: { type: String, default: '' },
      currentRating: { type: String, default: '' },
      wireThickness: { type: String, default: '' },
      wireLength: { type: String, default: '' },
      material: { type: String, default: '' },
      energyEfficiency: { type: String, default: '' },
      warranty: { type: String, default: '' },
    },
    tags: { type: [String], default: [] },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', sku: 'text', shortDescription: 'text', tags: 'text' });
productSchema.index({ categoryId: 1, isActive: 1, pricePaise: 1 });
productSchema.index({ brandId: 1, isActive: 1 });
productSchema.index({ isActive: 1, isFeatured: 1 });
productSchema.index({ isActive: 1, isBestSeller: 1, soldCount: -1 });
productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ isActive: 1, averageRating: -1 });

export const Product = mongoose.model('Product', productSchema);
