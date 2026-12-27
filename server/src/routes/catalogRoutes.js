import { Router } from 'express';
import * as catalogCtrl from '../controllers/catalogController.js';
import * as reviewCtrl from '../controllers/reviewSupportController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reviewCreateSchema, reviewUpdateSchema } from '../validators/schemas.js';

const router = Router();

router.get('/products', catalogCtrl.listProducts);
router.get('/products/featured', catalogCtrl.getFeaturedCollections);
router.get('/products/:slug', catalogCtrl.getProductBySlug);
router.get('/products/:slug/related', catalogCtrl.getRelatedProducts);
router.get('/products/:productId/reviews', reviewCtrl.listProductReviews);
router.post('/products/:productId/reviews', requireAuth, validate(reviewCreateSchema), reviewCtrl.createReview);

router.patch('/reviews/:id', requireAuth, validate(reviewUpdateSchema), reviewCtrl.updateReview);
router.delete('/reviews/:id', requireAuth, reviewCtrl.deleteReview);

router.get('/categories', catalogCtrl.listCategories);
router.get('/categories/:slug', catalogCtrl.getCategoryBySlug);
router.get('/brands', catalogCtrl.listBrands);

export default router;
