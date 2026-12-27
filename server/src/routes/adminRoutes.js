import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import * as adminCtrl from '../controllers/adminController.js';
import { deleteReview } from '../controllers/reviewSupportController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  adminOrderStatusSchema,
  brandUpsertSchema,
  categoryUpsertSchema,
  couponUpsertSchema,
  inventoryAdjustSchema,
  productUpsertSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get('/analytics', adminCtrl.getAnalytics);
router.get('/reports', adminCtrl.adminGetReports);
router.get('/audit-logs', adminCtrl.adminGetAuditLogs);

router.post('/uploads/image', uploadSingleImage, adminCtrl.uploadImage);

router.get('/products', adminCtrl.adminListProducts);
router.get('/products/:id', adminCtrl.adminGetProduct);
router.post('/products', validate(productUpsertSchema), adminCtrl.adminCreateProduct);
router.patch('/products/:id', validate(productUpsertSchema.partial()), adminCtrl.adminUpdateProduct);
router.delete('/products/:id', adminCtrl.adminDeleteProduct);

router.get('/categories', adminCtrl.adminListCategories);
router.post('/categories', validate(categoryUpsertSchema), adminCtrl.adminCreateCategory);
router.patch('/categories/:id', validate(categoryUpsertSchema.partial()), adminCtrl.adminUpdateCategory);
router.delete('/categories/:id', adminCtrl.adminDeleteCategory);

router.get('/brands', adminCtrl.adminListBrands);
router.post('/brands', validate(brandUpsertSchema), adminCtrl.adminCreateBrand);
router.patch('/brands/:id', validate(brandUpsertSchema.partial()), adminCtrl.adminUpdateBrand);
router.delete('/brands/:id', adminCtrl.adminDeleteBrand);

router.get('/inventory', adminCtrl.adminListInventory);
router.post('/inventory/adjust', validate(inventoryAdjustSchema), adminCtrl.adminAdjustInventory);
router.get('/inventory/movements', adminCtrl.adminListInventoryMovements);

router.get('/orders', adminCtrl.adminListOrders);
router.get('/orders/:id', adminCtrl.adminGetOrder);
router.patch('/orders/:id/status', validate(adminOrderStatusSchema), adminCtrl.adminUpdateOrderStatus);

router.get('/customers', adminCtrl.adminListCustomers);
router.patch('/customers/:id/status', adminCtrl.adminUpdateCustomerStatus);

router.get('/coupons', adminCtrl.adminListCoupons);
router.post('/coupons', validate(couponUpsertSchema), adminCtrl.adminCreateCoupon);
router.patch('/coupons/:id', validate(couponUpsertSchema.partial()), adminCtrl.adminUpdateCoupon);
router.delete('/coupons/:id', adminCtrl.adminDeleteCoupon);

router.get('/reviews', adminCtrl.adminListReviews);
router.patch('/reviews/:id/moderate', adminCtrl.adminModerateReview);
router.delete('/reviews/:id', deleteReview);

router.get('/messages', adminCtrl.adminListMessages);
router.patch('/messages/:id', adminCtrl.adminUpdateMessage);

router.get('/settings', adminCtrl.adminGetSettings);
router.patch('/settings', adminCtrl.adminUpdateSettings);

export default router;
