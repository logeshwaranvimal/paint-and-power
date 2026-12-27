import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  ROLES,
} from '../constants/index.js';
import { runInTransaction } from '../config/db.js';
import {
  AuditLog,
  Brand,
  Category,
  ContactMessage,
  Coupon,
  InventoryMovement,
  Order,
  Product,
  Review,
  StoreSettings,
  User,
} from '../models/index.js';
import { logAudit } from '../services/auditService.js';
import { getStoreSettings } from '../services/settingsService.js';
import { storeImage } from '../services/storageService.js';
import { AppError, asyncHandler, escapeRegex, sendSuccess, slugify } from '../utils/http.js';
import { restoreOrderStockAtomic } from './orderController.js';
import { recalculateProductRating } from './reviewSupportController.js';

// Analytics
export const getAnalytics = asyncHandler(async (req, res) => {
  const days = Math.min(365, Math.max(7, Number(req.query.days) || 30));
  const since = new Date();
  since.setDate(since.getDate() - days);

  const [
    totalCustomers,
    totalProducts,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    lowStockProducts,
    outOfStockProducts,
    revenueAgg,
    salesOverTime,
    statusDistribution,
    categoryPerformance,
    topProducts,
    recentOrders,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.CUSTOMER }),
    Product.countDocuments({ isActive: true }),
    Order.countDocuments({}),
    Order.countDocuments({
      orderStatus: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING] },
    }),
    Order.countDocuments({ orderStatus: ORDER_STATUS.DELIVERED }),
    Product.countDocuments({ isActive: true, stock: { $gt: 0, $lte: 10 } }),
    Product.countDocuments({ isActive: true, stock: 0 }),
    Order.aggregate([
      {
        $match: {
          orderStatus: { $nin: [ORDER_STATUS.CANCELLED, ORDER_STATUS.RETURNED] },
          $or: [{ paymentStatus: PAYMENT_STATUS.PAID }, { paymentMethod: 'COD', orderStatus: ORDER_STATUS.DELIVERED }],
        },
      },
      { $group: { _id: null, totalRevenuePaise: { $sum: '$totalPaise' } } },
    ]),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: since },
          orderStatus: { $ne: ORDER_STATUS.CANCELLED },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          revenuePaise: { $sum: '$totalPaise' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { orderStatus: { $ne: ORDER_STATUS.CANCELLED } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.productId',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'categories',
          localField: 'product.categoryId',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$category.name',
          revenuePaise: { $sum: '$items.lineTotalPaise' },
          units: { $sum: '$items.quantity' },
        },
      },
      { $sort: { revenuePaise: -1 } },
      { $limit: 8 },
    ]),
    Product.find({ isActive: true })
      .sort({ soldCount: -1 })
      .limit(5)
      .select('name sku soldCount pricePaise stock images')
      .lean(),
    Order.find({}).sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  return sendSuccess(res, {
    data: {
      kpis: {
        totalCustomers,
        totalProducts,
        totalOrders,
        totalRevenuePaise: revenueAgg[0]?.totalRevenuePaise || 0,
        pendingOrders,
        deliveredOrders,
        lowStockProducts,
        outOfStockProducts,
      },
      salesOverTime: salesOverTime.map((d) => ({
        date: d._id,
        orders: d.orders,
        revenue: Math.round(d.revenuePaise / 100),
      })),
      statusDistribution: statusDistribution.map((s) => ({
        name: s._id,
        value: s.count,
      })),
      categoryPerformance: categoryPerformance.map((c) => ({
        name: c._id || 'Uncategorized',
        revenue: Math.round(c.revenuePaise / 100),
        units: c.units,
      })),
      topProducts,
      recentOrders,
    },
  });
});

// Upload
export const uploadImage = asyncHandler(async (req, res) => {
  const result = await storeImage(req.file);
  await logAudit({
    req,
    action: 'UPLOAD_IMAGE',
    entityType: 'Media',
    details: { provider: result.provider, url: result.url },
  });
  return sendSuccess(res, { statusCode: 201, message: 'Image uploaded.', data: result });
});

// Products
export const adminListProducts = asyncHandler(async (req, res) => {
  const { search, category, status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (search) {
    const safe = escapeRegex(String(search).trim());
    filter.$or = [{ name: new RegExp(safe, 'i') }, { sku: new RegExp(safe, 'i') }];
  }
  if (category) filter.categoryId = category;
  if (status === 'active') filter.isActive = true;
  if (status === 'archived') filter.isActive = false;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name slug')
      .populate('brandId', 'name slug')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    data: { products },
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

export const adminGetProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) throw new AppError('Product not found.', 404);
  return sendSuccess(res, { data: { product } });
});

