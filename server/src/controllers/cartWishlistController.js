import { Cart, Product, Wishlist } from '../models/index.js';
import {
  computeCartSummary,
  evaluateCoupon,
  resolveItemPricing,
} from '../services/cartService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/http.js';

export const getCart = asyncHandler(async (req, res) => {
  const summary = await computeCartSummary(req.user._id);
  return sendSuccess(res, { data: { cart: summary } });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const { productId, variantId = null, quantity } = req.body;
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new AppError('Product is unavailable.', 404);
  }

  const pricing = resolveItemPricing(product, variantId);
  if (variantId && !pricing.variant) {
    throw new AppError('Selected product variant is unavailable.', 400);
  }
  if (pricing.stock <= 0) {
    throw new AppError('This product is currently out of stock.', 400);
  }

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [] });
  }

  const targetVariantId = pricing.variant ? String(pricing.variant._id) : null;
  const existing = cart.items.find(
    (item) =>
      String(item.productId) === String(product._id) &&
      (item.variantId ? String(item.variantId) : null) === targetVariantId
  );

  const nextQty = existing ? existing.quantity + quantity : quantity;
  if (nextQty > pricing.stock) {
    throw new AppError(`Only ${pricing.stock} unit(s) available in stock.`, 400);
  }

  if (existing) {
    existing.quantity = nextQty;
  } else {
    cart.items.push({
      productId: product._id,
      variantId: targetVariantId,
      quantity,
    });
  }

  await cart.save();
  const summary = await computeCartSummary(req.user._id);
  return sendSuccess(res, { message: 'Item added to cart.', data: { cart: summary } });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const { quantity } = req.body;

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) throw new AppError('Cart not found.', 404);

  const item = cart.items.id(itemId);
  if (!item) throw new AppError('Cart item not found.', 404);

  const product = await Product.findOne({ _id: item.productId, isActive: true });
  if (!product) throw new AppError('Product is no longer available.', 404);

  const pricing = resolveItemPricing(product, item.variantId);
  if (quantity > pricing.stock) {
    throw new AppError(`Only ${pricing.stock} unit(s) available in stock.`, 400);
  }

  item.quantity = quantity;
  await cart.save();

  const summary = await computeCartSummary(req.user._id);
  return sendSuccess(res, { message: 'Cart updated.', data: { cart: summary } });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) throw new AppError('Cart not found.', 404);

  cart.items = cart.items.filter((item) => String(item._id) !== String(req.params.itemId));
  await cart.save();

  const summary = await computeCartSummary(req.user._id);
  return sendSuccess(res, { message: 'Item removed from cart.', data: { cart: summary } });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { items: [], couponCode: null } },
    { upsert: true }
  );
  const summary = await computeCartSummary(req.user._id);
  return sendSuccess(res, { message: 'Cart cleared.', data: { cart: summary } });
});

export const mergeCart = asyncHandler(async (req, res) => {
  const { items } = req.body;
  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [] });
  }

  for (const incoming of items) {
    const product = await Product.findOne({ _id: incoming.productId, isActive: true });
    if (!product) continue;

    const pricing = resolveItemPricing(product, incoming.variantId);
    if (pricing.stock <= 0) continue;

    const targetVariantId = pricing.variant ? String(pricing.variant._id) : null;
    const existing = cart.items.find(
      (i) =>
        String(i.productId) === String(product._id) &&
        (i.variantId ? String(i.variantId) : null) === targetVariantId
    );

    if (existing) {
      existing.quantity = Math.min(pricing.stock, existing.quantity + incoming.quantity);
    } else {
      cart.items.push({
        productId: product._id,
        variantId: targetVariantId,
        quantity: Math.min(pricing.stock, incoming.quantity),
      });
    }
  }

  await cart.save();
  const summary = await computeCartSummary(req.user._id);
  return sendSuccess(res, { message: 'Cart synced.', data: { cart: summary } });
});

export const applyCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const summaryBefore = await computeCartSummary(req.user._id);
  if (summaryBefore.subtotalPaise === 0) {
    throw new AppError('Add items to your cart before applying a coupon.', 400);
  }

  const evalResult = await evaluateCoupon({
    code,
    subtotalPaise: summaryBefore.subtotalPaise,
    userId: req.user._id,
  });

  if (!evalResult.valid) {
    throw new AppError(evalResult.reason, 400);
  }

  await Cart.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { couponCode: evalResult.coupon.code } },
    { upsert: true }
  );

  const summary = await computeCartSummary(req.user._id);
  return sendSuccess(res, {
    message: `Coupon ${evalResult.coupon.code} applied!`,
    data: { cart: summary },
  });
});

export const removeCoupon = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ userId: req.user._id }, { $set: { couponCode: null } });
  const summary = await computeCartSummary(req.user._id);
  return sendSuccess(res, { message: 'Coupon removed.', data: { cart: summary } });
});

// Wishlist
export const getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ userId: req.user._id }).populate({
    path: 'products',
    match: { isActive: true },
    populate: [
      { path: 'brandId', select: 'name slug' },
      { path: 'categoryId', select: 'name slug' },
    ],
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ userId: req.user._id, products: [] });
  }

  return sendSuccess(res, {
    data: { products: (wishlist.products || []).filter(Boolean) },
  });
});

export const addWishlistItem = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw new AppError('Product not found.', 404);

  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $addToSet: { products: product._id } },
    { upsert: true }
  );

  const wishlist = await Wishlist.findOne({ userId: req.user._id }).populate({
    path: 'products',
    match: { isActive: true },
    populate: [
      { path: 'brandId', select: 'name slug' },
      { path: 'categoryId', select: 'name slug' },
    ],
  });

  return sendSuccess(res, {
    message: 'Added to wishlist.',
    data: { products: (wishlist.products || []).filter(Boolean) },
  });
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $pull: { products: productId } }
  );
  const wishlist = await Wishlist.findOne({ userId: req.user._id }).populate({
    path: 'products',
    match: { isActive: true },
    populate: [
      { path: 'brandId', select: 'name slug' },
      { path: 'categoryId', select: 'name slug' },
    ],
  });
  return sendSuccess(res, {
    message: 'Removed from wishlist.',
    data: { products: (wishlist?.products || []).filter(Boolean) },
  });
});

export const mergeWishlist = asyncHandler(async (req, res) => {
  const { productIds } = req.body;
  const validProducts = await Product.find({
    _id: { $in: productIds },
    isActive: true,
  }).select('_id');

  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $addToSet: { products: { $each: validProducts.map((p) => p._id) } } },
    { upsert: true }
  );

  const wishlist = await Wishlist.findOne({ userId: req.user._id }).populate({
    path: 'products',
    match: { isActive: true },
    populate: [
      { path: 'brandId', select: 'name slug' },
      { path: 'categoryId', select: 'name slug' },
    ],
  });

  return sendSuccess(res, {
    message: 'Wishlist synced.',
    data: { products: (wishlist?.products || []).filter(Boolean) },
  });
});
