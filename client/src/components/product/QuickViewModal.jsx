import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShoppingCart, Heart, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from '../common/Modal';
import { StarRating } from '../common/UIComponents';
import { addToCart } from '../../store/cartSlice';
import { setCartDrawerOpen, setQuickViewProduct } from '../../store/uiSlice';
import { toggleWishlist } from '../../store/wishlistSlice';
import { calcDiscountPercent, formatINR, getPrimaryImage } from '../../utils/format';

export function QuickViewModal() {
  const dispatch = useDispatch();
  const product = useSelector((s) => s.ui.quickViewProduct);
  const wishlistProducts = useSelector((s) => s.wishlist.products);
  const [selectedVariant, setSelectedVariant] = useState(null);

  useEffect(() => {
    if (product?.variants?.length) {
      setSelectedVariant(product.variants.find((v) => v.stock > 0) || product.variants[0]);
    } else {
      setSelectedVariant(null);
    }
  }, [product]);

  if (!product) return null;

  const isWishlisted = wishlistProducts.some((p) => p._id === product._id);
  const activePrice = selectedVariant ? selectedVariant.pricePaise : product.pricePaise;
  const activeOrig = selectedVariant
    ? selectedVariant.originalPricePaise
    : product.originalPricePaise;
  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;
  const discount = calcDiscountPercent(activePrice, activeOrig);

  const handleClose = () => dispatch(setQuickViewProduct(null));

  const handleAdd = async () => {
    const res = await dispatch(
      addToCart({ product, variant: selectedVariant, quantity: 1 })
    );
    if (addToCart.fulfilled.match(res)) {
      toast.success('Added to cart');
      handleClose();
      dispatch(setCartDrawerOpen(true));
    } else {
      toast.error(res.payload || 'Unable to add item');
    }
  };

  return (
    <Modal open={Boolean(product)} onClose={handleClose} title="Quick View" maxWidth="max-w-2xl">
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-xl bg-slate-100">
          <img
            src={getPrimaryImage(product)}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex flex-col">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
            {product.brandId?.name}
          </p>
          <h3 className="mb-2 text-lg font-bold text-navy">{product.name}</h3>
          <StarRating rating={product.averageRating} count={product.reviewCount} showValue />

          <div className="my-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-navy">{formatINR(activePrice)}</span>
            {activeOrig > activePrice && (
              <>
                <span className="text-sm text-slate-400 line-through">{formatINR(activeOrig)}</span>
                <span className="rounded bg-accent-100 px-1.5 py-0.5 text-xs font-bold text-accent-700">
                  {discount}% OFF
                </span>
              </>
            )}
          </div>

          <p className="mb-4 text-sm text-muted">{product.shortDescription}</p>

          {product.variants?.length > 0 && (
            <div className="mb-4">
              <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">Select Option</p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v._id}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      selectedVariant?._id === v._id
                        ? 'border-primary bg-primary-50 text-primary-700'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    } ${v.stock <= 0 ? 'opacity-50' : ''}`}
                  >
                    {v.attributes?.colorHex && (
                      <span
                        className="h-3 w-3 rounded-full border border-slate-300"
                        style={{ backgroundColor: v.attributes.colorHex }}
                      />
                    )}
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className={`mb-4 text-xs font-semibold ${activeStock > 0 ? 'text-success' : 'text-danger'}`}>
            {activeStock > 0 ? `In stock (${activeStock} available)` : 'Currently out of stock'}
          </p>

          <div className="mt-auto flex flex-col gap-2.5">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleAdd}
                disabled={activeStock <= 0}
                className="btn-primary flex-1"
              >
                <ShoppingCart className="h-4 w-4" /> Add to Cart
              </button>
              <button
                type="button"
                onClick={() => dispatch(toggleWishlist(product))}
                aria-label="Toggle wishlist"
                className={`rounded-lg border px-3 transition ${
                  isWishlisted ? 'border-red-200 bg-red-50 text-danger' : 'border-slate-300 text-slate-600'
                }`}
              >
                <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
            <Link
              to={`/product/${product.slug}`}
              onClick={handleClose}
              className="btn-secondary w-full text-xs"
            >
              View Full Product Details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
}
