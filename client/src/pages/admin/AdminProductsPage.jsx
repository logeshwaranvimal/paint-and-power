import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, Edit, Plus, Search, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { formatINR, getPrimaryImage } from '../../utils/format';
import { SEOHead } from '../../components/common/SEOHead';

export function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = (q = search) => {
    setLoading(true);
    api
      .get('/admin/products', { params: { search: q || undefined, limit: 50 } })
      .then((r) => setProducts(r.data.data.products || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleArchive = async (id) => {
    try {
      await api.delete(`/admin/products/${id}`);
      toast.success('Product archived');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <SEOHead title="Admin Products" noIndex />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-navy">Products</h2>
        <Link to="/admin/products/new" className="btn-primary py-2 text-xs">
          <Plus className="h-4 w-4" /> Add Product
        </Link>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(search);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input-field py-2 pl-9"
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-secondary py-2 text-xs">Search</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-muted">Loading...</td></tr>
            ) : (
              products.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={getPrimaryImage(p)} alt="" className="h-10 w-10 rounded-lg bg-slate-100 object-cover" />
                      <span className="max-w-[220px] truncate font-semibold text-navy">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.sku}</td>
                  <td className="px-4 py-3 text-xs text-muted">{p.categoryId?.name}</td>
                  <td className="px-4 py-3 font-bold text-navy">{formatINR(p.pricePaise)}</td>
                  <td className="px-4 py-3">
                    <span className={`font-semibold ${p.stock === 0 ? 'text-danger' : p.stock <= 10 ? 'text-amber-600' : 'text-success'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${p.isActive ? 'bg-green-100 text-success' : 'bg-slate-200 text-slate-600'}`}>
                      {p.isActive ? 'Active' : 'Archived'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <Link to={`/admin/products/${p._id}/edit`} className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-primary" aria-label="Edit">
                        <Edit className="h-4 w-4" />
                      </Link>
                      {p.isActive && (
                        <button type="button" onClick={() => handleArchive(p._id)} className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-danger" aria-label="Archive">
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    sku: '',
    shortDescription: '',
    description: '',
    productType: 'paint',
    categoryId: '',
    brandId: '',
    priceInr: '',
    originalPriceInr: '',
    stock: 20,
    imageUrl: '/images/cat-paints.jpg',
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: true,
    isActive: true,
  });

  useEffect(() => {
    Promise.all([api.get('/admin/categories'), api.get('/admin/brands')]).then(([c, b]) => {
      const cats = c.data.data.categories || [];
      const brs = b.data.data.brands || [];
      setCategories(cats);
      setBrands(brs);
      if (!isEdit && cats[0] && brs[0]) {
        setForm((f) => ({ ...f, categoryId: f.categoryId || cats[0]._id, brandId: f.brandId || brs[0]._id }));
      }
    });

    if (isEdit) {
      api.get(`/admin/products/${id}`).then((res) => {
        const p = res.data.data.product;
        setForm({
          name: p.name,
          sku: p.sku,
          shortDescription: p.shortDescription || '',
          description: p.description,
          productType: p.productType || 'hardware',
          categoryId: p.categoryId,
          brandId: p.brandId,
          priceInr: (p.pricePaise / 100).toString(),
          originalPriceInr: p.originalPricePaise ? (p.originalPricePaise / 100).toString() : '',
          stock: p.stock,
          imageUrl: p.images?.[0]?.url || '',
          isFeatured: Boolean(p.isFeatured),
          isBestSeller: Boolean(p.isBestSeller),
          isNewArrival: Boolean(p.isNewArrival),
          isActive: Boolean(p.isActive),
        });
      });
    }
  }, [id, isEdit]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/admin/uploads/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((f) => ({ ...f, imageUrl: res.data.data.url }));
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        sku: form.sku,
        shortDescription: form.shortDescription,
        description: form.description,
        productType: form.productType,
        categoryId: form.categoryId,
        brandId: form.brandId,
        pricePaise: Math.round(Number(form.priceInr) * 100),
        originalPricePaise: form.originalPriceInr ? Math.round(Number(form.originalPriceInr) * 100) : null,
        stock: Number(form.stock),
        images: form.imageUrl ? [{ url: form.imageUrl, alt: form.name, isPrimary: true }] : [],
        isFeatured: form.isFeatured,
        isBestSeller: form.isBestSeller,
        isNewArrival: form.isNewArrival,
        isActive: form.isActive,
      };
      if (isEdit) {
        await api.patch(`/admin/products/${id}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/admin/products', payload);
        toast.success('Product created');
      }
      navigate('/admin/products');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-navy">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
        <Link to="/admin/products" className="btn-secondary py-2 text-xs">Cancel</Link>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Product Name</label>
            <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label-text">SKU</label>
            <input required className="input-field font-mono uppercase" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text">Category</label>
            <select required className="input-field" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Brand</label>
            <select required className="input-field" value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })}>
              {brands.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Product Type</label>
            <select className="input-field" value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value })}>
              <option value="paint">Paint</option>
              <option value="electrical">Electrical</option>
              <option value="tool">Power Tool</option>
              <option value="hardware">Hardware</option>
              <option value="safety">Safety</option>
            </select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text">Selling Price (₹)</label>
            <input required type="number" step="1" min="1" className="input-field" value={form.priceInr} onChange={(e) => setForm({ ...form, priceInr: e.target.value })} />
          </div>
          <div>
            <label className="label-text">MRP / Original Price (₹)</label>
            <input type="number" step="1" min="1" className="input-field" value={form.originalPriceInr} onChange={(e) => setForm({ ...form, originalPriceInr: e.target.value })} />
          </div>
          <div>
            <label className="label-text">Stock Qty</label>
            <input required type="number" min="0" className="input-field" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label-text">Short Description</label>
          <input className="input-field" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
        </div>
        <div>
          <label className="label-text">Full Description</label>
          <textarea required rows={4} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label className="label-text">Primary Image URL</label>
            <input className="input-field" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          </div>
          <label className="btn-secondary cursor-pointer py-2.5 text-xs">
            <Upload className="h-4 w-4" /> {uploading ? 'Uploading...' : 'Upload File'}
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
        </div>
        <div className="flex flex-wrap gap-5 pt-2 text-sm">
          {[['isFeatured', 'Featured'], ['isBestSeller', 'Best Seller'], ['isNewArrival', 'New Arrival'], ['isActive', 'Active']].map(([k, lbl]) => (
            <label key={k} className="flex items-center gap-2">
              <input type="checkbox" checked={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} />
              {lbl}
            </label>
          ))}
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
        </button>
      </form>
    </div>
  );
}
