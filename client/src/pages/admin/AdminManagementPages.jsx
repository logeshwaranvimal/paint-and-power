import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import {
  formatDate,
  formatDateTime,
  formatINR,
  getOrderStatusBadgeClass,
} from '../../utils/format';

export function AdminCategoriesPage() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const load = () => api.get('/admin/categories').then((r) => setItems(r.data.data.categories || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', { name, description });
      setName('');
      setDescription('');
      toast.success('Category created');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-navy">Categories</h2>
      <form onSubmit={create} className="card flex flex-wrap gap-3 p-4">
        <input required placeholder="Category name" className="input-field max-w-xs" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="Description" className="input-field flex-1" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="submit" className="btn-primary py-2 text-xs"><Plus className="h-4 w-4" /> Add</button>
      </form>
      <div className="card divide-y divide-slate-100">
        {items.map((c) => (
          <div key={c._id} className="flex items-center justify-between p-4 text-sm">
            <div>
              <p className="font-bold text-navy">{c.name}</p>
              <p className="text-xs text-muted">/{c.slug} • {c.description}</p>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.isActive ? 'bg-green-100 text-success' : 'bg-slate-200 text-slate-600'}`}>
              {c.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminBrandsPage() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const load = () => api.get('/admin/brands').then((r) => setItems(r.data.data.brands || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/brands', { name });
      setName('');
      toast.success('Brand created');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-navy">Brands</h2>
      <form onSubmit={create} className="card flex gap-3 p-4">
        <input required placeholder="Brand name" className="input-field max-w-sm" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="btn-primary py-2 text-xs"><Plus className="h-4 w-4" /> Add Brand</button>
      </form>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((b) => (
          <div key={b._id} className="card p-4">
            <p className="font-bold text-navy">{b.name}</p>
            <p className="text-xs text-muted">/{b.slug}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminInventoryPage() {
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [deltas, setDeltas] = useState({});

  const load = () => {
    api.get('/admin/inventory').then((r) => setProducts(r.data.data.products || []));
    api.get('/admin/inventory/movements').then((r) => setMovements(r.data.data.movements || []));
  };
  useEffect(() => { load(); }, []);

  const adjust = async (productId, delta) => {
    try {
      await api.post('/admin/inventory/adjust', {
        productId,
        delta: Number(delta),
        note: 'Manual admin stock adjustment',
      });
      toast.success('Stock updated');
      setDeltas((d) => ({ ...d, [productId]: '' }));
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-navy">Inventory Management</h2>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Current Stock</th>
              <th className="px-4 py-3">Adjust (+/-)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-3 font-semibold text-navy">{p.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                <td className={`px-4 py-3 font-bold ${p.stock === 0 ? 'text-danger' : p.stock <= 10 ? 'text-amber-600' : 'text-success'}`}>
                  {p.stock}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="+10 / -5"
                      className="input-field w-28 py-1.5 text-xs"
                      value={deltas[p._id] || ''}
                      onChange={(e) => setDeltas({ ...deltas, [p._id]: e.target.value })}
                    />
                    <button
                      type="button"
                      disabled={!deltas[p._id]}
                      onClick={() => adjust(p._id, deltas[p._id])}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      Apply
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 text-sm font-bold text-navy">Recent Stock Movements</h3>
        <div className="divide-y divide-slate-100 text-xs">
          {movements.slice(0, 15).map((m) => (
            <div key={m._id} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="font-semibold text-navy">{m.sku} — {m.reason}</span>
              <span className={m.delta >= 0 ? 'font-bold text-success' : 'font-bold text-danger'}>
                {m.delta >= 0 ? `+${m.delta}` : m.delta} ({m.previousStock} → {m.newStock})
              </span>
              <span className="text-muted">{formatDateTime(m.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const load = (s = status) =>
    api.get('/admin/orders', { params: { status: s || undefined } }).then((r) => setOrders(r.data.data.orders || []));
  useEffect(() => {
    api.get('/admin/orders').then((r) => setOrders(r.data.data.orders || []));
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-navy">Orders</h2>
        <select className="input-field w-auto py-2 text-xs" value={status} onChange={(e) => { setStatus(e.target.value); load(e.target.value); }}>
          <option value="">All Statuses</option>
          {['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Return Requested', 'Returned'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o._id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to={`/admin/orders/${o._id}`} className="font-mono text-xs font-bold text-primary hover:underline">
                    {o.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-3 text-xs">{o.customerSnapshot?.name}</td>
                <td className="px-4 py-3 text-xs text-muted">{formatDate(o.createdAt)}</td>
                <td className="px-4 py-3 font-bold text-navy">{formatINR(o.totalPaise)}</td>
                <td className="px-4 py-3 text-xs">{o.paymentMethod} ({o.paymentStatus})</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getOrderStatusBadgeClass(o.orderStatus)}`}>
                    {o.orderStatus}
                  </span>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No orders found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [courier, setCourier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');

  const load = () =>
    api.get(`/admin/orders/${id}`).then((r) => {
      const o = r.data.data.order;
      setOrder(o);
      setNextStatus(o.orderStatus);
      setCourier(o.trackingInformation?.courier || '');
      setTrackingNumber(o.trackingInformation?.trackingNumber || '');
    });

  useEffect(() => {
    api.get(`/admin/orders/${id}`).then((r) => {
      const o = r.data.data.order;
      setOrder(o);
      setNextStatus(o.orderStatus);
      setCourier(o.trackingInformation?.courier || '');
      setTrackingNumber(o.trackingInformation?.trackingNumber || '');
    });
  }, [id]);

  if (!order) return <div className="card p-8 text-center text-muted">Loading order...</div>;

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/admin/orders/${id}/status`, {
        orderStatus: nextStatus,
        trackingInformation: { courier, trackingNumber },
      });
      toast.success('Order updated');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <Link to="/admin/orders" className="text-xs font-semibold text-primary hover:underline">← Back to Orders</Link>
      <div className="card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-mono text-xl font-bold text-navy">{order.orderNumber}</h2>
          <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${getOrderStatusBadgeClass(order.orderStatus)}`}>{order.orderStatus}</span>
        </div>
        <p className="text-sm text-slate-600"><strong>Customer:</strong> {order.customerSnapshot?.name} ({order.customerSnapshot?.email})</p>
        <p className="text-sm text-slate-600"><strong>Ship To:</strong> {order.shippingAddress?.addressLine1}, {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.postalCode}</p>
        <p className="mt-2 text-base font-bold text-navy">Total: {formatINR(order.totalPaise)} ({order.paymentMethod}: {order.paymentStatus})</p>
      </div>

      <form onSubmit={handleUpdate} className="card space-y-4 p-6">
        <h3 className="text-sm font-bold text-navy">Update Status &amp; Tracking</h3>
        <select className="input-field" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
          {['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Return Requested', 'Returned'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <div className="grid gap-3 sm:grid-cols-2">
          <input placeholder="Courier (e.g., BlueDart)" className="input-field" value={courier} onChange={(e) => setCourier(e.target.value)} />
          <input placeholder="Tracking Number" className="input-field" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary">Save Order Update</button>
      </form>
    </div>
  );
}

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const load = () => api.get('/admin/customers').then((r) => setCustomers(r.data.data.customers || []));
  useEffect(() => { load(); }, []);

  const toggleActive = async (c) => {
    await api.patch(`/admin/customers/${c._id}/status`, { isActive: !c.isActive });
    toast.success('Customer status updated');
    load();
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-navy">Customers</h2>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
            <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Spent</th><th className="px-4 py-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-semibold text-navy">{c.firstName} {c.lastName}</td>
                <td className="px-4 py-3 text-xs text-muted">{c.email}</td>
                <td className="px-4 py-3">{c.orderCount}</td>
                <td className="px-4 py-3 font-semibold">{formatINR(c.totalSpentPaise)}</td>
                <td className="px-4 py-3">
                  <button type="button" onClick={() => toggleActive(c)} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.isActive ? 'bg-green-100 text-success' : 'bg-red-100 text-danger'}`}>
                    {c.isActive ? 'Active' : 'Suspended'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({ code: '', description: '', discountType: 'percentage', discountValue: 10, minimumOrderInr: 1000, maxDiscountInr: 500, expirationDate: '2028-12-31' });
  const load = () => api.get('/admin/coupons').then((r) => setCoupons(r.data.data.coupons || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', {
        code: form.code,
        description: form.description,
        discountType: form.discountType,
        discountValue: form.discountType === 'fixed' ? Number(form.discountValue) * 100 : Number(form.discountValue),
        minimumOrderValuePaise: Number(form.minimumOrderInr) * 100,
        maximumDiscountPaise: form.maxDiscountInr ? Number(form.maxDiscountInr) * 100 : null,
        expirationDate: form.expirationDate,
      });
      toast.success('Coupon created');
      setForm({ ...form, code: '', description: '' });
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const remove = async (id) => {
    await api.delete(`/admin/coupons/${id}`);
    toast.success('Coupon deleted');
    load();
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-navy">Coupons</h2>
      <form onSubmit={create} className="card grid gap-3 p-4 sm:grid-cols-3">
        <input required placeholder="CODE (e.g., SAVE20)" className="input-field uppercase" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <select className="input-field" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
          <option value="percentage">Percentage (%)</option>
          <option value="fixed">Fixed (₹)</option>
        </select>
        <input required type="number" placeholder="Value" className="input-field" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} />
        <input placeholder="Min Order (₹)" type="number" className="input-field" value={form.minimumOrderInr} onChange={(e) => setForm({ ...form, minimumOrderInr: e.target.value })} />
        <input placeholder="Description" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button type="submit" className="btn-primary py-2 text-xs">Create Coupon</button>
      </form>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((c) => (
          <div key={c._id} className="card flex flex-col justify-between p-4 text-sm">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-primary">{c.code}</span>
                <button type="button" onClick={() => remove(c._id)} className="text-slate-400 hover:text-danger"><Trash2 className="h-4 w-4" /></button>
              </div>
              <p className="mt-1 text-xs text-muted">{c.description}</p>
            </div>
            <p className="mt-3 text-xs text-slate-600">Used: {c.usedCount} • Expires: {formatDate(c.expirationDate)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const load = () => api.get('/admin/reviews').then((r) => setReviews(r.data.data.reviews || []));
  useEffect(() => { load(); }, []);

  const moderate = async (id, moderationStatus) => {
    await api.patch(`/admin/reviews/${id}/moderate`, { moderationStatus });
    toast.success('Review updated');
    load();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-navy">Reviews Moderation</h2>
      {reviews.length === 0 ? <div className="card p-8 text-center text-sm text-muted">No customer reviews submitted yet.</div> : reviews.map((r) => (
        <div key={r._id} className="card flex flex-wrap items-start justify-between gap-3 p-4 text-sm">
          <div>
            <p className="font-bold text-navy">{r.productId?.name} — {r.rating}★</p>
            <p className="text-slate-600">{r.comment}</p>
            <p className="text-xs text-muted">By {r.userId?.email} • Status: {r.moderationStatus}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => moderate(r._id, 'approved')} className="btn-secondary py-1 text-xs">Approve</button>
            <button type="button" onClick={() => moderate(r._id, 'hidden')} className="btn-secondary py-1 text-xs text-danger">Hide</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminMessagesPage() {
  const [messages, setMessages] = useState([]);
  const load = () => api.get('/admin/messages').then((r) => setMessages(r.data.data.messages || []));
  useEffect(() => { load(); }, []);

  const markResolved = async (id) => {
    await api.patch(`/admin/messages/${id}`, { status: 'resolved' });
    toast.success('Marked resolved');
    load();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-navy">Contact Messages</h2>
      {messages.length === 0 ? <div className="card p-8 text-center text-sm text-muted">Inbox is empty.</div> : messages.map((m) => (
        <div key={m._id} className="card flex flex-wrap items-start justify-between gap-3 p-4 text-sm">
          <div>
            <p className="font-bold text-navy">{m.subject}</p>
            <p className="text-xs text-muted">{m.name} ({m.email}) • {formatDateTime(m.createdAt)}</p>
            <p className="mt-2 text-slate-700">{m.message}</p>
          </div>
          {m.status !== 'resolved' ? (
            <button type="button" onClick={() => markResolved(m._id)} className="btn-secondary py-1.5 text-xs">Mark Resolved</button>
          ) : (
            <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-success">Resolved</span>
          )}
        </div>
      ))}
    </div>
  );
}

export function AdminReportsPage() {
  const [reports, setReports] = useState(null);
  useEffect(() => { api.get('/admin/reports').then((r) => setReports(r.data.data)); }, []);
  if (!reports) return <div className="card p-8 text-center text-muted">Loading reports...</div>;
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-navy">Reports</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-3 text-sm font-bold text-navy">Sales by Order Status</h3>
          {reports.salesByStatus.map((s) => (
            <div key={s._id} className="flex justify-between border-b border-slate-100 py-2 text-sm last:border-0">
              <span>{s._id} ({s.count})</span>
              <span className="font-bold">{formatINR(s.revenuePaise)}</span>
            </div>
          ))}
        </div>
        <div className="card p-5">
          <h3 className="mb-3 text-sm font-bold text-navy">Low-Stock Alerts</h3>
          {reports.lowStock.map((p) => (
            <div key={p._id} className="flex justify-between border-b border-slate-100 py-2 text-sm last:border-0">
              <span>{p.name}</span>
              <span className={`font-bold ${p.stock === 0 ? 'text-danger' : 'text-amber-600'}`}>{p.stock} left</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState(null);
  useEffect(() => { api.get('/admin/settings').then((r) => setSettings(r.data.data.settings)); }, []);

  if (!settings) return <div className="card p-8 text-center text-muted">Loading settings...</div>;

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/admin/settings', settings);
      toast.success('Store settings saved');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={save} className="card max-w-2xl space-y-4 p-6">
      <h2 className="text-2xl font-bold text-navy">Store Settings</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label-text">Store Name</label><input className="input-field" value={settings.storeName} onChange={(e) => setSettings({ ...settings, storeName: e.target.value })} /></div>
        <div><label className="label-text">Support Email</label><input className="input-field" value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} /></div>
      </div>
      <div><label className="label-text">Support Phone</label><input className="input-field" value={settings.supportPhone} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} /></div>
      <div><label className="label-text">Business Address</label><input className="input-field" value={settings.businessAddress} onChange={(e) => setSettings({ ...settings, businessAddress: e.target.value })} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label-text">Free Shipping Threshold (paise)</label><input type="number" className="input-field" value={settings.freeShippingThresholdPaise} onChange={(e) => setSettings({ ...settings, freeShippingThresholdPaise: Number(e.target.value) })} /></div>
        <div><label className="label-text">Standard Shipping (paise)</label><input type="number" className="input-field" value={settings.standardShippingChargePaise} onChange={(e) => setSettings({ ...settings, standardShippingChargePaise: Number(e.target.value) })} /></div>
      </div>
      <button type="submit" className="btn-primary">Save Settings</button>
    </form>
  );
}
