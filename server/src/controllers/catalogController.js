import { Brand, Category, Product, Review } from '../models/index.js';
import { AppError, asyncHandler, escapeRegex, sendSuccess } from '../utils/http.js';

export const listProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    featured,
    bestSeller,
    newArrival,
    onOffer,
    sort = 'relevance',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true };

  if (search && String(search).trim()) {
    const safe = escapeRegex(String(search).trim());
    const matchingBrands = await Brand.find({ name: new RegExp(safe, 'i') }).select('_id');
    const matchingCategories = await Category.find({ name: new RegExp(safe, 'i') }).select('_id');
    filter.$or = [
      { name: new RegExp(safe, 'i') },
      { sku: new RegExp(safe, 'i') },
      { shortDescription: new RegExp(safe, 'i') },
      { tags: new RegExp(safe, 'i') },
      ...(matchingBrands.length ? [{ brandId: { $in: matchingBrands.map((b) => b._id) } }] : []),
      ...(matchingCategories.length
        ? [{ categoryId: { $in: matchingCategories.map((c) => c._id) } }]
        : []),
    ];
  }

  if (category) {
    const slugs = String(category).split(',').map((s) => s.trim()).filter(Boolean);
    const cats = await Category.find({ slug: { $in: slugs }, isActive: true }).select('_id');
    filter.categoryId = { $in: cats.map((c) => c._id) };
  }

  if (brand) {
    const slugs = String(brand).split(',').map((s) => s.trim()).filter(Boolean);
    const brands = await Brand.find({ slug: { $in: slugs }, isActive: true }).select('_id');
    filter.brandId = { $in: brands.map((b) => b._id) };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePaise = {};
    if (minPrice !== undefined && minPrice !== '') {
      filter.pricePaise.$gte = Math.max(0, Number(minPrice) * 100);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filter.pricePaise.$lte = Math.max(0, Number(maxPrice) * 100);
    }
    if (Object.keys(filter.pricePaise).length === 0) delete filter.pricePaise;
  }

  if (minRating !== undefined && minRating !== '') {
    filter.averageRating = { $gte: Number(minRating) };
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }
  if (featured === 'true') filter.isFeatured = true;
  if (bestSeller === 'true') filter.isBestSeller = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (onOffer === 'true') {
    filter.$expr = {
      $and: [
        { $ne: ['$originalPricePaise', null] },
        { $gt: ['$originalPricePaise', '$pricePaise'] },
      ],
    };
  }

  const sortMap = {
    relevance: { isFeatured: -1, soldCount: -1, createdAt: -1 },
    price_asc: { pricePaise: 1 },
    price_desc: { pricePaise: -1 },
    newest: { createdAt: -1 },
    rating: { averageRating: -1, reviewCount: -1 },
    best_selling: { soldCount: -1, isBestSeller: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.relevance;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name slug')
      .populate('brandId', 'name slug')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    data: { products: items },
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const getFeaturedCollections = asyncHandler(async (_req, res) => {
  const baseQuery = () =>
    Product.find({ isActive: true })
      .populate('categoryId', 'name slug')
      .populate('brandId', 'name slug');

  const [featured, bestSellers, newArrivals, offers] = await Promise.all([
    baseQuery().find({ isFeatured: true }).sort({ updatedAt: -1 }).limit(8).lean(),
    baseQuery().find({ isBestSeller: true }).sort({ soldCount: -1 }).limit(8).lean(),
    baseQuery().find({ isNewArrival: true }).sort({ createdAt: -1 }).limit(8).lean(),
    baseQuery()
      .find({
        $expr: {
          $and: [
            { $ne: ['$originalPricePaise', null] },
            { $gt: ['$originalPricePaise', '$pricePaise'] },
          ],
        },
      })
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
  ]);

  return sendSuccess(res, {
    data: { featured, bestSellers, newArrivals, offers },
  });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const product = await Product.findOne({ slug, isActive: true })
    .populate('categoryId', 'name slug description')
    .populate('brandId', 'name slug description image')
    .lean();

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const distributionAgg = await Review.aggregate([
    { $match: { productId: product._id, moderationStatus: 'approved' } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);

  const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const row of distributionAgg) {
    if (ratingDistribution[row._id] !== undefined) {
      ratingDistribution[row._id] = row.count;
    }
  }

  return sendSuccess(res, {
    data: { product, ratingDistribution },
  });
});

export const getRelatedProducts = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const product = await Product.findOne({ slug, isActive: true }).select('_id categoryId brandId');
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const related = await Product.find({
    _id: { $ne: product._id },
    categoryId: product.categoryId,
    isActive: true,
  })
    .populate('categoryId', 'name slug')
    .populate('brandId', 'name slug')
    .sort({ soldCount: -1 })
    .limit(4)
    .lean();

  return sendSuccess(res, { data: { products: related } });
});

export const listCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const result = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  return sendSuccess(res, { data: { categories: result } });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!category) {
    throw new AppError('Category not found.', 404);
  }
  const productCount = await Product.countDocuments({ categoryId: category._id, isActive: true });
  return sendSuccess(res, { data: { category: { ...category, productCount } } });
});

export const listBrands = asyncHandler(async (_req, res) => {
  const [brands, counts] = await Promise.all([
    Brand.find({ isActive: true }).sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$brandId', count: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const result = brands.map((b) => ({
    ...b,
    productCount: countMap.get(String(b._id)) || 0,
  }));
  return sendSuccess(res, { data: { brands: result } });
});
