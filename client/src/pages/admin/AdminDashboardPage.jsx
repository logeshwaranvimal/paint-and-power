import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../services/api';
import { formatDate, formatINR, getOrderStatusBadgeClass } from '../../utils/format';
import { SEOHead } from '../../components/common/SEOHead';

const PIE_COLORS = ['#2563EB', '#16A34A', '#F97316', '#00BFFF', '#64748B', '#DC2626', '#8B5CF6'];

export function AdminDashboardPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/admin/analytics?days=${days}`)
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, [days]);

  if (loading && !data) {
    return <div className="card p-10 text-center text-sm text-muted">Loading analytics...</div>;
  }

  const kpis = data?.kpis || {};
  const cards = [
    { label: 'Total Revenue', value: formatINR(kpis.totalRevenuePaise || 0), icon: IndianRupee, color: 'text-success bg-green-100' },
    { label: 'Total Orders', value: kpis.totalOrders || 0, icon: ShoppingBag, color: 'text-primary bg-blue-100' },
    { label: 'Customers', value: kpis.totalCustomers || 0, icon: Users, color: 'text-sky-600 bg-sky-100' },
    { label: 'Active Products', value: kpis.totalProducts || 0, icon: Package, color: 'text-navy bg-slate-200' },
    { label: 'Pending Orders', value: kpis.pendingOrders || 0, icon: Boxes, color: 'text-accent bg-orange-100' },
    { label: 'Low / Out of Stock', value: `${kpis.lowStockProducts || 0} / ${kpis.outOfStockProducts || 0}`, icon: AlertTriangle, color: 'text-danger bg-red-100' },
  ];

  return (
    <div className="space-y-6">
      <SEOHead title="Admin Dashboard" noIndex />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-navy">Dashboard Overview</h2>
          <p className="text-xs text-muted">Live database-derived sales, inventory, and order metrics.</p>
        </div>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="input-field w-auto py-2 text-xs"
          aria-label="Analytics date range"
        >
          <option value={7}>Last 7 Days</option>
          <option value={30}>Last 30 Days</option>
          <option value={90}>Last 90 Days</option>
          <option value={365}>Last 1 Year</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card p-4">
              <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg ${c.color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <p className="text-xs font-medium text-muted">{c.label}</p>
              <p className="mt-0.5 text-xl font-extrabold text-navy">{c.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 text-sm font-bold text-navy">Revenue Trend (₹)</h3>
          {data?.salesOverTime?.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data.salesOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[260px] items-center justify-center text-sm text-muted">
              No sales data recorded in this date range yet.
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="mb-4 text-sm font-bold text-navy">Order Status Distribution</h3>
          {data?.statusDistribution?.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data.statusDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={88} label>
                  {data.statusDistribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[260px] items-center justify-center text-sm text-muted">
              No orders placed yet.
            </div>
          )}
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-4 text-sm font-bold text-navy">Category Revenue Performance (₹)</h3>
          {data?.categoryPerformance?.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.categoryPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#F97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[260px] items-center justify-center text-sm text-muted">
              Category revenue chart populates automatically as orders are placed.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy">Recent Orders</h3>
            <Link to="/admin/orders" className="text-xs font-semibold text-primary hover:underline">Manage All</Link>
          </div>
          {!data?.recentOrders?.length ? (
            <p className="text-sm text-muted">No orders yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-sm">
              {data.recentOrders.map((o) => (
                <Link key={o._id} to={`/admin/orders/${o._id}`} className="flex items-center justify-between gap-2 py-2.5 hover:bg-slate-50">
                  <div>
                    <p className="font-mono text-xs font-bold text-navy">{o.orderNumber}</p>
                    <p className="text-xs text-muted">{o.customerSnapshot?.name} • {formatDate(o.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getOrderStatusBadgeClass(o.orderStatus)}`}>
                      {o.orderStatus}
                    </span>
                    <span className="font-bold text-navy">{formatINR(o.totalPaise)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy">Top-Selling Products</h3>
            <Link to="/admin/products" className="text-xs font-semibold text-primary hover:underline">View Catalog</Link>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {(data?.topProducts || []).map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-navy">{p.name}</p>
                  <p className="text-xs text-muted">{p.sku} • Stock: {p.stock}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-navy">{formatINR(p.pricePaise)}</p>
                  <p className="text-xs text-success">{p.soldCount} sold</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
