const KEY = 'pp_recently_viewed';
const MAX_ITEMS = 8;

export function recordRecentlyViewed(product) {
  if (!product?._id) return;
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    const compact = {
      _id: product._id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      brandId: product.brandId,
      categoryId: product.categoryId,
      images: product.images,
      variants: product.variants,
      pricePaise: product.pricePaise,
      originalPricePaise: product.originalPricePaise,
      stock: product.stock,
      averageRating: product.averageRating || 0,
      reviewCount: product.reviewCount || 0,
    };
    const next = [compact, ...list.filter((p) => p._id !== product._id)].slice(0, MAX_ITEMS);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function getRecentlyViewed(excludeId = null) {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return excludeId ? list.filter((p) => p._id !== excludeId) : list;
  } catch {
    return [];
  }
}