export const adminCreateProduct = asyncHandler(async (req, res) => {
  const data = req.body;
  const slug = data.slug ? slugify(data.slug) : `${slugify(data.name)}-${Date.now().toString(36)}`;
  const product = await Product.create({
    ...data,
    slug,
    sku: data.sku.toUpperCase(),
  });

  await InventoryMovement.create({
    productId: product._id,
    sku: product.sku,
    delta: product.stock,
    previousStock: 0,
    newStock: product.stock,
    reason: 'initial_stock',
    note: 'Created by admin',
    performedBy: req.user._id,
  });

  await logAudit({
    req,
    action: 'CREATE_PRODUCT',
    entityType: 'Product',
    entityId: product._id,
    details: { name: product.name, sku: product.sku },
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Product created.',
    data: { product },
  });
});

export const adminUpdateProduct = asyncHandler(async (req, res) => {
  const existing = await Product.findById(req.params.id);
  if (!existing) throw new AppError('Product not found.', 404);

  const updates = { ...req.body };
  if (updates.slug) updates.slug = slugify(updates.slug);
  if (updates.sku) updates.sku = updates.sku.toUpperCase();

  Object.assign(existing, updates);
  await existing.save();

  await logAudit({
    req,
    action: 'UPDATE_PRODUCT',
    entityType: 'Product',
    entityId: existing._id,
    details: { name: existing.name, sku: existing.sku },
  });

  return sendSuccess(res, { message: 'Product updated.', data: { product: existing } });
});

export const adminDeleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: { isActive: false } },
    { new: true }
  );
  if (!product) throw new AppError('Product not found.', 404);

  await logAudit({
    req,
    action: 'ARCHIVE_PRODUCT',
    entityType: 'Product',
    entityId: product._id,
    details: { name: product.name },
  });

  return sendSuccess(res, { message: 'Product archived.', data: { product } });
});

// Categories
export const adminListCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({}).sort({ displayOrder: 1, name: 1 }).lean();
  return sendSuccess(res, { data: { categories } });
});

export const adminCreateCategory = asyncHandler(async (req, res) => {
  const data = req.body;
  const category = await Category.create({ ...data, slug: slugify(data.slug || data.name) });
  await logAudit({
    req,
    action: 'CREATE_CATEGORY',
    entityType: 'Category',
    entityId: category._id,
    details: { name: category.name },
  });
  return sendSuccess(res, { statusCode: 201, message: 'Category created.', data: { category } });
});

export const adminUpdateCategory = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.slug) updates.slug = slugify(updates.slug);
  const category = await Category.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!category) throw new AppError('Category not found.', 404);
  await logAudit({
    req,
    action: 'UPDATE_CATEGORY',
    entityType: 'Category',
    entityId: category._id,
    details: { name: category.name },
  });
  return sendSuccess(res, { message: 'Category updated.', data: { category } });
});

export const adminDeleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { $set: { isActive: false } },
    { new: true }
  );
  if (!category) throw new AppError('Category not found.', 404);
  return sendSuccess(res, { message: 'Category deactivated.', data: { category } });
});

// Brands
export const adminListBrands = asyncHandler(async (_req, res) => {
  const brands = await Brand.find({}).sort({ name: 1 }).lean();
  return sendSuccess(res, { data: { brands } });
});

export const adminCreateBrand = asyncHandler(async (req, res) => {
  const data = req.body;
  const brand = await Brand.create({ ...data, slug: slugify(data.slug || data.name) });
  return sendSuccess(res, { statusCode: 201, message: 'Brand created.', data: { brand } });
});

export const adminUpdateBrand = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.slug) updates.slug = slugify(updates.slug);
  const brand = await Brand.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!brand) throw new AppError('Brand not found.', 404);
  return sendSuccess(res, { message: 'Brand updated.', data: { brand } });
});

export const adminDeleteBrand = asyncHandler(async (req, res) => {
  const brand = await Brand.findByIdAndUpdate(req.params.id, { $set: { isActive: false } }, { new: true });
  if (!brand) throw new AppError('Brand not found.', 404);
  return sendSuccess(res, { message: 'Brand deactivated.', data: { brand } });
});

// Inventory
export const adminListInventory = asyncHandler(async (req, res) => {
  const { filter: stockFilter } = req.query;
  const query = { isActive: true };
  if (stockFilter === 'low') query.stock = { $gt: 0, $lte: 10 };
  if (stockFilter === 'out') query.stock = 0;

  const products = await Product.find(query)
    .populate('categoryId', 'name')
    .sort({ stock: 1 })
    .select('name sku stock lowStockThreshold variants pricePaise categoryId images')
    .lean();

  return sendSuccess(res, { data: { products } });
});

