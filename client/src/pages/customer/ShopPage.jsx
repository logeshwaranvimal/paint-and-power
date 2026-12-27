import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Grid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { SEOHead } from '../../components/common/SEOHead';
import { ProductCard } from '../../components/product/ProductCard';
import { EmptyState, ProductCardSkeleton } from '../../components/common/UIComponents';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'best_selling', label: 'Best Selling' },
];

export function ShopPage({ presetOnOffer = false }) {
  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // URL-synced filters
  const urlSearch = searchParams.get('search') || '';
  const urlCategory = routeCategorySlug || searchParams.get('category') || '';
  const urlBrand = searchParams.get('brand') || '';
  const urlMinPrice = searchParams.get('minPrice') || '';
  const urlMaxPrice = searchParams.get('maxPrice') || '';
  const urlMinRating = searchParams.get('minRating') || '';
  const urlInStock = searchParams.get('inStock') === 'true';
  const urlFeatured = searchParams.get('featured') === 'true';
  const urlOnOffer = presetOnOffer || searchParams.get('onOffer') === 'true';
  const urlSort = searchParams.get('sort') || 'relevance';
  const urlPage = Number(searchParams.get('page') || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Debounce search input -> URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== urlSearch) {
        updateParam('search', searchInput.trim() || null);
      }
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/brands')])
      .then(([catRes, brandRes]) => {
        setCategories(catRes.data.data.categories || []);
        setBrands(brandRes.data.data.brands || []);
      })
      .catch(() => {});
  }, []);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === null || value === '' || value === false) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        search: urlSearch || undefined,
        category: urlCategory || undefined,
        brand: urlBrand || undefined,
        minPrice: urlMinPrice || undefined,
        maxPrice: urlMaxPrice || undefined,
        minRating: urlMinRating || undefined,
        inStock: urlInStock ? 'true' : undefined,
        featured: urlFeatured ? 'true' : undefined,
        onOffer: urlOnOffer ? 'true' : undefined,
        sort: urlSort,
        page: urlPage,
        limit: 12,
      };
      const res = await api.get('/products', { params });
      setProducts(res.data.data.products || []);
      setPagination(res.data.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load products.'));
    } finally {
      setLoading(false);
    }
  }, [
    urlSearch,
    urlCategory,
    urlBrand,
    urlMinPrice,
    urlMaxPrice,
    urlMinRating,
    urlInStock,
    urlFeatured,
    urlOnOffer,
    urlSort,
    urlPage,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const activeCategoryObj = categories.find((c) => c.slug === urlCategory);
  const pageTitle = presetOnOffer
    ? 'Special Offers & Deals'
    : activeCategoryObj
      ? activeCategoryObj.name
      : urlSearch
        ? `Search: "${urlSearch}"`
        : 'All Products';

  const hasActiveFilters = Boolean(
    urlSearch || urlCategory || urlBrand || urlMinPrice || urlMaxPrice || urlMinRating || urlInStock || urlFeatured
  );

  const renderFilters = () => (
    <div className="space-y-6">
      {/* Categories */}
      {!routeCategorySlug && (
        <div>
          <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Categories
          </h3>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => updateParam('category', null)}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition ${
                !urlCategory ? 'bg-primary-50 font-semibold text-primary' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => updateParam('category', cat.slug)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition ${
                  urlCategory === cat.slug
                    ? 'bg-primary-50 font-semibold text-primary'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span className="shrink-0 text-xs text-slate-400">{cat.productCount}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Brands */}
      <div>
        <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">Brand</h3>
        <select
          value={urlBrand}
          onChange={(e) => updateParam('brand', e.target.value || null)}
          className="input-field py-2"
          aria-label="Filter by brand"
        >
          <option value="">All Brands</option>
          {brands.map((b) => (
            <option key={b._id} value={b.slug}>
              {b.name} ({b.productCount})
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          Price Range (₹)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={urlMinPrice}
            onChange={(e) => updateParam('minPrice', e.target.value || null)}
            className="input-field py-2"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={urlMaxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value || null)}
            className="input-field py-2"
          />
        </div>
      </div>

      {/* Rating */}
      <div>
        <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          Minimum Rating
        </h3>
        <select
          value={urlMinRating}
          onChange={(e) => updateParam('minRating', e.target.value || null)}
          className="input-field py-2"
          aria-label="Filter by rating"
        >
          <option value="">Any Rating</option>
          <option value="4">4★ &amp; above</option>
          <option value="3">3★ &amp; above</option>
          <option value="2">2★ &amp; above</option>
        </select>
      </div>

      {/* Availability */}
      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          checked={urlInStock}
          onChange={(e) => updateParam('inStock', e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
        />
        In Stock Only
      </label>

      {hasActiveFilters && (
        <button type="button" onClick={clearAllFilters} className="btn-secondary w-full py-2 text-xs">
          <RotateCcw className="h-3.5 w-3.5" /> Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="container-app py-8 sm:py-10">
      <SEOHead title={pageTitle} description={`Browse ${pageTitle} at Paint & Power.`} />

      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy sm:text-3xl">{pageTitle}</h1>
          <p className="mt-1 text-sm text-muted">
            {activeCategoryObj?.description ||
              `Showing ${products.length} of ${pagination.total} products`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, SKU, brand..."
              className="input-field py-2 pl-9"
            />
          </div>
          <select
            value={urlSort}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort products"
            className="input-field w-auto py-2"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="hidden overflow-hidden rounded-lg border border-slate-300 bg-white sm:flex">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-2 ${viewMode === 'grid' ? 'bg-navy text-white' : 'text-slate-600'}`}
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-2 ${viewMode === 'list' ? 'bg-navy text-white' : 'text-slate-600'}`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="btn-secondary py-2 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block">
          <div className="card sticky top-24 p-5">{renderFilters()}</div>
        </aside>

        {/* Product Results */}
        <div>
          {error ? (
            <EmptyState
              icon={AlertCircle}
              title="Unable to load products"
              description={error}
              action={
                <button type="button" onClick={fetchProducts} className="btn-primary">
                  Try Again
                </button>
              }
            />
          ) : loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching products found"
              description="Try adjusting your search query or clearing some filters."
              action={
                <button type="button" onClick={clearAllFilters} className="btn-primary">
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <>
              <div
                className={
                  viewMode === 'list'
                    ? 'flex flex-col gap-4'
                    : 'grid grid-cols-2 gap-4 md:grid-cols-3'
                }
              >
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} layout={viewMode} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => updateParam('page', pagination.page - 1)}
                    className="btn-secondary px-3.5 py-2 text-xs"
                  >
                    Previous
                  </button>
                  {Array.from({ length: pagination.totalPages }).map((_, i) => {
                    const p = i + 1;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => updateParam('page', p)}
                        className={`h-9 w-9 rounded-lg text-sm font-semibold transition ${
                          pagination.page === p
                            ? 'bg-primary text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateParam('page', pagination.page + 1)}
                    className="btn-secondary px-3.5 py-2 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-navy/60" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-navy">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderFilters()}
          </div>
        </div>
      )}
    </div>
  );
}
