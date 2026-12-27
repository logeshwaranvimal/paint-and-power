import { Router } from 'express';
import * as cwCtrl from '../controllers/cartWishlistController.js';
import * as userCtrl from '../controllers/userController.js';
import * as orderCtrl from '../controllers/orderController.js';
import * as payCtrl from '../controllers/paymentController.js';
import * as supportCtrl from '../controllers/reviewSupportController.js';
import { requireAuth } from '../middleware/auth.js';
import { contactLimiter, paymentLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  addressSchema,
  cancelOrderSchema,
  cartItemAddSchema,
  cartItemUpdateSchema,
  cartMergeSchema,
  contactSchema,
  couponApplySchema,
  createOrderSchema,
  newsletterSchema,
  updateProfileSchema,
  wishlistAddSchema,
  wishlistMergeSchema,
} from '../validators/schemas.js';

const router = Router();

// Cart
router.get('/cart', requireAuth, cwCtrl.getCart);
router.post('/cart/items', requireAuth, validate(cartItemAddSchema), cwCtrl.addCartItem);
router.patch('/cart/items/:itemId', requireAuth, validate(cartItemUpdateSchema), cwCtrl.updateCartItem);
router.delete('/cart/items/:itemId', requireAuth, cwCtrl.removeCartItem);
router.delete('/cart', requireAuth, cwCtrl.clearCart);
router.post('/cart/merge', requireAuth, validate(cartMergeSchema), cwCtrl.mergeCart);
router.post('/cart/coupon', requireAuth, validate(couponApplySchema), cwCtrl.applyCoupon);
router.delete('/cart/coupon', requireAuth, cwCtrl.removeCoupon);

// Wishlist
router.get('/wishlist', requireAuth, cwCtrl.getWishlist);
router.post('/wishlist/items', requireAuth, validate(wishlistAddSchema), cwCtrl.addWishlistItem);
router.delete('/wishlist/items/:productId', requireAuth, cwCtrl.removeWishlistItem);
router.post('/wishlist/merge', requireAuth, validate(wishlistMergeSchema), cwCtrl.mergeWishlist);

// Users
router.get('/users/profile', requireAuth, userCtrl.getProfile);
router.patch('/users/profile', requireAuth, validate(updateProfileSchema), userCtrl.updateProfile);
router.get('/users/addresses', requireAuth, userCtrl.listAddresses);
router.post('/users/addresses', requireAuth, validate(addressSchema), userCtrl.createAddress);
router.patch('/users/addresses/:id', requireAuth, validate(addressSchema.partial()), userCtrl.updateAddress);
router.delete('/users/addresses/:id', requireAuth, userCtrl.deleteAddress);

// Orders
router.post('/orders', requireAuth, validate(createOrderSchema), orderCtrl.createOrder);
router.get('/orders', requireAuth, orderCtrl.listMyOrders);
router.get('/orders/:id', requireAuth, orderCtrl.getMyOrder);
router.get('/orders/:id/invoice', requireAuth, orderCtrl.downloadInvoice);
router.post('/orders/:id/cancel', requireAuth, validate(cancelOrderSchema), orderCtrl.cancelMyOrder);
router.post('/orders/:id/return', requireAuth, validate(cancelOrderSchema), orderCtrl.requestOrderReturn);

// Payments
router.post('/payments/create', requireAuth, paymentLimiter, payCtrl.createPaymentOrder);
router.post('/payments/verify', requireAuth, paymentLimiter, payCtrl.verifyPayment);
router.post('/payments/webhook', payCtrl.handleWebhook);

// Support & Newsletter
router.post('/contact', contactLimiter, validate(contactSchema), supportCtrl.submitContact);
router.post('/newsletter/subscribe', contactLimiter, validate(newsletterSchema), supportCtrl.subscribeNewsletter);
router.post('/newsletter/unsubscribe', contactLimiter, validate(newsletterSchema), supportCtrl.unsubscribeNewsletter);

export default router;
