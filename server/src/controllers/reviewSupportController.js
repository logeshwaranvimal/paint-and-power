import { ORDER_STATUS } from '../constants/index.js';
import {
  ContactMessage,
  NewsletterSubscription,
  Order,
  Product,
  Review,
} from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/http.js';

export async function recalculateProductRating(productId) {
  const agg = await Review.aggregate([
    { $match: { productId, moderationStatus: 'approved' } },
    {
      $group: {
        _id: '$productId',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (agg.length === 0) {
    await Product.updateOne({ _id: productId }, { $set: { averageRating: 0, reviewCount: 0 } });
  } else {
    await Product.updateOne(
      { _id: productId },
      {
        $set: {
          averageRating: Math.round(agg[0].avg * 10) / 10,
          reviewCount: agg[0].count,
        },
      }
    );
  }
}

export const listProductReviews = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const [reviews, total] = await Promise.all([
    Review.find({ productId, moderationStatus: 'approved' })
      .populate('userId', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ productId, moderationStatus: 'approved' }),
  ]);

  return sendSuccess(res, {
    data: { reviews },
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

export const createReview = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { rating, title, comment } = req.body;

  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404);

  // Only customers with delivered purchases can submit verified reviews
  const deliveredOrder = await Order.findOne({
    userId: req.user._id,
    orderStatus: ORDER_STATUS.DELIVERED,
    'items.productId': product._id,
  });

  if (!deliveredOrder) {
    throw new AppError(
      'Only customers who have received this product can submit a verified review.',
      403
    );
  }

  const existing = await Review.findOne({ userId: req.user._id, productId: product._id });
  if (existing) {
    throw new AppError('You have already reviewed this product. Edit your existing review instead.', 409);
  }

  const review = await Review.create({
    userId: req.user._id,
    productId: product._id,
    orderId: deliveredOrder._id,
    rating,
    title,
    comment,
    isVerifiedPurchase: true,
    moderationStatus: 'approved',
  });

  await recalculateProductRating(product._id);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Review submitted. Thank you for your feedback!',
    data: { review },
  });
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({ _id: req.params.id, userId: req.user._id });
  if (!review) throw new AppError('Review not found.', 404);

  if (req.body.rating !== undefined) review.rating = req.body.rating;
  if (req.body.title !== undefined) review.title = req.body.title;
  if (req.body.comment !== undefined) review.comment = req.body.comment;
  await review.save();

  await recalculateProductRating(review.productId);
  return sendSuccess(res, { message: 'Review updated.', data: { review } });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, userId: req.user._id };
  const review = await Review.findOneAndDelete(filter);
  if (!review) throw new AppError('Review not found.', 404);

  await recalculateProductRating(review.productId);
  return sendSuccess(res, { message: 'Review deleted.' });
});

// Support & Newsletter
export const submitContact = asyncHandler(async (req, res) => {
  const { name, email, phone, subject, message } = req.body;
  const saved = await ContactMessage.create({ name, email, phone, subject, message });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Your message has been received. Our support team will respond soon.',
    data: { id: saved._id },
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const existing = await NewsletterSubscription.findOne({ email });
  if (existing && existing.isSubscribed) {
    return sendSuccess(res, { message: 'You are already subscribed to Paint & Power updates.' });
  }
  await NewsletterSubscription.findOneAndUpdate(
    { email },
    { $set: { isSubscribed: true, subscribedAt: new Date(), unsubscribedAt: null } },
    { upsert: true }
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subscribed successfully! Watch out for seasonal offers.',
  });
});

export const unsubscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body;
  await NewsletterSubscription.findOneAndUpdate(
    { email },
    { $set: { isSubscribed: false, unsubscribedAt: new Date() } }
  );
  return sendSuccess(res, { message: 'You have been unsubscribed from the newsletter.' });
});
