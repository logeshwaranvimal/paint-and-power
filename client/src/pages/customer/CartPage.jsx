import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  applyCartCoupon,
  clearCartAll,
  removeCartCoupon,
  removeFromCart,
  updateCartQty,
} from '../../store/cartSlice';
import { formatINR } from '../../utils/format';
import { SEOHead } from '../../components/common/SEOHead';
import { EmptyState } from '../../components/common/UIComponents';
import { ConfirmDialog } from '../../components/common/Modal';

export function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cart = useSelector((s) => s.cart);
  const { isAuthenticated } = useSelector((s) => s.auth);
  const [couponInput, setCouponInput] = useState('');
  const [clearConfirm, setClearConfirm] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please sign in to apply coupon codes.');
      navigate('/login', { state: { from: '/cart' } });
      return;
    }
    const res = await dispatch(applyCartCoupon(couponInput.trim()));
    if (applyCartCoupon.fulfilled.match(res)) {
      toast.success('Coupon applied!');
      setCouponInput('');
    } else {
      toast.error(res.payload || 'Coupon could not be applied');
    }
  };

  const handleQty = async (item, nextQty) => {
    const res = await dispatch(updateCartQty({ itemId: item.id, quantity: nextQty }));
    if (updateCartQty.rejected.match(res)) {
      toast.error(res.payload || 'Cannot update quantity');
    }
  };

  return (
    <div className="container-app py-8 sm:py-12">
      <SEOHead title="Shopping Cart" noIndex />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">
          Shopping Cart ({cart.itemCount})
        </h1>
        {cart.items.length > 0 && (
          <button
            type="button"
            onClick={() => setClearConfirm(true)}
            className="text-sm font-medium text-danger hover:underline"
          >
            Clear Cart
          </button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping cart is empty"
          description="Discover quality paints, copper wires, fans, lighting, and power tools."
          action={
            <Link to="/shop" className="btn-primary">
              Start Shopping <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            {cart.items.map((item) => (
              <div key={item.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <Link
                  to={`/product/${item.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100"
                >
                  <img
                    src={item.image || '/images/cat-hardware.jpg'}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-primary">{item.brandName}</p>
                  <Link
                    to={`/product/${item.slug}`}
                    className="text-base font-semibold text-navy hover:text-primary"
                  >
                    {item.name}
                  </Link>
                  {item.variantLabel && (
                    <p className="text-xs text-muted">Variant: {item.variantLabel}</p>
                  )}
                  <p className="mt-1 text-xs text-slate-400">SKU: {item.sku}</p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-bold text-navy">{formatINR(item.unitPricePaise)}</span>
                    {item.originalUnitPricePaise > item.unitPricePaise && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatINR(item.originalUnitPricePaise)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                    <button
                      type="button"
                      onClick={() => handleQty(item, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      aria-label="Decrease quantity"
                      className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[2.25rem] text-center text-sm font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQty(item, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      aria-label="Increase quantity"
                      className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-navy">
                      {formatINR(item.lineTotalPaise)}
                    </span>
                    <button
                      type="button"
                      onClick={() => dispatch(removeFromCart(item.id))}
                      aria-label="Remove item"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              ← Continue Shopping
            </Link>
          </div>

          {/* Summary */}
          <aside className="card h-fit p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-bold text-navy">Order Summary</h2>

            {/* Coupon */}
            {cart.appliedCoupon ? (
              <div className="mb-4 flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-3 py-2.5 text-sm">
                <div className="flex items-center gap-2 text-success">
                  <Tag className="h-4 w-4" />
                  <span className="font-semibold">{cart.appliedCoupon.code}</span>
                  <span>(-{formatINR(cart.discountPaise)})</span>
                </div>
                <button
                  type="button"
                  onClick={() => dispatch(removeCartCoupon())}
                  aria-label="Remove coupon"
                  className="text-slate-500 hover:text-danger"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="mb-4">
                <label className="label-text text-xs">Have a coupon code?</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="WELCOME10"
                    className="input-field py-2 text-xs uppercase"
                  />
                  <button type="submit" className="btn-secondary shrink-0 px-3 py-2 text-xs">
                    Apply
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-muted">
                  Try <strong>WELCOME10</strong>, <strong>PAINT15</strong>, or <strong>POWER500</strong>
                </p>
              </form>
            )}

            <dl className="space-y-2.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-semibold text-navy">{formatINR(cart.subtotalPaise)}</dd>
              </div>
              {cart.discountPaise > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Coupon Discount</dt>
                  <dd className="font-semibold">-{formatINR(cart.discountPaise)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Estimated Shipping</dt>
                <dd className="font-semibold text-navy">
                  {cart.shippingChargePaise === 0 ? (
                    <span className="text-success">FREE</span>
                  ) : (
                    formatINR(cart.shippingChargePaise)
                  )}
                </dd>
              </div>
              <div className="flex justify-between text-xs text-muted">
                <dt>Estimated GST (included)</dt>
                <dd>{formatINR(cart.taxPaise)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-navy">
                <dt>Total</dt>
                <dd>{formatINR(cart.totalPaise)}</dd>
              </div>
            </dl>

            <div className="mt-4 flex items-center gap-2 rounded-lg bg-primary-50 px-3 py-2 text-xs text-primary-800">
              <Truck className="h-4 w-4 shrink-0" />
              <span>Free delivery on orders above {formatINR(cart.freeShippingThresholdPaise)}</span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="btn-primary mt-5 w-full py-3"
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </button>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={clearConfirm}
        title="Clear Cart"
        message="Are you sure you want to remove all items from your shopping cart?"
        confirmLabel="Clear Cart"
        danger
        onCancel={() => setClearConfirm(false)}
        onConfirm={async () => {
          await dispatch(clearCartAll());
          setClearConfirm(false);
          toast.success('Cart cleared');
        }}
      />
    </div>
  );
}
