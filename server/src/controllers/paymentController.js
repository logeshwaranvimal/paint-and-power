import { ORDER_STATUS, PAYMENT_STATUS } from '../constants/index.js';
import { Order, Payment, WebhookEvent } from '../models/index.js';
import {
  createRazorpayOrder,
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../services/paymentService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/http.js';
import { sha256 } from '../utils/tokens.js';

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!isRazorpayConfigured()) {
    throw new AppError('Online payment gateway is not configured.', 503);
  }

  const order = await Order.findOne({ _id: orderId, userId: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    throw new AppError('This order is already paid.', 400);
  }

  const rpOrder = await createRazorpayOrder({
    amountPaise: order.totalPaise,
    receipt: order.orderNumber,
    notes: { internalOrderId: String(order._id) },
  });

  await Payment.findOneAndUpdate(
    { orderId: order._id },
    {
      $set: {
        provider: 'RAZORPAY',
        providerOrderId: rpOrder.id,
        amountPaise: order.totalPaise,
        status: PAYMENT_STATUS.PENDING,
      },
    },
    { upsert: true }
  );

  return sendSuccess(res, {
    data: {
      providerOrderId: rpOrder.id,
      amountPaise: order.totalPaise,
      currency: 'INR',
      orderNumber: order.orderNumber,
    },
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!isRazorpayConfigured()) {
    throw new AppError('Online payment gateway is not configured.', 503);
  }

  const order = await Order.findOne({ _id: orderId, userId: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  const payment = await Payment.findOne({ orderId: order._id, providerOrderId: razorpay_order_id });
  if (!payment) {
    throw new AppError('Payment record mismatch.', 400);
  }

  const isValid = verifyRazorpayPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!isValid) {
    payment.status = PAYMENT_STATUS.FAILED;
    payment.failureReason = 'Invalid payment signature';
    await payment.save();
    order.paymentStatus = PAYMENT_STATUS.FAILED;
    await order.save();
    throw new AppError('Payment signature verification failed.', 400);
  }

  payment.status = PAYMENT_STATUS.PAID;
  payment.providerPaymentId = razorpay_payment_id;
  payment.providerSignature = razorpay_signature;
  payment.verifiedAt = new Date();
  await payment.save();

  if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
    order.paymentStatus = PAYMENT_STATUS.PAID;
    if (order.orderStatus === ORDER_STATUS.PENDING) {
      order.orderStatus = ORDER_STATUS.CONFIRMED;
      order.statusHistory.push({
        status: ORDER_STATUS.CONFIRMED,
        note: 'Online payment verified.',
      });
    }
    await order.save();
  }

  return sendSuccess(res, {
    message: 'Payment verified successfully.',
    data: { order },
  });
});

export const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody || '';

  const valid = verifyRazorpayWebhookSignature({ rawBody, signature });
  if (!valid) {
    throw new AppError('Invalid webhook signature.', 401);
  }

  const event = req.body;
  const eventId =
    req.headers['x-razorpay-event-id'] ||
    sha256(`${event.event}:${event.payload?.payment?.entity?.id || rawBody}`);

  // Idempotent replay protection
  const existing = await WebhookEvent.findOne({ eventId });
  if (existing) {
    return sendSuccess(res, { message: 'Webhook already processed.', data: { duplicate: true } });
  }

  await WebhookEvent.create({
    provider: 'RAZORPAY',
    eventId,
    eventType: event.event || 'unknown',
    payloadHash: sha256(rawBody),
    status: 'processed',
  });

  if (event.event === 'payment.captured') {
    const entity = event.payload?.payment?.entity;
    if (entity?.order_id) {
      const payment = await Payment.findOne({ providerOrderId: entity.order_id });
      if (payment && payment.status !== PAYMENT_STATUS.PAID) {
        payment.status = PAYMENT_STATUS.PAID;
        payment.providerPaymentId = entity.id;
        payment.verifiedAt = new Date();
        await payment.save();

        const order = await Order.findById(payment.orderId);
        if (order && order.paymentStatus !== PAYMENT_STATUS.PAID) {
          order.paymentStatus = PAYMENT_STATUS.PAID;
          if (order.orderStatus === ORDER_STATUS.PENDING) {
            order.orderStatus = ORDER_STATUS.CONFIRMED;
            order.statusHistory.push({
              status: ORDER_STATUS.CONFIRMED,
              note: 'Payment confirmed via webhook.',
            });
          }
          await order.save();
        }
      }
    }
  } else if (event.event === 'payment.failed') {
    const entity = event.payload?.payment?.entity;
    if (entity?.order_id) {
      const payment = await Payment.findOne({ providerOrderId: entity.order_id });
      if (payment && payment.status !== PAYMENT_STATUS.PAID) {
        payment.status = PAYMENT_STATUS.FAILED;
        payment.failureReason = entity.error_description || 'Payment failed';
        await payment.save();
        await Order.updateOne({ _id: payment.orderId }, { $set: { paymentStatus: PAYMENT_STATUS.FAILED } });
      }
    }
  }

  return sendSuccess(res, { message: 'Webhook processed.' });
});
