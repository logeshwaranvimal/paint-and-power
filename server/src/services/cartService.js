import { Cart, Coupon, CouponRedemption, Product } from '../models/index.js';
import { getStoreSettings } from './settingsService.js';

export function resolveItemPricing(product, variantId) {
  let variant = null;
  if (variantId && Array.isArray(product.variants) && product.variants.length > 0) {
    variant = product.variants.find(
      (v) => String(v._id) === String(variantId) && v.isActive !== false
    );
  }

  if (variant) {
    return {
      variant,
      sku: variant.sku,
      variantLabel: variant.label,
      unitPricePaise: variant.pricePaise,
      originalUnitPricePaise: variant.originalPricePaise || null,
      stock: variant.stock,
    };
  }

  return {
    variant: null,
    sku: product.sku,
    variantLabel: '',
    unitPricePaise: product.pricePaise,
    originalUnitPricePaise: product.originalPricePaise || null,
    stock: product.stock,
  };
}

export async function evaluateCoupon({ code, subtotalPaise, userId }) {
  if (!code) return { valid: false, reason: 'No coupon code provided.', discountPaise: 0, coupon: null };
  const normalized = String(code).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized });

  if (!coupon || !coupon.isActive) {
    return { valid: false, reason: 'Invalid or inactive coupon code.', discountPaise: 0, coupon: null };
  }
  if (new Date(coupon.expirationDate) < new Date()) {
    return { valid: false, reason: 'This coupon has expired.', discountPaise: 0, coupon: null };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, reason: 'This coupon has reached its usage limit.', discountPaise: 0, coupon: null };
  }
  if (subtotalPaise < coupon.minimumOrderValuePaise) {
    const minInr = Math.ceil(coupon.minimumOrderValuePaise / 100);
    return {
      valid: false,
      reason: `Minimum order value of ₹${minInr.toLocaleString('en-IN')} required for ${normalized}.`,
      discountPaise: 0,
      coupon: null,
    };
  }

  if (userId) {
    const usedByUser = await CouponRedemption.countDocuments({ couponId: coupon._id, userId });
    if (usedByUser >= coupon.perUserLimit) {
      return { valid: false, reason: 'You have already used this coupon the maximum number of times.', discountPaise: 0, coupon: null };
    }
  }

  let discountPaise = 0;
  if (coupon.discountType === 'percentage') {
    discountPaise = Math.round((subtotalPaise * coupon.discountValue) / 100);
  } else {
    discountPaise = coupon.discountValue;
  }

  if (coupon.maximumDiscountPaise !== null) {
    discountPaise = Math.min(discountPaise, coupon.maximumDiscountPaise);
  }
  discountPaise = Math.min(discountPaise, subtotalPaise);

  return {
    valid: true,
    reason: null,
    discountPaise,
    coupon,
  };
}

export async function computeCartSummary(userId) {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId, items: [], couponCode: null });
  }

  const productIds = cart.items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } })
    .populate('brandId', 'name slug')
    .populate('categoryId', 'name slug');
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const items = [];
  let subtotalPaise = 0;
  let totalMrpSavingsPaise = 0;
  let itemCount = 0;
  let hasUnavailableItems = false;

  for (const item of cart.items) {
    const product = productMap.get(String(item.productId));
    if (!product || !product.isActive) {
      hasUnavailableItems = true;
      continue;
    }

    const pricing = resolveItemPricing(product, item.variantId);
    const primaryImage =
      product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || '';
    const lineTotalPaise = pricing.unitPricePaise * item.quantity;
    const isOutOfStock = pricing.stock <= 0;
    const exceedsStock = item.quantity > pricing.stock;

    if (isOutOfStock || exceedsStock) {
      hasUnavailableItems = true;
    }

    if (pricing.originalUnitPricePaise && pricing.originalUnitPricePaise > pricing.unitPricePaise) {
      totalMrpSavingsPaise +=
        (pricing.originalUnitPricePaise - pricing.unitPricePaise) * item.quantity;
    }

    subtotalPaise += lineTotalPaise;
    itemCount += item.quantity;

    items.push({
      id: String(item._id),
      productId: String(product._id),
      variantId: pricing.variant ? String(pricing.variant._id) : null,
      name: product.name,
      slug: product.slug,
      sku: pricing.sku,
      variantLabel: pricing.variantLabel,
      brandName: product.brandId?.name || '',
      categoryName: product.categoryId?.name || '',
      image: primaryImage,
      unitPricePaise: pricing.unitPricePaise,
      originalUnitPricePaise: pricing.originalUnitPricePaise,
      quantity: item.quantity,
      stock: pricing.stock,
      isOutOfStock,
      exceedsStock,
      lineTotalPaise,
    });
  }

  const settings = await getStoreSettings();
  let discountPaise = 0;
  let appliedCoupon = null;
  let couponMessage = null;

  if (cart.couponCode && subtotalPaise > 0) {
    const evalResult = await evaluateCoupon({
      code: cart.couponCode,
      subtotalPaise,
      userId,
    });
    if (evalResult.valid) {
      discountPaise = evalResult.discountPaise;
      appliedCoupon = {
        code: evalResult.coupon.code,
        discountType: evalResult.coupon.discountType,
        discountValue: evalResult.coupon.discountValue,
        discountPaise,
        description: evalResult.coupon.description,
      };
    } else {
      couponMessage = evalResult.reason;
      cart.couponCode = null;
      await cart.save();
    }
  }

  const taxableAmountPaise = Math.max(0, subtotalPaise - discountPaise);
  const shippingChargePaise =
    taxableAmountPaise === 0
      ? 0
      : taxableAmountPaise >= settings.freeShippingThresholdPaise
        ? 0
        : settings.standardShippingChargePaise;

  // Tax-inclusive GST extraction display (prices in Indian retail are inclusive of GST)
  const taxRate = Number(settings.taxRatePercent || 18);
  const taxPaise = Math.round((taxableAmountPaise * taxRate) / (100 + taxRate));
  const totalPaise = taxableAmountPaise + shippingChargePaise;

  return {
    items,
    itemCount,
    subtotalPaise,
    totalMrpSavingsPaise,
    discountPaise,
    shippingChargePaise,
    freeShippingThresholdPaise: settings.freeShippingThresholdPaise,
    taxRatePercent: taxRate,
    taxPaise,
    totalPaise,
    appliedCoupon,
    couponMessage,
    hasUnavailableItems,
  };
}
