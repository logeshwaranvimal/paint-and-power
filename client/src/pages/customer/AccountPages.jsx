import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Download,
  Heart,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Package,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { logoutUser, setUser } from '../../store/authSlice';
import { resetCartState, hydrateGuestCart } from '../../store/cartSlice';
import { clearWishlistLocal, fetchWishlist } from '../../store/wishlistSlice';
import {
  formatDate,
  formatDateTime,
  formatINR,
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
} from '../../utils/format';
import { SEOHead } from '../../components/common/SEOHead';
import { ConfirmDialog } from '../../components/common/Modal';

export function AccountLayout() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(resetCartState());
    dispatch(hydrateGuestCart());
    dispatch(clearWishlistLocal());
    dispatch(fetchWishlist());
    navigate('/');
  };

  const links = [
    { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/account/profile', label: 'Profile', icon: User },
    { to: '/account/addresses', label: 'Saved Addresses', icon: MapPin },
    { to: '/account/orders', label: 'Order History', icon: Package },
    { to: '/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/account/security', label: 'Security', icon: Lock },
  ];

  return (
    <div className="container-app py-8 sm:py-10">
      <SEOHead title="My Account" noIndex />
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="card h-fit p-4">
          <div className="mb-4 border-b border-slate-100 pb-4">
            <p className="text-sm font-bold text-navy">{user?.firstName} {user?.lastName}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <nav className="space-y-1">
            {links.map((l) => {
              const Icon = l.icon;
              return (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive ? 'bg-primary-50 text-primary' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" /> {l.label}
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-danger hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </nav>
        </aside>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export function AccountOverviewPage() {
  const { user } = useSelector((s) => s.auth);
  const wishlistCount = useSelector((s) => s.wishlist.products.length);
  const [orders, setOrders] = useState([]);
  const [addressCount, setAddressCount] = useState(0);

  useEffect(() => {
    api.get('/orders?limit=5').then((r) => setOrders(r.data.data.orders || [])).catch(() => {});
    api.get('/users/addresses').then((r) => setAddressCount((r.data.data.addresses || []).length)).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Hello, {user?.firstName}!</h1>
        <p className="text-sm text-muted">Manage your orders, saved addresses, and account security.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-muted">Recent Orders</p>
          <p className="mt-1 text-3xl font-extrabold text-navy">{orders.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-muted">Saved Addresses</p>
          <p className="mt-1 text-3xl font-extrabold text-navy">{addressCount}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-muted">Wishlist Items</p>
          <p className="mt-1 text-3xl font-extrabold text-navy">{wishlistCount}</p>
        </div>
      </div>
      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-navy">Recent Orders</h2>
          <Link to="/account/orders" className="text-xs font-semibold text-primary hover:underline">View All</Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-muted">No orders yet. <Link to="/shop" className="text-primary underline">Start shopping</Link>.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {orders.map((o) => (
              <Link key={o._id} to={`/account/orders/${o._id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-slate-50">
                <div>
                  <p className="font-mono font-semibold text-navy">{o.orderNumber}</p>
                  <p className="text-xs text-muted">{formatDate(o.createdAt)} • {o.items?.length} item(s)</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getOrderStatusBadgeClass(o.orderStatus)}`}>
                    {o.orderStatus}
                  </span>
                  <span className="font-bold text-navy">{formatINR(o.totalPaise)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AccountProfilePage() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch('/users/profile', form);
      dispatch(setUser(res.data.data.user));
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card max-w-xl p-6">
      <h1 className="mb-5 text-xl font-bold text-navy">Personal Information</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">First Name</label>
            <input required className="input-field" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </div>
          <div>
            <label className="label-text">Last Name</label>
            <input required className="input-field" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label-text">Email (read-only)</label>
          <input disabled className="input-field" value={user?.email || ''} />
        </div>
        <div>
          <label className="label-text">Mobile Number</label>
          <input required className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}

export function AccountAddressesPage() {
  const [addresses, setAddresses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    fullName: '', phone: '', addressLine1: '', addressLine2: '', landmark: '', city: '', state: '', postalCode: '', isDefault: false,
  });

  const load = () =>
    api.get('/users/addresses').then((r) => setAddresses(r.data.data.addresses || [])).catch(() => {});

  useEffect(() => { load(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users/addresses', form);
      toast.success('Address saved');
      setShowForm(false);
      setForm({ fullName: '', phone: '', addressLine1: '', addressLine2: '', landmark: '', city: '', state: '', postalCode: '', isDefault: false });
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/users/addresses/${id}`);
      toast.success('Address deleted');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const setDefault = async (id) => {
    await api.patch(`/users/addresses/${id}`, { isDefault: true });
    toast.success('Default address updated');
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-navy">Saved Addresses</h1>
        <button type="button" onClick={() => setShowForm((s) => !s)} className="btn-primary py-2 text-xs">
          <Plus className="h-4 w-4" /> Add Address
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="card space-y-3 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <input required placeholder="Full Name" className="input-field" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <input required placeholder="Mobile Number" className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <input required placeholder="Address Line 1" className="input-field" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <input placeholder="Address Line 2" className="input-field" value={form.addressLine2} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} />
            <input placeholder="Landmark" className="input-field" value={form.landmark} onChange={(e) => setForm({ ...form, landmark: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input required placeholder="City" className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <input required placeholder="State" className="input-field" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            <input required placeholder="PIN Code" className="input-field" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
            Set as default address
          </label>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary py-2 text-xs">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary py-2 text-xs">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {addresses.map((a) => (
          <div key={a._id} className="card p-5 text-sm">
            <div className="mb-2 flex items-start justify-between">
              <p className="font-bold text-navy">{a.fullName}</p>
              {a.isDefault && <span className="rounded bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary">Default</span>}
            </div>
            <p className="text-slate-600">{a.addressLine1}{a.addressLine2 ? `, ${a.addressLine2}` : ''}</p>
            <p className="text-slate-600">{a.city}, {a.state} - {a.postalCode}</p>
            <p className="mt-1 text-xs text-muted">Phone: {a.phone}</p>
            <div className="mt-4 flex items-center gap-3">
              {!a.isDefault && (
                <button type="button" onClick={() => setDefault(a._id)} className="text-xs font-semibold text-primary hover:underline">
                  Set Default
                </button>
              )}
              <button type="button" onClick={() => handleDelete(a._id)} className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline">
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AccountOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/orders').then((r) => setOrders(r.data.data.orders || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="card p-8 text-center text-sm text-muted">Loading orders...</div>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-navy">Order History</h1>
      {orders.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">
          You have not placed any orders yet. <Link to="/shop" className="font-semibold text-primary underline">Shop Now</Link>
        </div>
      ) : (
        orders.map((order) => (
          <Link key={order._id} to={`/account/orders/${order._id}`} className="card block p-5 transition hover:border-primary">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-sm font-bold text-navy">{order.orderNumber}</p>
                <p className="text-xs text-muted">Placed on {formatDate(order.createdAt)} • {order.items?.length} item(s)</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getOrderStatusBadgeClass(order.orderStatus)}`}>
                  {order.orderStatus}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPaymentStatusBadgeClass(order.paymentStatus)}`}>
                  {order.paymentMethod}: {order.paymentStatus}
                </span>
                <span className="text-base font-extrabold text-navy">{formatINR(order.totalPaise)}</span>
              </div>
            </div>
          </Link>
        ))
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);

  const load = () =>
    api.get(`/orders/${orderId}`).then((r) => setOrder(r.data.data.order)).finally(() => setLoading(false));

  useEffect(() => {
    setLoading(true);
    api
      .get(`/orders/${orderId}`)
      .then((r) => setOrder(r.data.data.order))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <div className="card p-8 text-center text-sm text-muted">Loading order details...</div>;
  if (!order) return <div className="card p-8 text-center text-sm text-danger">Order not found.</div>;

  const canCancel = ['Pending', 'Confirmed', 'Processing'].includes(order.orderStatus);

  const handleCancel = async () => {
    try {
      await api.post(`/orders/${order._id}/cancel`, { reason: 'Cancelled by customer from account.' });
      toast.success('Order cancelled and stock restored.');
      setCancelOpen(false);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/account/orders" className="text-xs font-semibold text-primary hover:underline">← Back to Orders</Link>
          <h1 className="mt-1 font-mono text-2xl font-bold text-navy">{order.orderNumber}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/v1/orders/${order._id}/invoice`} target="_blank" rel="noreferrer" className="btn-secondary py-2 text-xs">
            <Download className="h-3.5 w-3.5" /> Invoice PDF
          </a>
          {canCancel && (
            <button type="button" onClick={() => setCancelOpen(true)} className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-danger hover:bg-red-100">
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Status Timeline */}
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-navy">Order Status Timeline</h2>
          <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${getOrderStatusBadgeClass(order.orderStatus)}`}>
            {order.orderStatus}
          </span>
        </div>
        <ol className="space-y-3 border-l-2 border-primary/30 pl-4">
          {(order.statusHistory || []).map((entry, idx) => (
            <li key={idx} className="relative text-sm">
              <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
              <p className="font-semibold text-navy">{entry.status}</p>
              <p className="text-xs text-muted">{entry.note}</p>
              <p className="text-[11px] text-slate-400">{formatDateTime(entry.timestamp)}</p>
            </li>
          ))}
        </ol>
        {order.trackingInformation?.trackingNumber && (
          <div className="mt-4 rounded-lg bg-sky-50 p-3 text-xs text-sky-900">
            <strong>Courier:</strong> {order.trackingInformation.courier} | <strong>Tracking #:</strong> {order.trackingInformation.trackingNumber}
          </div>
        )}
      </div>

      {/* Items */}
      <div className="card p-5">
        <h2 className="mb-4 text-sm font-bold text-navy">Items Ordered</h2>
        <div className="divide-y divide-slate-100">
          {order.items.map((item, i) => (
            <div key={i} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div className="flex items-center gap-3">
                <img src={item.image || '/images/cat-hardware.jpg'} alt={item.name} className="h-14 w-14 rounded-lg bg-slate-100 object-cover" />
                <div>
                  <Link to={`/product/${item.slug}`} className="font-semibold text-navy hover:text-primary">{item.name}</Link>
                  <p className="text-xs text-muted">{item.variantLabel ? `${item.variantLabel} • ` : ''}Qty {item.quantity} × {formatINR(item.unitPricePaise)}</p>
                </div>
              </div>
              <span className="font-bold text-navy">{formatINR(item.lineTotalPaise)}</span>
            </div>
          ))}
        </div>
        <dl className="mt-4 space-y-1.5 border-t border-slate-200 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatINR(order.subtotalPaise)}</dd></div>
          {order.discountPaise > 0 && <div className="flex justify-between text-success"><dt>Discount</dt><dd>-{formatINR(order.discountPaise)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{order.shippingChargePaise === 0 ? 'FREE' : formatINR(order.shippingChargePaise)}</dd></div>
          <div className="flex justify-between text-base font-bold text-navy"><dt>Total</dt><dd>{formatINR(order.totalPaise)}</dd></div>
        </dl>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel Order"
        message="Are you sure you want to cancel this order? Stock will be restored automatically."
        confirmLabel="Yes, Cancel Order"
        danger
        onCancel={() => setCancelOpen(false)}
        onConfirm={handleCancel}
      />
    </div>
  );
}

export function AccountSecurityPage() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/auth/change-password', form);
      toast.success(res.data.message);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card max-w-xl p-6">
      <h1 className="mb-5 text-xl font-bold text-navy">Change Password</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label-text">Current Password</label>
          <input type="password" required className="input-field" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
        </div>
        <div>
          <label className="label-text">New Password</label>
          <input type="password" required className="input-field" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
        </div>
        <div>
          <label className="label-text">Confirm New Password</label>
          <input type="password" required className="input-field" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
        </div>
        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Updating...' : 'Update Password'}</button>
      </form>
    </div>
  );
}
