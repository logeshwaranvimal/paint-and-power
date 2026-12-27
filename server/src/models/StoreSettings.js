import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    storeName: { type: String, default: 'Paint & Power' },
    tagline: { type: String, default: 'Color Your World. Power Your Life.' },
    supportEmail: { type: String, default: 'support@paintandpower.example' },
    supportPhone: { type: String, default: '+91-00000-00000' },
    businessAddress: {
      type: String,
      default: 'Demo Industrial Estate, Phase II, Bengaluru, Karnataka 560058, India',
    },
    isDemoContact: { type: Boolean, default: true },
    freeShippingThresholdPaise: { type: Number, default: 249900, min: 0 },
    standardShippingChargePaise: { type: Number, default: 14900, min: 0 },
    taxRatePercent: { type: Number, default: 18, min: 0, max: 28 },
    announcementBar: {
      enabled: { type: Boolean, default: true },
      message: {
        type: String,
        default:
          'Free delivery across India on orders above ₹2,499! Use code WELCOME10 for 10% off your first order.',
      },
      ctaLabel: { type: String, default: 'Shop Offers' },
      ctaLink: { type: String, default: '/offers' },
    },
    returnPolicyDays: { type: Number, default: 7, min: 0, max: 90 },
    codEnabled: { type: Boolean, default: true },
    razorpayEnabled: { type: Boolean, default: false },
    invoicePrefix: { type: String, default: 'PP-INV' },
    gstNumber: { type: String, default: '' },
  },
  { timestamps: true }
);

export const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);
