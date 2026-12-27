import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CreditCard,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Truck,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { fetchCart } from '../../store/cartSlice';
import { formatINR } from '../../utils/format';
import { SEOHead } from '../../components/common/SEOHead';

const STEPS = [
  { id: 1, label: 'Customer', icon: User },
  { id: 2, label: 'Address', icon: MapPin },
  { id: 3, label: 'Delivery', icon: Truck },
  { id: 4, label: 'Payment', icon: CreditCard },
  { id: 5, label: 'Review', icon: Package },
];

const EMPTY_ADDR = {
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  landmark: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: true,
};

export function CheckoutPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const cart = useSelector((s) => s.cart);
  const settings = useSelector((s) => s.ui.settings);

  const [step, setStep] = useState(1);
  const [customerInfo, setCustomerInfo] = useState({
    name: user ? `${user.firstName} ${user.lastName}`.trim() : '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    ...EMPTY_ADDR,
    fullName: user ? `${user.firstName} ${user.lastName}`.trim() : '',
    phone: user?.phone || '',
  });
  const [deliveryMethod, setDeliveryMethod] = useState('Standard Delivery');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `ord-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  useEffect(() => {
    dispatch(fetchCart());
    api
      .get('/users/addresses')
      .then((res) => {
        const list = res.data.data.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def._id);
        else setShowNewAddr(true);
      })
      .catch(() => {});
  }, [dispatch]);

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/users/addresses', newAddr);
      const saved = res.data.data.address;
      setAddresses((prev) => [saved, ...prev.map((a) => (saved.isDefault ? { ...a, isDefault: false } : a))]);
      setSelectedAddressId(saved._id);
      setShowNewAddr(false);
      toast.success('Address saved');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Please check address details (valid Indian PIN & mobile).'));
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error('Please select or add a shipping address.');
      setStep(2);
      return;
    }
    setPlacing(true);
    try {
      const res = await api.post('/orders', {
        addressId: selectedAddressId,
        customerInfo,
        deliveryMethod,
        paymentMethod,
        notes,
        idempotencyKey,
      });
      const order = res.data.data.order;
      await dispatch(fetchCart());
      toast.success('Order placed successfully!');
      navigate(`/order-success/${order._id}`, { replace: true, state: { order } });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not place order.'));
    } finally {
      setPlacing(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="container-app py-16 text-center">
        <SEOHead title="Checkout" noIndex />
        <h1 className="text-2xl font-bold text-navy">Your cart is empty</h1>
        <p className="mt-2 text-sm text-muted">Add items to your cart before proceeding to checkout.</p>
        <Link to="/shop" className="btn-primary mt-6">
          Browse Shop
        </Link>
      </div>
    );
  }

  const selectedAddress = addresses.find((a) => a._id === selectedAddressId);

  return (
    <div className="container-app py-8 sm:py-10">
      <SEOHead title="Checkout" noIndex />
      <h1 className="mb-6 text-2xl font-bold text-navy sm:text-3xl">Secure Checkout</h1>

      {/* Progress Stepper */}
      <ol className="mb-8 flex items-center justify-between overflow-x-auto pb-2">
        {STEPS.map((s, idx) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <li key={s.id} className="flex flex-1 items-center">
              <button
                type="button"
                onClick={() => done && setStep(s.id)}
                className="flex shrink-0 flex-col items-center gap-1.5 text-xs font-semibold"
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
                    done
                      ? 'border-success bg-success text-white'
                      : active
                        ? 'border-primary bg-primary text-white'
                        : 'border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </span>
                <span className={active ? 'text-primary' : done ? 'text-success' : 'text-muted'}>
                  {s.label}
                </span>
              </button>
              {idx < STEPS.length - 1 && (
                <div className={`mx-2 h-0.5 flex-1 ${step > s.id ? 'bg-success' : 'bg-slate-200'}`} />
              )}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="card p-5 sm:p-7">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                <h2 className="mb-4 text-lg font-bold text-navy">Step 1: Customer Information</h2>
                <div className="space-y-4">
                  <div>
                    <label className="label-text">Full Name</label>
                    <input className="input-field" value={customerInfo.name} onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })} />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Email</label>
                      <input type="email" className="input-field" value={customerInfo.email} onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })} />
                    </div>
                    <div>
                      <label className="label-text">Mobile Number</label>
                      <input className="input-field" value={customerInfo.phone} onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })} />
                    </div>
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!customerInfo.name || !customerInfo.email || !customerInfo.phone) {
                          toast.error('Please fill all contact details.');
                          return;
                        }
                        setStep(2);
                      }}
                      className="btn-primary"
                    >
                      Continue to Shipping Address
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-navy">Step 2: Shipping Address</h2>
                  <button
                    type="button"
                    onClick={() => setShowNewAddr((s) => !s)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add New
                  </button>
                </div>

                {addresses.length > 0 && !showNewAddr && (
                  <div className="mb-5 space-y-3">
                    {addresses.map((addr) => (
                      <label
                        key={addr._id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                          selectedAddressId === addr._id
                            ? 'border-primary bg-primary-50/50 ring-1 ring-primary'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddressId === addr._id}
                          onChange={() => setSelectedAddressId(addr._id)}
                          className="mt-1 text-primary"
                        />
                        <div className="text-sm">
                          <p className="font-semibold text-navy">
                            {addr.fullName} {addr.isDefault && <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">DEFAULT</span>}
                          </p>
                          <p className="text-slate-600">
                            {addr.addressLine1}
                            {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                            {addr.landmark ? ` (Near ${addr.landmark})` : ''}
                          </p>
                          <p className="text-slate-600">
                            {addr.city}, {addr.state} - {addr.postalCode}
                          </p>
                          <p className="text-xs text-muted">Phone: {addr.phone}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {showNewAddr && (
                  <form onSubmit={handleSaveNewAddress} className="mb-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input required placeholder="Full Name" className="input-field" value={newAddr.fullName} onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })} />
                      <input required placeholder="10-digit Indian Mobile" className="input-field" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} />
                    </div>
                    <input required placeholder="Address Line 1 (Flat / House / Street)" className="input-field" value={newAddr.addressLine1} onChange={(e) => setNewAddr({ ...newAddr, addressLine1: e.target.value })} />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input placeholder="Address Line 2 (Area / Colony)" className="input-field" value={newAddr.addressLine2} onChange={(e) => setNewAddr({ ...newAddr, addressLine2: e.target.value })} />
                      <input placeholder="Landmark (optional)" className="input-field" value={newAddr.landmark} onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })} />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input required placeholder="City" className="input-field" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
                      <input required placeholder="State" className="input-field" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} />
                      <input required placeholder="6-digit PIN" className="input-field" value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} />
                    </div>
                    <div className="flex gap-2">
                      <button type="submit" className="btn-primary py-2 text-xs">Save Address</button>
                      {addresses.length > 0 && (
                        <button type="button" onClick={() => setShowNewAddr(false)} className="btn-secondary py-2 text-xs">Cancel</button>
                      )}
                    </div>
                  </form>
                )}

                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="btn-secondary">Back</button>
                  <button
                    type="button"
                    disabled={!selectedAddressId}
                    onClick={() => setStep(3)}
                    className="btn-primary"
                  >
                    Continue to Delivery
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                <h2 className="mb-4 text-lg font-bold text-navy">Step 3: Delivery Method</h2>
                <label className="mb-5 flex cursor-pointer items-center justify-between rounded-xl border border-primary bg-primary-50/50 p-4">
                  <div className="flex items-center gap-3">
                    <input type="radio" checked={deliveryMethod === 'Standard Delivery'} onChange={() => setDeliveryMethod('Standard Delivery')} />
                    <div>
                      <p className="text-sm font-bold text-navy">Standard Delivery (3–6 business days)</p>
                      <p className="text-xs text-muted">Free on orders above {formatINR(cart.freeShippingThresholdPaise)}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-navy">
                    {cart.shippingChargePaise === 0 ? 'FREE' : formatINR(cart.shippingChargePaise)}
                  </span>
                </label>
                <div className="mb-5">
                  <label className="label-text">Delivery Instructions (optional)</label>
                  <textarea rows={2} className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Gate code, call before delivery, etc." />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(2)} className="btn-secondary">Back</button>
                  <button type="button" onClick={() => setStep(4)} className="btn-primary">Continue to Payment</button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="s4" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                <h2 className="mb-4 text-lg font-bold text-navy">Step 4: Payment Method</h2>
                <div className="mb-5 space-y-3">
                  <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${paymentMethod === 'COD' ? 'border-primary bg-primary-50/50 ring-1 ring-primary' : 'border-slate-200'}`}>
                    <input type="radio" name="payment" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="mt-1" />
                    <div>
                      <p className="text-sm font-bold text-navy">Cash on Delivery (COD)</p>
                      <p className="text-xs text-muted">Pay in cash or UPI when your order arrives at your doorstep.</p>
                    </div>
                  </label>

                  <label className={`flex items-start gap-3 rounded-xl border p-4 ${!settings?.razorpayEnabled ? 'cursor-not-allowed bg-slate-50 opacity-60' : 'cursor-pointer'}`}>
                    <input type="radio" name="payment" disabled={!settings?.razorpayEnabled} checked={paymentMethod === 'RAZORPAY'} onChange={() => setPaymentMethod('RAZORPAY')} className="mt-1" />
                    <div>
                      <p className="text-sm font-bold text-navy">
                        Online Payment (Razorpay Test Mode)
                        {!settings?.razorpayEnabled && (
                          <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            Not configured
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted">
                        {settings?.razorpayEnabled
                          ? 'Cards, UPI, Netbanking verified securely on the server.'
                          : 'Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment to enable test payments.'}
                      </p>
                    </div>
                  </label>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(3)} className="btn-secondary">Back</button>
                  <button type="button" onClick={() => setStep(5)} className="btn-primary">Review Order</button>
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div key="s5" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                <h2 className="mb-4 text-lg font-bold text-navy">Step 5: Review &amp; Confirm</h2>
                <div className="mb-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                    <p className="mb-1 font-bold uppercase text-slate-500">Shipping To</p>
                    {selectedAddress && (
                      <>
                        <p className="font-semibold text-navy">{selectedAddress.fullName}</p>
                        <p>{selectedAddress.addressLine1}</p>
                        <p>{selectedAddress.city}, {selectedAddress.state} - {selectedAddress.postalCode}</p>
                        <p>{selectedAddress.phone}</p>
                      </>
                    )}
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                    <p className="mb-1 font-bold uppercase text-slate-500">Payment &amp; Delivery</p>
                    <p className="font-semibold text-navy">{paymentMethod === 'COD' ? 'Cash on Delivery' : 'Razorpay Online'}</p>
                    <p>{deliveryMethod}</p>
                    <p className="mt-1 text-muted">{customerInfo.email}</p>
                  </div>
                </div>
                <div className="mb-5 divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {cart.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                      <div className="flex min-w-0 items-center gap-3">
                        <img src={item.image} alt={item.name} className="h-12 w-12 rounded-lg object-cover bg-slate-100" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-navy">{item.name}</p>
                          <p className="text-xs text-muted">Qty: {item.quantity} {item.variantLabel ? `• ${item.variantLabel}` : ''}</p>
                        </div>
                      </div>
                      <span className="shrink-0 font-bold text-navy">{formatINR(item.lineTotalPaise)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(4)} className="btn-secondary" disabled={placing}>Back</button>
                  <button type="button" onClick={handlePlaceOrder} disabled={placing} className="btn-accent flex-1 py-3">
                    {placing ? 'Placing Order...' : `Place Order • ${formatINR(cart.totalPaise)}`}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sticky Order Summary */}
        <aside className="card h-fit p-5">
          <h3 className="mb-4 text-base font-bold text-navy">Order Summary ({cart.itemCount} items)</h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold text-navy">{formatINR(cart.subtotalPaise)}</dd>
            </div>
            {cart.discountPaise > 0 && (
              <div className="flex justify-between text-success">
                <dt>Coupon ({cart.appliedCoupon?.code})</dt>
                <dd>-{formatINR(cart.discountPaise)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Shipping</dt>
              <dd className="font-semibold text-navy">
                {cart.shippingChargePaise === 0 ? 'FREE' : formatINR(cart.shippingChargePaise)}
              </dd>
            </div>
            <div className="flex justify-between text-xs text-muted">
              <dt>GST (included)</dt>
              <dd>{formatINR(cart.taxPaise)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-navy">
              <dt>Payable Amount</dt>
              <dd>{formatINR(cart.totalPaise)}</dd>
            </div>
          </dl>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
            <ShieldCheck className="h-4 w-4 text-success" /> Totals verified strictly on server.
          </p>
        </aside>
      </div>
    </div>
  );
}

export function OrderSuccessPage() {
  const [order, setOrder] = useState(null);
  const pathParts = window.location.pathname.split('/');
  const orderId = pathParts[pathParts.length - 1];

  useEffect(() => {
    api
      .get(`/orders/${orderId}`)
      .then((res) => setOrder(res.data.data.order))
      .catch(() => {});
  }, [orderId]);

  return (
    <div className="container-app max-w-2xl py-14 text-center">
      <SEOHead title="Order Confirmed" noIndex />
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-success"
      >
        <Check className="h-9 w-9" />
      </motion.div>
      <h1 className="text-3xl font-extrabold text-navy">Thank You for Your Order!</h1>
      {order && (
        <p className="mt-2 text-sm text-muted">
          Order Number: <strong className="font-mono text-navy">{order.orderNumber}</strong>
        </p>
      )}
      {order && (
        <div className="card mt-6 p-6 text-left text-sm">
          <div className="mb-3 flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-3">
            <span>Status: <strong className="text-primary">{order.orderStatus}</strong></span>
            <span>Total: <strong className="text-navy">{formatINR(order.totalPaise)}</strong></span>
          </div>
          <p className="text-slate-600">
            Delivering to: <strong>{order.shippingAddress?.fullName}</strong>,{' '}
            {order.shippingAddress?.addressLine1}, {order.shippingAddress?.city} -{' '}
            {order.shippingAddress?.postalCode}
          </p>
          <p className="mt-2 text-xs text-muted">
            Payment Method: {order.paymentMethod} ({order.paymentStatus})
          </p>
        </div>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to={`/account/orders/${orderId}`} className="btn-primary">
          View Order Details
        </Link>
        <Link to="/shop" className="btn-secondary">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
