import { z } from 'zod';

const indianPhoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;
const indianPinRegex = /^[1-9][0-9]{5}$/;
const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid identifier');

export const registerSchema = z.object({
  firstName: z.string().trim().min(2, 'First name is required').max(60),
  lastName: z.string().trim().min(1, 'Last name is required').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: z.string().trim().regex(indianPhoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirmPassword: z.string(),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms and conditions' }),
  }),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, 'Invalid reset token'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must include an uppercase letter')
    .regex(/[a-z]/, 'Must include a lowercase letter')
    .regex(/[0-9]/, 'Must include a number'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must include an uppercase letter')
    .regex(/[a-z]/, 'Must include a lowercase letter')
    .regex(/[0-9]/, 'Must include a number'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().min(1).max(60),
  phone: z.string().trim().regex(indianPhoneRegex, 'Enter a valid Indian mobile number'),
});

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().regex(indianPhoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  addressLine1: z.string().trim().min(5, 'Address line 1 is required').max(200),
  addressLine2: z.string().trim().max(200).optional().default(''),
  landmark: z.string().trim().max(120).optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  postalCode: z.string().trim().regex(indianPinRegex, 'Enter a valid 6-digit Indian PIN code'),
  country: z.string().trim().min(2).max(60).optional().default('India'),
  isDefault: z.boolean().optional().default(false),
});

export const cartItemAddSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema.nullable().optional().default(null),
  quantity: z.coerce.number().int().min(1).max(100).default(1),
});

export const cartItemUpdateSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(100),
});

export const cartMergeSchema = z.object({
  items: z
    .array(
      z.object({
        productId: objectIdSchema,
        variantId: objectIdSchema.nullable().optional().default(null),
        quantity: z.coerce.number().int().min(1).max(100),
      })
    )
    .max(50),
});

export const couponApplySchema = z.object({
  code: z.string().trim().min(2).max(32),
});

export const wishlistAddSchema = z.object({
  productId: objectIdSchema,
});

export const wishlistMergeSchema = z.object({
  productIds: z.array(objectIdSchema).max(100),
});

export const createOrderSchema = z.object({
  addressId: objectIdSchema.optional(),
  shippingAddress: addressSchema.optional(),
  customerInfo: z
    .object({
      name: z.string().trim().min(2).max(120),
      email: z.string().trim().email(),
      phone: z.string().trim().regex(indianPhoneRegex),
    })
    .optional(),
  deliveryMethod: z.string().trim().max(60).optional().default('Standard Delivery'),
  paymentMethod: z.enum(['COD', 'RAZORPAY']).default('COD'),
  notes: z.string().trim().max(500).optional().default(''),
  idempotencyKey: z.string().trim().min(8).max(100),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a brief reason').max(300),
});

export const reviewCreateSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().min(5, 'Review must be at least 5 characters').max(2000),
});

export const reviewUpdateSchema = reviewCreateSchema.partial();

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: z.string().trim().regex(indianPhoneRegex, 'Enter a valid Indian mobile number').optional().or(z.literal('')),
  subject: z.string().trim().min(3, 'Subject is required').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
  website: z.string().max(0).optional(), // honeypot
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

export const productVariantInputSchema = z.object({
  _id: z.string().optional(),
  sku: z.string().trim().min(2).max(60),
  label: z.string().trim().min(1).max(100),
  attributes: z
    .object({
      colorName: z.string().optional().default(''),
      colorHex: z.string().optional().default(''),
      size: z.string().optional().default(''),
      wattage: z.string().optional().default(''),
      length: z.string().optional().default(''),
      thickness: z.string().optional().default(''),
    })
    .optional()
    .default({}),
  pricePaise: z.coerce.number().int().min(1),
  originalPricePaise: z.coerce.number().int().min(1).nullable().optional().default(null),
  stock: z.coerce.number().int().min(0),
  isActive: z.boolean().optional().default(true),
});

export const productUpsertSchema = z.object({
  name: z.string().trim().min(3).max(180),
  slug: z.string().trim().min(2).max(200).optional(),
  sku: z.string().trim().min(2).max(60),
  shortDescription: z.string().trim().max(300).optional().default(''),
  description: z.string().trim().min(10).max(5000),
  productType: z.enum(['paint', 'electrical', 'tool', 'hardware', 'safety']).default('hardware'),
  categoryId: objectIdSchema,
  brandId: objectIdSchema,
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        alt: z.string().optional().default(''),
        isPrimary: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
  variants: z.array(productVariantInputSchema).optional().default([]),
  pricePaise: z.coerce.number().int().min(1),
  originalPricePaise: z.coerce.number().int().min(1).nullable().optional().default(null),
  stock: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(0).optional().default(10),
  specifications: z.record(z.string(), z.string()).optional().default({}),
  paintSpecs: z.record(z.string(), z.string()).optional().default({}),
  electricalSpecs: z.record(z.string(), z.string()).optional().default({}),
  tags: z.array(z.string()).optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const categoryUpsertSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional().default(''),
  image: z.string().optional().default(''),
  displayOrder: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const brandUpsertSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(400).optional().default(''),
  image: z.string().optional().default(''),
  isActive: z.boolean().optional().default(true),
});

export const couponUpsertSchema = z.object({
  code: z.string().trim().min(2).max(32).toUpperCase(),
  description: z.string().trim().max(240).optional().default(''),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.coerce.number().int().min(1),
  minimumOrderValuePaise: z.coerce.number().int().min(0).default(0),
  maximumDiscountPaise: z.coerce.number().int().min(0).nullable().optional().default(null),
  usageLimit: z.coerce.number().int().min(1).nullable().optional().default(null),
  perUserLimit: z.coerce.number().int().min(1).default(1),
  expirationDate: z.string().datetime().or(z.string().min(8)),
  isActive: z.boolean().optional().default(true),
});

export const inventoryAdjustSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema.nullable().optional().default(null),
  delta: z.coerce.number().int().refine((n) => n !== 0, 'Adjustment delta cannot be 0'),
  note: z.string().trim().min(2).max(300),
});

export const adminOrderStatusSchema = z.object({
  orderStatus: z.enum([
    'Pending',
    'Confirmed',
    'Processing',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled',
    'Return Requested',
    'Returned',
  ]),
  note: z.string().trim().max(300).optional().default(''),
  trackingInformation: z
    .object({
      courier: z.string().trim().max(100).optional().default(''),
      trackingNumber: z.string().trim().max(100).optional().default(''),
      trackingUrl: z.string().trim().max(300).optional().default(''),
    })
    .optional(),
});