export const adminAdjustInventory = asyncHandler(async (req, res) => {
  const { productId, variantId, delta, note } = req.body;

  const movement = await runInTransaction(async (session) => {
    const product = await Product.findById(productId).session(session);
    if (!product) throw new AppError('Product not found.', 404);

    let previousStock;
    let newStock;
    let sku = product.sku;

    if (variantId) {
      const variant = product.variants.id(variantId);
      if (!variant) throw new AppError('Variant not found.', 404);
      previousStock = variant.stock;
      newStock = previousStock + delta;
      if (newStock < 0) throw new AppError('Inventory cannot become negative.', 400);
      variant.stock = newStock;
      sku = variant.sku;
    } else {
      previousStock = product.stock;
      newStock = previousStock + delta;
      if (newStock < 0) throw new AppError('Inventory cannot become negative.', 400);
      product.stock = newStock;
    }

    await product.save({ session });

    const [created] = await InventoryMovement.create(
      [
        {
          productId: product._id,
          variantId: variantId || null,
          sku,
          delta,
          previousStock,
          newStock,
          reason: 'admin_adjustment',
          note,
          performedBy: req.user._id,
        },
      ],
      { session }
    );
    return created;
  });

  await logAudit({
    req,
    action: 'ADJUST_INVENTORY',
    entityType: 'Product',
    entityId: productId,
    details: { variantId, delta, note },
  });

  return sendSuccess(res, { message: 'Stock adjusted successfully.', data: { movement } });
});

export const adminListInventoryMovements = asyncHandler(async (_req, res) => {
  const movements = await InventoryMovement.find({})
    .populate('productId', 'name')
    .populate('performedBy', 'firstName lastName email')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return sendSuccess(res, { data: { movements } });
});

// Orders
export const adminListOrders = asyncHandler(async (req, res) => {
  const { search, status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (search) {
    const safe = escapeRegex(String(search).trim());
    filter.$or = [
      { orderNumber: new RegExp(safe, 'i') },
      { 'customerSnapshot.email': new RegExp(safe, 'i') },
      { 'customerSnapshot.name': new RegExp(safe, 'i') },
    ];
  }
  if (status) filter.orderStatus = status;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    data: { orders },
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

export const adminGetOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).lean();
  if (!order) throw new AppError('Order not found.', 404);
  return sendSuccess(res, { data: { order } });
});

export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, note, trackingInformation } = req.body;

  const updated = await runInTransaction(async (session) => {
    const order = await Order.findById(req.params.id).session(session);
    if (!order) throw new AppError('Order not found.', 404);

    if (order.orderStatus !== orderStatus) {
      const allowed = ALLOWED_ORDER_TRANSITIONS[order.orderStatus] || [];
      if (!allowed.includes(orderStatus)) {
        throw new AppError(
          `Cannot transition order from '${order.orderStatus}' to '${orderStatus}'.`,
          400
        );
      }
      order.orderStatus = orderStatus;
      order.statusHistory.push({
        status: orderStatus,
        note: note || `Status updated to ${orderStatus} by administrator.`,
        updatedBy: req.user._id,
      });

      if (orderStatus === ORDER_STATUS.DELIVERED && order.paymentMethod === 'COD') {
        order.paymentStatus = PAYMENT_STATUS.PAID;
      }

      if (orderStatus === ORDER_STATUS.CANCELLED) {
        await restoreOrderStockAtomic(order, 'order_cancelled', req.user._id, session);
      } else if (orderStatus === ORDER_STATUS.RETURNED) {
        await restoreOrderStockAtomic(order, 'return_restock', req.user._id, session);
      }
    }

    if (trackingInformation) {
      order.trackingInformation = {
        ...order.trackingInformation,
        ...trackingInformation,
      };
    }

    await order.save({ session });
    return order;
  });

  await logAudit({
    req,
    action: 'UPDATE_ORDER_STATUS',
    entityType: 'Order',
    entityId: updated._id,
    details: { orderNumber: updated.orderNumber, orderStatus },
  });

  return sendSuccess(res, { message: 'Order updated.', data: { order: updated } });
});

// Customers
export const adminListCustomers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = { role: ROLES.CUSTOMER };
  if (search) {
    const safe = escapeRegex(String(search).trim());
    filter.$or = [
      { firstName: new RegExp(safe, 'i') },
      { lastName: new RegExp(safe, 'i') },
      { email: new RegExp(safe, 'i') },
    ];
  }

  const users = await User.find(filter)
    .select('-passwordHash')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  const counts = await Order.aggregate([
    {
      $group: {
        _id: '$userId',
        orderCount: { $sum: 1 },
        totalSpentPaise: { $sum: '$totalPaise' },
      },
    },
  ]);
  const statsMap = new Map(counts.map((c) => [String(c._id), c]));

  const customers = users.map((u) => ({
    ...u,
    orderCount: statsMap.get(String(u._id))?.orderCount || 0,
    totalSpentPaise: statsMap.get(String(u._id))?.totalSpentPaise || 0,
  }));

  return sendSuccess(res, { data: { customers } });
});

