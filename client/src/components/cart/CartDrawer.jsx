import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { drawerSlideRight } from '../../animations/variants';
import { api } from '../../services/api';
import { removeFromCart, updateCartQty } from '../../store/cartSlice';
import { setCartDrawerOpen } from '../../store/uiSlice';
import { formatINR, getPrimaryImage } from '../../utils/format';

export function CartDrawer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const open = useSelector((s) => s.ui.cartDrawerOpen);
  const cart = useSelector((s) => s.cart);
  const [recommended, setRecommended] = useState([]);

  useEffect(() => {
    if (open && cart.items.length === 0 && recommended.length === 0) {
      api
        .get('/products', { params: { sort: 'best_selling', limit: 3 } })
        .then((res) => setRecommended(res.data.data.products || []))
        .catch(() => {});
    }
  }, [open, cart.items.length, recommended.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') dispatch(setCartDrawerOpen(false));
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, dispatch]);

  const close = () => dispatch(setCartDrawerOpen(false));
  const remainingForFreeShip = Math.max(
    0,
    (cart.freeShippingThresholdPaise || 249900) - (cart.subtotalPaise - cart.discountPaise)
  );
  const freeShipPercent = Math.min(
    100,
    Math.round(
      ((cart.subtotalPaise - cart.discountPaise) / (cart.freeShippingThresholdPaise || 249900)) * 100
    )
  );

  const handleQty = async (item, nextQty) => {
    if (nextQty < 1) return;
    const res = await dispatch(updateCartQty({ itemId: item.id, quantity: nextQty }));
    if (updateCartQty.rejected.match(res)) {
      toast.error(res.payload || 'Cannot update quantity');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="fixed inset-0 bg-navy/60 backdrop-blur-sm"
          />
          <motion.aside
            variants={drawerSlideRight}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-primary" />
                <h2 className="text-base font-bold text-navy">Your Cart ({cart.itemCount})</h2>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close cart drawer"
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-navy"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free shipping indicator */}
            {cart.items.length > 0 && (
              <div className="border-b border-slate-100 bg-primary-50/70 px-5 py-3">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-navy">
                  <Truck className="h-4 w-4 text-primary" />
                  {remainingForFreeShip === 0 ? (
                    <span className="text-success">You unlocked FREE delivery!</span>
                  ) : (
                    <span>
                      Add <strong>{formatINR(remainingForFreeShip)}</strong> more for FREE delivery
                    </span>
                  )}
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${freeShipPercent}%` }}
                    className={`h-full rounded-full ${remainingForFreeShip === 0 ? 'bg-success' : 'bg-primary'}`}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4" aria-live="polite">
              {cart.items.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex h-full flex-col items-center justify-center text-center"
                >
                  <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <ShoppingBag className="h-10 w-10" />
                  </div>
                  <h3 className="mb-1 text-lg font-semibold text-navy">Your cart is empty</h3>
                  <p className="mb-6 max-w-xs text-sm text-muted">
                    Explore paints, electrical supplies, and tools to get started.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      navigate('/shop');
                    }}
                    className="btn-primary"
                  >
                    Browse Products
                  </button>
                  {recommended.length > 0 && (
                    <div className="mt-8 w-full border-t border-slate-100 pt-5 text-left">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Popular Picks
                      </p>
                      <div className="space-y-2">
                        {recommended.map((p) => (
                          <Link
                            key={p._id}
                            to={`/product/${p.slug}`}
                            onClick={close}
                            className="flex items-center gap-3 rounded-lg border border-slate-100 p-2 transition hover:border-primary/40 hover:bg-slate-50"
                          >
                            <img src={getPrimaryImage(p)} alt="" className="h-11 w-11 shrink-0 rounded-md bg-slate-100 object-cover" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-navy">{p.name}</p>
                              <p className="text-xs font-bold text-primary">{formatINR(p.pricePaise)}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <ul className="space-y-3">
                  <AnimatePresence initial={false}>
                    {cart.items.map((item) => (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20, height: 0 }}
                        className="flex gap-3 rounded-xl border border-slate-200 p-3"
                      >
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={close}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100"
                        >
                          <img
                            src={item.image || '/images/cat-hardware.jpg'}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                to={`/product/${item.slug}`}
                                onClick={close}
                                className="line-clamp-2 text-sm font-semibold text-navy hover:text-primary"
                              >
                                {item.name}
                              </Link>
                              {item.variantLabel && (
                                <p className="text-xs text-muted">{item.variantLabel}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => dispatch(removeFromCart(item.id))}
                              aria-label={`Remove ${item.name}`}
                              className="rounded p-1 text-slate-400 transition hover:bg-red-50 hover:text-danger"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-lg border border-slate-200">
                              <button
                                type="button"
                                onClick={() => handleQty(item, item.quantity - 1)}
                                disabled={item.quantity <= 1}
                                aria-label="Decrease quantity"
                                className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[2rem] text-center text-xs font-semibold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleQty(item, item.quantity + 1)}
                                disabled={item.quantity >= item.stock}
                                aria-label="Increase quantity"
                                className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="text-sm font-bold text-navy">
                              {formatINR(item.lineTotalPaise)}
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer */}
            {cart.items.length > 0 && (
              <div className="border-t border-slate-200 bg-slate-50 px-5 py-4">
                <div className="mb-1 flex justify-between text-sm text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-navy">{formatINR(cart.subtotalPaise)}</span>
                </div>
                {cart.discountPaise > 0 && (
                  <div className="mb-1 flex justify-between text-sm text-success">
                    <span>Discount</span>
                    <span>-{formatINR(cart.discountPaise)}</span>
                  </div>
                )}
                <div className="mb-3 flex justify-between text-sm text-slate-600">
                  <span>Shipping</span>
                  <span className="font-medium">
                    {cart.shippingChargePaise === 0 ? 'FREE' : formatINR(cart.shippingChargePaise)}
                  </span>
                </div>
                <div className="mb-4 flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-navy">
                  <span>Estimated Total</span>
                  <span>{formatINR(cart.totalPaise)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      navigate('/cart');
                    }}
                    className="btn-secondary py-2.5"
                  >
                    View Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      navigate('/checkout');
                    }}
                    className="btn-primary py-2.5"
                  >
                    Checkout <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
