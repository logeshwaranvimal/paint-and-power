import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  Mail,
  Paintbrush,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { fadeInUp, staggerContainer } from '../../animations/variants';
import { SEOHead } from '../../components/common/SEOHead';
import { ProductCard } from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/common/UIComponents';
import { getRecentlyViewed } from '../../utils/recentlyViewed';

function SectionHeader({ eyebrow, title, subtitle, linkTo, linkLabel = 'View All' }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">{eyebrow}</p>
        )}
        <h2 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {linkTo && (
        <Link
          to={linkTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition hover:text-primary-700"
        >
          {linkLabel} <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

export function HomePage() {
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [collections, setCollections] = useState({
    featured: [],
    bestSellers: [],
    newArrivals: [],
    offers: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [recentlyViewed] = useState(() => getRecentlyViewed().slice(0, 4));

  const loadHomepageData = () => {
    setLoading(true);
    setLoadError(false);
    Promise.all([
      api.get('/categories'),
      api.get('/brands'),
      api.get('/products/featured'),
    ])
      .then(([catRes, brandRes, featRes]) => {
        setCategories(catRes.data.data.categories || []);
        setBrands(brandRes.data.data.brands || []);
        setCollections(featRes.data.data);
      })
      .catch(() => {
        setLoadError(true);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadHomepageData();
  }, []);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await api.post('/newsletter/subscribe', { email: newsletterEmail.trim() });
      toast.success(res.data.message || 'Subscribed!');
      setNewsletterEmail('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Please enter a valid email address.'));
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <>
      <SEOHead
        title="Paint & Power — Color Your World. Power Your Life."
        description="Shop interior & exterior paints, copper electrical wires, modular switches, BLDC fans, LED lighting, power tools, and hardware across India."
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'Paint & Power',
          slogan: 'Color Your World. Power Your Life.',
        }}
      />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-90"
          style={{ backgroundImage: "url('/images/hero-banner.jpg')" }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/85 to-navy/25" />
        <div className="pointer-events-none absolute inset-0 bg-industrial-grid bg-grid opacity-30" />

        {/* Subtle decorative motion accents */}
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute right-[12%] top-16 hidden h-24 w-24 rounded-full bg-electric/15 blur-2xl lg:block"
        />
        <motion.div
          animate={{ y: [0, 12, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute bottom-12 right-[28%] hidden h-28 w-28 rounded-full bg-accent/20 blur-2xl lg:block"
        />

        <div className="container-app relative z-10 flex min-h-[500px] items-center py-16 sm:min-h-[560px] lg:py-24">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="max-w-2xl"
          >
            <motion.div
              variants={fadeInUp}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-electric backdrop-blur-sm"
            >
              <Sparkles className="h-3.5 w-3.5" /> Paints • Electricals • Power Tools • Hardware
            </motion.div>

            <motion.h1
              variants={fadeInUp}
              className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Color Your World.{' '}
              <span className="bg-gradient-to-r from-electric to-blue-400 bg-clip-text text-transparent">
                Power Your Life.
              </span>
            </motion.h1>

            <motion.p
              variants={fadeInUp}
              className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg"
            >
              Discover premium paints, reliable electrical products, and professional tools for
              every project.
            </motion.p>

            <motion.div variants={fadeInUp} className="mt-8 flex flex-wrap gap-3.5">
              <Link to="/shop" className="btn-accent px-7 py-3.5 text-base shadow-lg">
                Shop Now <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#categories"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-7 py-3.5 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Explore Categories
              </a>
            </motion.div>

            <motion.div
              variants={fadeInUp}
              className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300 sm:text-sm"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" /> Free Shipping ₹2,499+
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" /> Cash on Delivery Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" /> Genuine GST Billing
              </span>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* SHOP BY CATEGORY */}
      <section id="categories" className="container-app py-14 sm:py-16">
        <SectionHeader
          eyebrow="Browse Department"
          title="Shop by Category"
          subtitle="Everything you need from primers and emulsions to FRLS wiring and cordless drills."
          linkTo="/shop"
          linkLabel="All Products"
        />

        {loadError && !loading && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
            <div>
              <p className="font-semibold">Unable to load live catalog right now</p>
              <p className="text-xs text-amber-800">
                Make sure the backend API server (port 5000) and MongoDB database are running, then retry.
              </p>
            </div>
            <button type="button" onClick={loadHomepageData} className="btn-primary py-2 text-xs">
              Retry Loading
            </button>
          </div>
        )}

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={staggerContainer}
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
        >
          {loading
            ? Array.from({ length: 5 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : categories.map((cat) => (
                <motion.div key={cat._id} variants={fadeInUp}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="card group flex h-full flex-col overflow-hidden transition-all hover:-translate-y-1 hover:shadow-card-hover"
                  >
                    <div className="aspect-square overflow-hidden bg-slate-100">
                      <img
                        src={cat.image || '/images/cat-hardware.jpg'}
                        alt={cat.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-3 text-center">
                      <h3 className="text-sm font-semibold text-navy group-hover:text-primary">
                        {cat.name}
                      </h3>
                      <span className="mt-0.5 text-xs text-muted">{cat.productCount} products</span>
                    </div>
                  </Link>
                </motion.div>
              ))}
        </motion.div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="bg-white py-14 sm:py-16">
        <div className="container-app">
          <SectionHeader
            eyebrow="Curated Picks"
            title="Featured Products"
            subtitle="Contractor-trusted essentials across painting and electrical installations."
            linkTo="/shop?featured=true"
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : collections.featured.slice(0, 8).map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </div>
      </section>

      {/* PAINT PROMO BANNER */}
      <section className="container-app py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-card"
        >
          <img
            src="/images/banner-paint.jpg"
            alt="Paint Collection Showcase"
            loading="lazy"
            className="h-full min-h-[280px] w-full object-cover object-right md:h-[340px]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/10" />
          <div className="absolute inset-0 flex items-center p-6 sm:p-12">
            <div className="max-w-lg">
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-700">
                <Paintbrush className="h-3.5 w-3.5" /> Paint Studio Collection
              </span>
              <h2 className="text-2xl font-bold text-navy sm:text-4xl">
                Refresh Every Wall With Low-VOC Emulsions
              </h2>
              <p className="mt-3 text-sm text-slate-600 sm:text-base">
                Save up to 15% on interior &amp; exterior paint bundles with code{' '}
                <strong className="text-navy">PAINT15</strong>.
              </p>
              <Link to="/category/paints" className="btn-primary mt-6">
                Shop Paints <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      {/* BEST SELLERS */}
      <section className="container-app py-12 sm:py-16">
        <SectionHeader
          eyebrow="Customer Favorites"
          title="Best Sellers"
          subtitle="Most ordered products across homeowners, electricians, and painters."
          linkTo="/shop?sort=best_selling"
        />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : collections.bestSellers.slice(0, 4).map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* ELECTRICAL PROMO BANNER */}
      <section className="container-app py-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-2xl bg-navy text-white shadow-xl"
        >
          <img
            src="/images/banner-electrical.jpg"
            alt="Electrical Essentials Showcase"
            loading="lazy"
            className="h-full min-h-[280px] w-full object-cover object-right opacity-85 md:h-[340px]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/15" />
          <div className="absolute inset-0 flex items-center p-6 sm:p-12">
            <div className="max-w-lg">
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-electric/20 px-3 py-1 text-xs font-bold text-electric">
                <Zap className="h-3.5 w-3.5" /> Electrical Essentials
              </span>
              <h2 className="text-2xl font-bold text-white sm:text-4xl">
                Built Safe. Wired to Last.
              </h2>
              <p className="mt-3 text-sm text-slate-200 sm:text-base">
                FRLS copper wires, modular switches, BLDC ceiling fans, and surge-protected LED
                lighting. Use <strong className="text-electric">POWER500</strong> for ₹500 off orders
                above ₹4,999.
              </p>
              <Link to="/category/electrical-wires" className="btn-accent mt-6">
                Shop Electricals <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      {/* NEW ARRIVALS & OFFERS */}
      <section className="container-app py-14 sm:py-16">
        <SectionHeader
          eyebrow="Fresh Stock"
          title="New Arrivals"
          subtitle="Latest additions to our home improvement catalog."
          linkTo="/shop?sort=newest"
        />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : collections.newArrivals.slice(0, 4).map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* SPECIAL OFFERS */}
      <section className="bg-gradient-to-br from-primary-50 via-white to-accent-50 py-14 sm:py-16">
        <div className="container-app">
          <SectionHeader
            eyebrow="Limited Time Deals"
            title="Special Offers"
            subtitle="Discounted tools, paints, and electrical packs ready for dispatch."
            linkTo="/offers"
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : collections.offers.slice(0, 4).map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </div>
      </section>

      {/* SHOP BY BRAND */}
      <section className="container-app py-14">
        <SectionHeader
          eyebrow="Trusted Names"
          title="Shop by Brand"
          subtitle="Demo partner brands stocked in our Paint & Power catalog."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {brands.map((brand) => (
            <Link
              key={brand._id}
              to={`/shop?brand=${brand.slug}`}
              className="card flex flex-col items-center justify-center px-4 py-5 text-center transition hover:border-primary hover:shadow-card-hover"
            >
              <span className="font-heading text-sm font-bold text-navy">{brand.name}</span>
              <span className="mt-1 text-xs text-muted">{brand.productCount} items</span>
            </Link>
          ))}
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="bg-white py-14 sm:py-16">
        <div className="container-app">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-navy sm:text-3xl">Why Choose Paint &amp; Power?</h2>
            <p className="mt-2 text-sm text-muted">
              Engineered for reliable home renovations and everyday electrical safety.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Verified Quality Specs',
                desc: 'Clear coverage rates, wattage, voltage, and material specs on every product page.',
              },
              {
                icon: Truck,
                title: 'Fast India-Wide Delivery',
                desc: 'Free standard shipping on eligible orders above ₹2,499 with live status tracking.',
              },
              {
                icon: RotateCcw,
                title: 'Easy 7-Day Returns',
                desc: 'Straightforward cancellation and return requests managed from your account.',
              },
              {
                icon: Headphones,
                title: 'Project Support',
                desc: 'Direct contact inbox for bulk quotes, paint matching, and order assistance.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-xl border border-slate-200 bg-canvas p-6">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-primary-100 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mb-1.5 text-base font-bold text-navy">{item.title}</h3>
                  <p className="text-sm text-muted">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* REVIEWS TRANSPARENCY NOTE */}
      {recentlyViewed.length > 0 && (
        <section className="container-app pt-10">
          <SectionHeader
            eyebrow="Pick Up Where You Left Off"
            title="Recently Viewed"
            subtitle="Items you recently explored on this device."
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {recentlyViewed.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      <section className="container-app py-12">
        <div className="card flex flex-col items-center justify-between gap-4 border-primary/20 bg-primary-50/40 p-6 text-center sm:flex-row sm:text-left">
          <div>
            <h2 className="text-lg font-bold text-navy">Authentic Verified-Purchase Reviews Only</h2>
            <p className="mt-1 text-sm text-muted">
              We never publish fabricated testimonials. Customers with delivered orders can leave
              verified star ratings and reviews directly on any product page.
            </p>
          </div>
          <Link to="/shop" className="btn-primary shrink-0">
            Explore Products
          </Link>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="container-app pb-16">
        <div className="relative overflow-hidden rounded-2xl bg-navy px-6 py-12 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-industrial-grid bg-grid opacity-30" />
          <div className="relative z-10 mx-auto max-w-xl">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-electric/15 text-electric">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="text-2xl font-bold sm:text-3xl">Get Exclusive Deals &amp; Project Tips</h2>
            <p className="mt-2 text-sm text-slate-300">
              Subscribe for coupon drops, seasonal paint sales, and new power tool arrivals.
            </p>
            <form onSubmit={handleSubscribe} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address for newsletter"
                className="flex-1 rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/30"
              />
              <button type="submit" disabled={subscribing} className="btn-accent py-3">
                {subscribing ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