export const adminUpdateCustomerStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  const customer = await User.findOneAndUpdate(
    { _id: req.params.id, role: ROLES.CUSTOMER },
    { $set: { isActive: Boolean(isActive) } },
    { new: true }
  ).select('-passwordHash');
  if (!customer) throw new AppError('Customer not found.', 404);

  await logAudit({
    req,
    action: isActive ? 'ACTIVATE_CUSTOMER' : 'SUSPEND_CUSTOMER',
    entityType: 'User',
    entityId: customer._id,
    details: { email: customer.email },
  });

  return sendSuccess(res, { message: 'Customer status updated.', data: { customer } });
});

// Coupons
export const adminListCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, { data: { coupons } });
});

export const adminCreateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Coupon created.', data: { coupon } });
});

export const adminUpdateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!coupon) throw new AppError('Coupon not found.', 404);
  return sendSuccess(res, { message: 'Coupon updated.', data: { coupon } });
});

export const adminDeleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new AppError('Coupon not found.', 404);
  return sendSuccess(res, { message: 'Coupon deleted.' });
});

// Reviews
export const adminListReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find({})
    .populate('userId', 'firstName lastName email')
    .populate('productId', 'name slug')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return sendSuccess(res, { data: { reviews } });
});

export const adminModerateReview = asyncHandler(async (req, res) => {
  const { moderationStatus } = req.body;
  if (!['pending', 'approved', 'hidden'].includes(moderationStatus)) {
    throw new AppError('Invalid moderation status.', 400);
  }
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { $set: { moderationStatus } },
    { new: true }
  );
  if (!review) throw new AppError('Review not found.', 404);
  await recalculateProductRating(review.productId);
  return sendSuccess(res, { message: 'Review updated.', data: { review } });
});

// Messages
export const adminListMessages = asyncHandler(async (_req, res) => {
  const messages = await ContactMessage.find({}).sort({ createdAt: -1 }).limit(100).lean();
  return sendSuccess(res, { data: { messages } });
});

export const adminUpdateMessage = asyncHandler(async (req, res) => {
  const { status, adminNote } = req.body;
  const message = await ContactMessage.findByIdAndUpdate(
    req.params.id,
    { $set: { ...(status ? { status } : {}), ...(adminNote !== undefined ? { adminNote } : {}) } },
    { new: true }
  );
  if (!message) throw new AppError('Message not found.', 404);
  return sendSuccess(res, { message: 'Message updated.', data: { message } });
});

// Reports & Audit
export const adminGetReports = asyncHandler(async (_req, res) => {
  const [salesByStatus, topProducts, lowStock] = await Promise.all([
    Order.aggregate([
      { $group: { _id: '$orderStatus', count: { $sum: 1 }, revenuePaise: { $sum: '$totalPaise' } } },
    ]),
    Product.find({ isActive: true }).sort({ soldCount: -1 }).limit(15).select('name sku soldCount pricePaise stock').lean(),
    Product.find({ isActive: true, stock: { $lte: 10 } }).sort({ stock: 1 }).select('name sku stock lowStockThreshold').lean(),
  ]);
  return sendSuccess(res, { data: { salesByStatus, topProducts, lowStock } });
});

export const adminGetAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(100).lean();
  return sendSuccess(res, { data: { logs } });
});

// Settings
export const adminGetSettings = asyncHandler(async (_req, res) => {
  const settings = await getStoreSettings();
  return sendSuccess(res, { data: { settings } });
});

export const adminUpdateSettings = asyncHandler(async (req, res) => {
  const allowedFields = [
    'storeName',
    'tagline',
    'supportEmail',
    'supportPhone',
    'businessAddress',
    'isDemoContact',
    'freeShippingThresholdPaise',
    'standardShippingChargePaise',
    'taxRatePercent',
    'announcementBar',
    'returnPolicyDays',
    'codEnabled',
    'invoicePrefix',
    'gstNumber',
  ];
  const updates = {};
  for (const key of allowedFields) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  const settings = await StoreSettings.findOneAndUpdate(
    { key: 'default' },
    { $set: updates },
    { new: true, upsert: true }
  );
  await logAudit({ req, action: 'UPDATE_SETTINGS', entityType: 'StoreSettings', details: updates });
  return sendSuccess(res, { message: 'Settings saved.', data: { settings } });
});
