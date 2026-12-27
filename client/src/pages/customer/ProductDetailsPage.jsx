import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { addToCart } from '../../store/cartSlice';
import { setCartDrawerOpen } from '../../store/uiSlice';
import { toggleWishlist } from '../../store/wishlistSlice';
import { calcDiscountPercent, formatDate, formatINR } from '../../utils/format';
import { SEOHead } from '../../components/common/SEOHead';
import { Skeleton, StarRating } from '../../components/common/UIComponents';
import { ProductCard } from '../../components/product/ProductCard';
import { PaintCalculator, PinCodeChecker, WireGaugeHelper } from '../../components/product/ProjectTools';
import { getRecentlyViewed, recordRecentlyViewed } from '../../utils/recentlyViewed';

export function ProductDetailsPage() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((s) => s.auth);
  const wishlistProducts = useSelector((s) => s.wishlist.products);

  const [product, setProduct] = useState(null);
  const [distribution, setDistribution] = useState({});
  const [related, setRelated] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelectedImage(0);
    setQty(1);
    api
      .get(`/products/${slug}`)
      .then(async (res) => {
        if (!active) return;
        const p = res.data.data.product;
        setProduct(p);
        recordRecentlyViewed(p);
        setRecentlyViewed(getRecentlyViewed(p._id).slice(0, 4));
        setDistribution(res.data.data.ratingDistribution || {});
        if (p.variants?.length) {
          setSelectedVariant(p.variants.find((v) => v.stock > 0 && v.isActive !== false) || p.variants[0]);
        } else {
          setSelectedVariant(null);
        }
        const [relRes, revRes] = await Promise.all([
          api.get(`/products/${slug}/related`),
          api.get(`/products/${p._id}/reviews`),
        ]);
        if (!active) return;
        setRelated(relRes.data.data.products || []);
        setReviews(revRes.data.data.reviews || []);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="container-app py-10">
        <div className="grid gap-8 lg:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-app py-20 text-center">
        <h1 className="text-2xl font-bold text-navy">Product not found</h1>
        <p className="mt-2 text-sm text-muted">This product may have been archived or moved.</p>
        <Link to="/shop" className="btn-primary mt-6">
          Back to Shop
        </Link>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [{ url: '/images/cat-hardware.jpg', alt: product.name }];
  const activePrice = selectedVariant ? selectedVariant.pricePaise : product.pricePaise;
  const activeOriginal = selectedVariant ? selectedVariant.originalPricePaise : product.originalPricePaise;
  const activeSku = selectedVariant ? selectedVariant.sku : product.sku;
  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;
  const discount = calcDiscountPercent(activePrice, activeOriginal);
  const isWishlisted = wishlistProducts.some((p) => p._id === product._id);

  const handleAddToCart = async (goCheckout = false) => {
    const res = await dispatch(addToCart({ product, variant: selectedVariant, quantity: qty }));
    if (addToCart.fulfilled.match(res)) {
      if (goCheckout) {
        navigate('/checkout');
      } else {
        toast.success('Added to cart');
        dispatch(setCartDrawerOpen(true));
      }
    } else {
      toast.error(res.payload || 'Unable to add item');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await api.post(`/products/${product._id}/reviews`, reviewForm);
      toast.success(res.data.message);
      setReviewForm({ rating: 5, title: '', comment: '' });
      const revRes = await api.get(`/products/${product._id}/reviews`);
      setReviews(revRes.data.data.reviews || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not submit review.'));
    } finally {
      setSubmittingReview(false);
    }
  };

  const paintSpecEntries = Object.entries(product.paintSpecs || {}).filter(([, v]) => v);
  const elecSpecEntries = Object.entries(product.electricalSpecs || {}).filter(([, v]) => v);
  const genericSpecEntries = Object.entries(product.specifications || {}).filter(([, v]) => v);

  const labelize = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

  return (
    <div className="container-app py-8 sm:py-10">
      <SEOHead
        title={product.name}
        description={product.shortDescription || product.description.slice(0, 150)}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          sku: activeSku,
          brand: { '@type': 'Brand', name: product.brandId?.name || 'Paint & Power' },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: (activePrice / 100).toFixed(2),
            availability:
              activeStock > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
          },
        }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <Link to="/" className="hover:text-primary">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/shop" className="hover:text-primary">Shop</Link>
        {product.categoryId && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to={`/category/${product.categoryId.slug}`} className="hover:text-primary">
              {product.categoryId.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-medium text-navy">{product.name}</span>
      </nav>

      {/* Main Layout */}
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Gallery */}
        <div>
          <div className="group relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <motion.img
              key={images[selectedImage]?.url}
              initial={{ opacity: 0.4, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              src={images[selectedImage]?.url}
              alt={images[selectedImage]?.alt || product.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
            {discount > 0 && (
              <span className="absolute left-4 top-4 rounded-md bg-accent px-2.5 py-1 text-xs font-bold text-white shadow">
                {discount}% OFF
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    selectedImage === i ? 'border-primary' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img src={img.url} alt={img.alt || ''} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-primary">
              {product.brandId?.name}
            </span>
            <span className="font-mono text-slate-400">SKU: {activeSku}</span>
          </div>

          <h1 className="text-2xl font-bold leading-snug text-navy sm:text-3xl">{product.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <StarRating rating={product.averageRating} count={product.reviewCount} size="md" showValue />
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                activeStock > 0 ? 'bg-green-100 text-success' : 'bg-red-100 text-danger'
              }`}
            >
              {activeStock > 0 ? `In Stock (${activeStock})` : 'Out of Stock'}
            </span>
            {product.isDemo && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
                Demo Product
              </span>
            )}
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-navy">{formatINR(activePrice)}</span>
            {activeOriginal > activePrice && (
              <>
                <span className="text-lg text-slate-400 line-through">
                  {formatINR(activeOriginal)}
                </span>
                <span className="rounded-md bg-accent-100 px-2 py-0.5 text-xs font-bold text-accent-700">
                  Save {formatINR(activeOriginal - activePrice)}
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-muted">Inclusive of all applicable taxes (GST).</p>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.shortDescription}</p>

          {/* Variants */}
          {product.variants?.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Select Variant: <span className="text-navy">{selectedVariant?.label}</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const selected = selectedVariant?._id === v._id;
                  return (
                    <button
                      key={v._id}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(v);
                        setQty(1);
                      }}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        selected
                          ? 'border-primary bg-primary-50 text-primary-700 ring-1 ring-primary'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      } ${v.stock <= 0 ? 'opacity-50 line-through' : ''}`}
                    >
                      {v.attributes?.colorHex && (
                        <span
                          className="h-4 w-4 rounded-full border border-slate-300 shadow-inner"
                          style={{ backgroundColor: v.attributes.colorHex }}
                        />
                      )}
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-11 items-center rounded-lg border border-slate-300 bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
                aria-label="Decrease quantity"
                className="px-3 text-slate-600 hover:text-navy disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[2.5rem] text-center text-sm font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(activeStock || 1, q + 1))}
                disabled={qty >= activeStock}
                aria-label="Increase quantity"
                className="px-3 text-slate-600 hover:text-navy disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleAddToCart(false)}
              disabled={activeStock <= 0}
              className="btn-primary h-11 flex-1"
            >
              <ShoppingCart className="h-4 w-4" /> Add to Cart
            </button>

            <button
              type="button"
              onClick={() => handleAddToCart(true)}
              disabled={activeStock <= 0}
              className="btn-accent h-11 flex-1"
            >
              <Zap className="h-4 w-4" /> Buy Now
            </button>

            <button
              type="button"
              onClick={() => dispatch(toggleWishlist(product))}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              className={`flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                isWishlisted
                  ? 'border-red-200 bg-red-50 text-danger'
                  : 'border-slate-300 bg-white text-slate-600 hover:text-danger'
              }`}
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Delivery & trust */}
          <PinCodeChecker />

          <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-navy">Standard Delivery</p>
                <p className="text-muted">Free above ₹2,499</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-navy">7-Day Returns</p>
                <p className="text-muted">Unopened eligible items</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-navy">COD Available</p>
                <p className="text-muted">Pay on delivery</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Project Calculators */}
      {product.productType === 'paint' && (
        <div className="mt-8">
          <PaintCalculator
            product={product}
            selectedVariant={selectedVariant}
            onSelectQuantity={(recommendedQty) => {
              setQty(Math.min(activeStock || recommendedQty, recommendedQty));
              toast.success(`Quantity updated to ${recommendedQty} pack(s)`);
            }}
          />
        </div>
      )}
      {product.categoryId?.slug === 'electrical-wires' && (
        <div className="mt-8">
          <WireGaugeHelper />
        </div>
      )}

      {/* Tabs: Description, Specifications, Reviews */}
      <div className="mt-12">
        <div className="flex gap-6 border-b border-slate-200">
          {[
            ['description', 'Description'],
            ['specs', 'Technical Specifications'],
            ['reviews', `Reviews (${product.reviewCount})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`border-b-2 pb-3 text-sm font-semibold transition ${
                activeTab === key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted hover:text-navy'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="card mt-6 p-6">
          {activeTab === 'description' && (
            <div className="prose max-w-none text-sm leading-relaxed text-slate-700">
              <p>{product.description}</p>
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-100">
                  {[...paintSpecEntries, ...elecSpecEntries, ...genericSpecEntries].map(([k, v]) => (
                    <tr key={k}>
                      <th className="w-1/3 py-3 pr-4 text-left font-semibold text-slate-600">
                        {labelize(k)}
                      </th>
                      <td className="py-3 text-navy">
                        {k === 'colorHex' ? (
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-4 w-4 rounded-full border border-slate-300"
                              style={{ backgroundColor: v }}
                            />
                            {v}
                          </span>
                        ) : (
                          v
                        )}
                      </td>
                    </tr>
                  ))}
                  {[...paintSpecEntries, ...elecSpecEntries, ...genericSpecEntries].length === 0 && (
                    <tr>
                      <td className="py-4 text-muted">Standard manufacturer specifications apply.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
              <div>
                <div className="mb-4 text-center">
                  <div className="text-4xl font-extrabold text-navy">
                    {product.averageRating > 0 ? product.averageRating.toFixed(1) : '—'}
                  </div>
                  <StarRating rating={product.averageRating} size="md" />
                  <p className="mt-1 text-xs text-muted">
                    {product.reviewCount} verified review(s)
                  </p>
                </div>
                <div className="space-y-1.5">
                  {[5, 4, 3, 2, 1].map((stars) => {
                    const count = distribution[stars] || 0;
                    const pct = product.reviewCount ? Math.round((count / product.reviewCount) * 100) : 0;
                    return (
                      <div key={stars} className="flex items-center gap-2 text-xs">
                        <span className="w-6 text-right font-medium">{stars}★</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-6 text-muted">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                {isAuthenticated ? (
                  <form onSubmit={handleSubmitReview} className="mb-8 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <h3 className="mb-3 text-sm font-bold text-navy">Write a Verified Review</h3>
                    <div className="mb-3 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setReviewForm((f) => ({ ...f, rating: n }))}
                          aria-label={`Rate ${n} stars`}
                        >
                          <Star
                            className={`h-6 w-6 ${
                              n <= reviewForm.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Review title (optional)"
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                      className="input-field mb-2.5"
                    />
                    <textarea
                      rows={3}
                      required
                      placeholder="Share your experience (available after order delivery)..."
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                      className="input-field mb-3"
                    />
                    <button type="submit" disabled={submittingReview} className="btn-primary py-2 text-xs">
                      {submittingReview ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </form>
                ) : (
                  <p className="mb-6 text-sm text-muted">
                    <Link to="/login" className="font-semibold text-primary hover:underline">
                      Sign in
                    </Link>{' '}
                    to submit a verified purchase review.
                  </p>
                )}

                {reviews.length === 0 ? (
                  <p className="text-sm text-muted">
                    No customer reviews yet. Be the first verified buyer to review this product.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((rev) => (
                      <article key={rev._id} className="border-b border-slate-100 pb-4 last:border-0">
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <StarRating rating={rev.rating} />
                            {rev.isVerifiedPurchase && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Verified Purchase
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-muted">{formatDate(rev.createdAt)}</span>
                        </div>
                        {rev.title && <h4 className="text-sm font-semibold text-navy">{rev.title}</h4>}
                        <p className="mt-1 text-sm text-slate-600">{rev.comment}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          — {rev.userId?.firstName} {rev.userId?.lastName}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-6 text-xl font-bold text-navy sm:text-2xl">Related Products</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mt-12 pb-20 lg:pb-0">
          <h2 className="mb-6 text-xl font-bold text-navy sm:text-2xl">Recently Viewed</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {recentlyViewed.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Add-to-Cart Bar */}
      <div className="fixed bottom-[53px] left-0 right-0 z-20 flex items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-md lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-muted">{product.name}</p>
          <p className="text-base font-extrabold text-navy">{formatINR(activePrice)}</p>
        </div>
        <button
          type="button"
          onClick={() => handleAddToCart(false)}
          disabled={activeStock <= 0}
          className="btn-primary shrink-0 px-4 py-2.5 text-xs"
        >
          <ShoppingCart className="h-4 w-4" /> {activeStock > 0 ? 'Add to Cart' : 'Out of Stock'}
        </button>
      </div>
    </div>
  );
}
