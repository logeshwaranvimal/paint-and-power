import crypto from 'crypto';
import {
  CUSTOMER_CANCELLABLE_STATUSES,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
} from '../constants/index.js';
import { runInTransaction } from '../config/db.js';
import {
  Address,
  Cart,
  Coupon,
  CouponRedemption,
  InventoryMovement,
  Order,
  Payment,
  Product,
} from '../models/index.js';
import { evaluateCoupon, resolveItemPricing } from '../services/cartService.js';
import { generateOrderInvoicePdf } from '../services/invoiceService.js';
import { isRazorpayConfigured } from '../services/paymentService.js';
import { getStoreSettings } from '../services/settingsService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/http.js';

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PP-${datePart}-${rand}`;
}

export async function restoreOrderStockAtomic(order, reason, performedBy, session) {
  if (order.stockRestoredAt) return false;

  for (const item of order.items) {
    if (item.variantId) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, 'variants._id': item.variantId },
        {
          $inc: {
            'variants.$.stock': item.quantity,
            soldCount: -item.quantity,
          },
        },
        { new: true, session }
      );
      const variant = updated?.variants?.find((v) => String(v._id) === String(item.variantId));
      if (variant) {
        await InventoryMovement.create(
          [
            {
              productId: item.productId,
              variantId: item.variantId,
              sku: item.sku,
              delta: item.quantity,
              previousStock: variant.stock - item.quantity,
              newStock: variant.stock,
              reason,
              note: `Stock restored for order ${order.orderNumber}`,
              orderId: order._id,
              performedBy,
            },
          ],
          { session }
        );
      }
    } else {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId },
        {
          $inc: {
            stock: item.quantity,
            soldCount: -item.quantity,
          },
        },
        { new: true, session }
      );
      if (updated) {
        await InventoryMovement.create(
          [
            {
              productId: item.productId,
              sku: item.sku,
              delta: item.quantity,
              previousStock: updated.stock - item.quantity,
              newStock: updated.stock,
              reason,
              note: `Stock restored for order ${order.orderNumber}`,
              orderId: order._id,
              performedBy,
            },
          ],
          { session }
        );
      }
    }
  }

  // Clamp soldCount >= 0 just in case
  order.stockRestoredAt = new Date();
  await order.save({ session });
  return true;
}

export const createOrder = asyncHandler(async (req, res) => {
  const {
    addressId,
    shippingAddress: rawShippingAddress,
    customerInfo,
    deliveryMethod,
    paymentMethod,
    notes,
    idempotencyKey,
  } = req.body;

  // Idempotency check
  const existingOrder = await Order.findOne({ userId: req.user._id, idempotencyKey });
  if (existingOrder) {
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Order already placed.',
      data: { order: existingOrder, duplicate: true },
    });
  }

  const settings = await getStoreSettings();
  if (paymentMethod === PAYMENT_METHODS.COD && !settings.codEnabled) {
    throw new AppError('Cash on Delivery is currently unavailable.', 400);
  }
  if (paymentMethod === PAYMENT_METHODS.RAZORPAY && !isRazorpayConfigured()) {
    throw new AppError(
      'Online payments (Razorpay) are not configured on this server. Please choose Cash on Delivery.',
      400
    );
  }

  // Resolve shipping address
  let shippingAddress;
  if (addressId) {
    const saved = await Address.findOne({ _id: addressId, userId: req.user._id });
    if (!saved) throw new AppError('Selected shipping address not found.', 404);
    shippingAddress = {
      fullName: saved.fullName,
      phone: saved.phone,
      addressLine1: saved.addressLine1,
      addressLine2: saved.addressLine2,
      landmark: saved.landmark,
      city: saved.city,
      state: saved.state,
      postalCode: saved.postalCode,
      country: saved.country || 'India',
    };
  } else if (rawShippingAddress) {
    shippingAddress = rawShippingAddress;
  } else {
    throw new AppError('Please provide a shipping address.', 400);
  }

  const customerSnapshot = {
    name: customerInfo?.name || `${req.user.firstName} ${req.user.lastName}`.trim(),
    email: customerInfo?.email || req.user.email,
    phone: customerInfo?.phone || req.user.phone,
  };

  const createdOrder = await runInTransaction(async (session) => {
    const cart = await Cart.findOne({ userId: req.user._id }).session(session);
    if (!cart || !cart.items.length) {
      throw new AppError('Your cart is empty.', 400);
    }

    const orderItems = [];
    let subtotalPaise = 0;

    for (const cartItem of cart.items) {
      const product = await Product.findOne({ _id: cartItem.productId, isActive: true })
        .populate('brandId', 'name')
        .session(session);

      if (!product) {
        throw new AppError('One of the products in your cart is no longer available.', 400);
      }

      const pricing = resolveItemPricing(product, cartItem.variantId);
      if (cartItem.variantId && !pricing.variant) {
        throw new AppError(`Selected variant for ${product.name} is unavailable.`, 400);
      }

      // Atomic conditional stock decrement to prevent overselling
      let updatedProduct;
      if (pricing.variant) {
        updatedProduct = await Product.findOneAndUpdate(
          {
            _id: product._id,
            variants: {
              $elemMatch: {
                _id: pricing.variant._id,
                isActive: { $ne: false },
                stock: { $gte: cartItem.quantity },
              },
            },
          },
          {
            $inc: {
              'variants.$.stock': -cartItem.quantity,
              soldCount: cartItem.quantity,
            },
          },
          { new: true, session }
        );
      } else {
        updatedProduct = await Product.findOneAndUpdate(
          {
            _id: product._id,
            isActive: true,
            stock: { $gte: cartItem.quantity },
          },
          {
            $inc: {
              stock: -cartItem.quantity,
              soldCount: cartItem.quantity,
            },
          },
          { new: true, session }
        );
      }

      if (!updatedProduct) {
        throw new AppError(
          `Insufficient stock for ${product.name}${pricing.variantLabel ? ` (${pricing.variantLabel})` : ''}.`,
          409
        );
      }

      const newStock = pricing.variant
        ? updatedProduct.variants.find((v) => String(v._id) === String(pricing.variant._id))?.stock ?? 0
        : updatedProduct.stock;

      const primaryImage =
        product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || '';
      const lineTotalPaise = pricing.unitPricePaise * cartItem.quantity;
      subtotalPaise += lineTotalPaise;

      orderItems.push({
        productId: product._id,
        variantId: pricing.variant ? pricing.variant._id : null,
        name: product.name,
        slug: product.slug,
        sku: pricing.sku,
        variantLabel: pricing.variantLabel,
        image: primaryImage,
        brandName: product.brandId?.name || '',
        unitPricePaise: pricing.unitPricePaise,
        originalUnitPricePaise: pricing.originalUnitPricePaise,
        quantity: cartItem.quantity,
        lineTotalPaise,
      });

      await InventoryMovement.create(
        [
          {
            productId: product._id,
            variantId: pricing.variant ? pricing.variant._id : null,
            sku: pricing.sku,
            delta: -cartItem.quantity,
            previousStock: newStock + cartItem.quantity,
            newStock,
            reason: 'order_placed',
            note: 'Reserved at checkout',
            performedBy: req.user._id,
          },
        ],
        { session }
      );
    }

    // Re-evaluate coupon server-side
    let discountPaise = 0;
    let appliedCoupon = null;
    if (cart.couponCode) {
      const evalResult = await evaluateCoupon({
        code: cart.couponCode,
        subtotalPaise,
        userId: req.user._id,
      });
      if (evalResult.valid) {
        discountPaise = evalResult.discountPaise;
        appliedCoupon = evalResult.coupon;
      }
    }

    const taxableAmountPaise = Math.max(0, subtotalPaise - discountPaise);
    const shippingChargePaise =
      taxableAmountPaise >= settings.freeShippingThresholdPaise
        ? 0
        : settings.standardShippingChargePaise;
    const taxRate = Number(settings.taxRatePercent || 18);
    const taxPaise = Math.round((taxableAmountPaise * taxRate) / (100 + taxRate));
    const totalPaise = taxableAmountPaise + shippingChargePaise;

    const initialStatus =
      paymentMethod === PAYMENT_METHODS.COD ? ORDER_STATUS.CONFIRMED : ORDER_STATUS.PENDING;

    const estimatedDeliveryDate = new Date();
    estimatedDeliveryDate.setDate(estimatedDeliveryDate.getDate() + 5);

    const [order] = await Order.create(
      [
        {
          orderNumber: generateOrderNumber(),
          userId: req.user._id,
          customerSnapshot,
          items: orderItems,
          shippingAddress,
          couponCode: appliedCoupon ? appliedCoupon.code : null,
          subtotalPaise,
          discountPaise,
          shippingChargePaise,
          taxPaise,
          totalPaise,
          currency: 'INR',
          deliveryMethod: deliveryMethod || 'Standard Delivery',
          estimatedDeliveryDate,
          paymentMethod,
          paymentStatus: PAYMENT_STATUS.PENDING,
          orderStatus: initialStatus,
          statusHistory: [
            {
              status: initialStatus,
              note:
                paymentMethod === PAYMENT_METHODS.COD
                  ? 'Order confirmed with Cash on Delivery.'
                  : 'Order created. Awaiting online payment confirmation.',
              updatedBy: req.user._id,
            },
          ],
          notes: notes || '',
          idempotencyKey,
        },
      ],
      { session }
    );

    if (appliedCoupon) {
      await Coupon.updateOne(
        { _id: appliedCoupon._id },
        { $inc: { usedCount: 1 } },
        { session }
      );
      await CouponRedemption.create(
        [
          {
            couponId: appliedCoupon._id,
            userId: req.user._id,
            orderId: order._id,
            discountPaise,
          },
        ],
        { session }
      );
    }

    await Payment.create(
      [
        {
          orderId: order._id,
          userId: req.user._id,
          provider: paymentMethod,
          amountPaise: totalPaise,
          currency: 'INR',
          status: PAYMENT_STATUS.PENDING,
        },
      ],
      { session }
    );

    // Clear cart after successful order creation
    cart.items = [];
    cart.couponCode = null;
    await cart.save({ session });

    return order;
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Order placed successfully.',
    data: { order: createdOrder },
  });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments({ userId: req.user._id }),
  ]);

  return sendSuccess(res, {
    data: { orders },
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

export const getMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, userId: req.user._id }).lean();
  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  const payment = await Payment.findOne({ orderId: order._id })
    .select('provider providerOrderId providerPaymentId amountPaise status verifiedAt')
    .lean();
  return sendSuccess(res, { data: { order, payment } });
});

export const downloadInvoice = asyncHandler(async (req, res) => {
  const query =
    req.user.role === 'admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, userId: req.user._id };
  const order = await Order.findOne(query).lean();
  if (!order) throw new AppError('Order not found.', 404);
  await generateOrderInvoicePdf(order, res);
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const updated = await runInTransaction(async (session) => {
    const order = await Order.findOne({ _id: req.params.id, userId: req.user._id }).session(session);
    if (!order) throw new AppError('Order not found.', 404);

    if (order.orderStatus === ORDER_STATUS.CANCELLED) {
      return order; // idempotent
    }

    if (!CUSTOMER_CANCELLABLE_STATUSES.includes(order.orderStatus)) {
      throw new AppError(`Orders in '${order.orderStatus}' status cannot be cancelled.`, 400);
    }

    order.orderStatus = ORDER_STATUS.CANCELLED;
    order.cancellationReason = reason;
    order.statusHistory.push({
      status: ORDER_STATUS.CANCELLED,
      note: `Cancelled by customer: ${reason}`,
      updatedBy: req.user._id,
    });

    await restoreOrderStockAtomic(order, 'order_cancelled', req.user._id, session);
    return order;
  });

  return sendSuccess(res, {
    message: 'Order cancelled and stock restored.',
    data: { order: updated },
  });
});

export const requestOrderReturn = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const order = await Order.findOne({ _id: req.params.id, userId: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  if (order.orderStatus !== ORDER_STATUS.DELIVERED) {
    throw new AppError('Returns can only be requested for delivered orders.', 400);
  }

  order.orderStatus = ORDER_STATUS.RETURN_REQUESTED;
  order.returnReason = reason;
  order.statusHistory.push({
    status: ORDER_STATUS.RETURN_REQUESTED,
    note: `Return requested by customer: ${reason}`,
    updatedBy: req.user._id,
  });
  await order.save();

  return sendSuccess(res, {
    message: 'Return request submitted.',
    data: { order },
  });
});
