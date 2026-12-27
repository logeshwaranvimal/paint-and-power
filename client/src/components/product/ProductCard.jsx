import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Eye, Heart, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import { addToCart } from '../../store/cartSlice';
import { setCartDrawerOpen, setQuickViewProduct } from '../../store/uiSlice';
import { toggleWishlist } from '../../store/wishlistSlice';
import { calcDiscountPercent, formatINR, getPrimaryImage } from '../../utils/format';
import { StarRating } from '../common/UIComponents';

export function ProductCard({ product, layout = 'grid' }) {
  const dispatch = useDispatch();
  const wishlistProducts = useSelector((s) => s.wishlist.products);
  const [adding, setAdding] = useState(false);

  const isWishlisted = wishlistProducts.some((p) => p._id === product._id);
  const swatchVariants = (product.variants || []).filter((v) => v.attributes?.colorHex && v.isActive !== false);
  const [selectedVariantId, setSelectedVariantId] = useState(
    () => product.variants?.find((v) => v.stock > 0 && v.isActive !== false)?._id || null
  );
  const activeVariant =
    product.variants?.find((v) => v._id === selectedVariantId) ||
    product.variants?.find((v) => v.stock > 0 && v.isActive !== false) ||
    null;

  const displayPrice = activeVariant ? activeVariant.pricePaise : product.pricePaise;
  const displayOriginal = activeVariant
    ? activeVariant.originalPricePaise
    : product.originalPricePaise;
  const discount = calcDiscountPercent(displayPrice, displayOriginal);
  const outOfStock = (product.variants?.length > 0
    ? product.variants.every((v) => v.stock <= 0)
    : product.stock <= 0);
  const image = getPrimaryImage(product);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (outOfStock) return;
    setAdding(true);
    try {
      const result = await dispatch(
        addToCart({ product, variant: activeVariant, quantity: 1 })
      );
      if (addToCart.fulfilled.match(result)) {
        toast.success(`${product.name} added to cart`);
        dispatch(setCartDrawerOpen(true));
      } else {
        toast.error(result.payload || 'Could not add to cart');
      }
    } finally {
      setAdding(false);
    }
  };

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    const res = await dispatch(toggleWishlist(product));
    if (toggleWishlist.fulfilled.match(res)) {
      toast.success(res.payload.added ? 'Saved to wishlist' : 'Removed from wishlist');
    }
  };

  const handleQuickView = (e) => {
    e.preventDefault();
    dispatch(setQuickViewProduct(product));
  };

  if (layout === 'list') {
    return (
      <article className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-card-hover sm:flex-row">
        <Link
          to={`/product/${product.slug}`}
          className="relative block aspect-square w-full shrink-0 overflow-hidden bg-slate-100 sm:w-52"
        >
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {discount > 0 && (
            <span className="absolute left-3 top-3 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-white">
              {discount}% OFF
            </span>
          )}
        </Link>
        <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted">
              <span className="font-medium text-primary">{product.brandId?.name || 'Paint & Power'}</span>
              <span>{product.categoryId?.name}</span>
            </div>
            <Link to={`/product/${product.slug}`}>
              <h3 className="mb-1.5 text-base font-semibold text-navy transition-colors group-hover:text-primary sm:text-lg">
                {product.name}
              </h3>
            </Link>
            <p className="mb-3 line-clamp-2 text-sm text-muted">{product.shortDescription}</p>
            <StarRating rating={product.averageRating} count={product.reviewCount} showValue />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-navy">{formatINR(product.pricePaise)}</span>
              {product.originalPricePaise > product.pricePaise && (
                <span className="text-sm text-slate-400 line-through">
                  {formatINR(product.originalPricePaise)}
                </span>
              )}
              <span
                className={`ml-1 text-xs font-medium ${outOfStock ? 'text-danger' : 'text-success'}`}
              >
                {outOfStock ? 'Out of stock' : 'In stock'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className={`rounded-lg border p-2.5 transition ${
                  isWishlisted
                    ? 'border-red-200 bg-red-50 text-danger'
                    : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-navy'
                }`}
              >
                <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={handleQuickView}
                aria-label="Quick view"
                className="rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:border-slate-300 hover:text-navy"
              >
                <Eye className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={outOfStock || adding}
                className="btn-primary py-2"
              >
                <ShoppingCart className="h-4 w-4" />
                {outOfStock ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="card group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-card-hover"
    >
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col gap-1.5">
          {discount > 0 && (
            <span className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
              -{discount}%
            </span>
          )}
          {outOfStock && (
            <span className="rounded-md bg-navy/90 px-2 py-0.5 text-[11px] font-semibold text-white">
              Out of Stock
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="absolute right-2.5 top-2.5 flex flex-col gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.82 }}
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition ${
              isWishlisted ? 'text-danger' : 'text-slate-600 hover:text-danger'
            }`}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </motion.button>
          <button
            type="button"
            onClick={handleQuickView}
            aria-label={`Quick view ${product.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-600 opacity-0 shadow-sm transition hover:text-primary group-hover:opacity-100 focus:opacity-100"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-medium">
          <span className="truncate text-primary">{product.brandId?.name || 'Paint & Power'}</span>
          <span className="truncate text-slate-400">{product.categoryId?.name}</span>
        </div>

        <Link to={`/product/${product.slug}`} className="mb-2">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-navy transition-colors group-hover:text-primary">
            {product.name}
          </h3>
        </Link>

        <div className="mb-3 flex items-center justify-between gap-2">
          <StarRating rating={product.averageRating} count={product.reviewCount} />
          <span className={`shrink-0 text-[11px] font-medium ${outOfStock ? 'text-danger' : 'text-success'}`}>
            {outOfStock ? 'Unavailable' : 'In Stock'}
          </span>
        </div>

        {/* Interactive Color Swatch Dots */}
        {swatchVariants.length > 0 && (
          <div className="mb-3 flex items-center gap-1.5" aria-label="Available colors">
            {swatchVariants.slice(0, 5).map((v) => {
              const isSelected = activeVariant?._id === v._id;
              return (
                <button
                  key={v._id}
                  type="button"
                  title={v.label}
                  aria-label={`Select ${v.label}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setSelectedVariantId(v._id);
                  }}
                  className={`h-4 w-4 rounded-full border transition ${
                    isSelected
                      ? 'scale-110 border-primary ring-2 ring-primary/30'
                      : 'border-slate-300 hover:scale-110'
                  }`}
                  style={{ backgroundColor: v.attributes.colorHex }}
                />
              );
            })}
            {swatchVariants.length > 5 && (
              <span className="text-[10px] text-muted">+{swatchVariants.length - 5}</span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-2">
          <div>
            <div className="text-base font-bold text-navy sm:text-lg">
              {formatINR(displayPrice)}
            </div>
            {displayOriginal > displayPrice && (
              <div className="text-xs text-slate-400 line-through">
                {formatINR(displayOriginal)}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock || adding}
            aria-label={`Add ${product.name} to cart`}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-navy px-3 text-xs font-semibold text-white transition hover:bg-primary disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>{outOfStock ? 'Sold Out' : adding ? '...' : 'Add'}</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
