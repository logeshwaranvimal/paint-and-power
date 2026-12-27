import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ChevronDown, Mail, MapPin, Phone, Send, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { SEOHead } from '../../components/common/SEOHead';

export function AboutPage() {
  return (
    <div className="container-app max-w-4xl py-12">
      <SEOHead title="About Us" description="About Paint & Power — paints, electricals, tools, and hardware." />
      <h1 className="text-3xl font-bold text-navy">About Paint &amp; Power</h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">
        <strong>Color Your World. Power Your Life.</strong> Paint &amp; Power is a modern B2C
        e-commerce platform serving homeowners, electricians, painters, contractors, and builders
        across India with a unified catalog of architectural paints, surface preparation tools, FRLS
        copper wiring, modular switches, energy-saving BLDC fans, LED lighting, power tools, and
        jobsite safety gear.
      </p>
      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        {[
          ['Unified Catalog', 'One order, one shipment for both painting supplies and electrical hardware.'],
          ['Transparent Specs', 'Every listing highlights coverage areas, finishes, voltage, wattage, and warranty.'],
          ['Built for India', 'INR pricing inclusive of GST, Indian PIN & mobile validation, and Cash on Delivery.'],
        ].map(([title, desc]) => (
          <div key={title} className="card p-5">
            <h2 className="mb-2 text-base font-bold text-navy">{title}</h2>
            <p className="text-sm text-muted">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const settings = useSelector((s) => s.ui.settings);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
    website: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/contact', form);
      toast.success(res.data.message);
      setForm({ name: '', email: '', phone: '', subject: '', message: '', website: '' });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Please check all fields and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-app py-12">
      <SEOHead title="Contact Us" description="Get in touch with Paint & Power customer support." />
      <h1 className="mb-2 text-3xl font-bold text-navy">Contact Us</h1>
      <p className="mb-8 text-sm text-muted">
        Questions about paint coverage, bulk electrical quotes, or order tracking? Send us a message.
      </p>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div className="card space-y-5 p-6">
          <h2 className="text-lg font-bold text-navy">Support Details</h2>
          {settings?.isDemoContact && (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              These contact details are configurable demo placeholders manageable from the Admin Settings panel.
            </p>
          )}
          <div className="space-y-4 text-sm text-slate-600">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-primary" />
              <span>{settings?.businessAddress}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-primary" />
              <span>{settings?.supportPhone}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-primary" />
              <span>{settings?.supportEmail}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4 p-6">
          <input type="text" name="website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="hidden" tabIndex={-1} autoComplete="off" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Email</label>
              <input required type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Mobile Number (optional)</label>
              <input className="input-field" placeholder="9876543210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Subject</label>
              <input required className="input-field" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label-text">Message</label>
            <textarea required rows={4} className="input-field" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            <Send className="h-4 w-4" /> {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}

const FAQS = [
  ['How long does delivery take?', 'Standard delivery across India typically takes 3–6 business days depending on your PIN code.'],
  ['Is Cash on Delivery available?', 'Yes. Cash on Delivery works on all eligible orders. Online Razorpay payments activate automatically when gateway keys are configured.'],
  ['Can I cancel an order?', 'Orders in Pending, Confirmed, or Processing status can be cancelled directly from your Account → Orders page with automatic stock restoration.'],
  ['How do returns work?', 'Delivered unopened items are eligible for return requests within 7 days of delivery from your order details page.'],
  ['Are prices inclusive of GST?', 'Yes, all displayed INR prices are inclusive of applicable GST.'],
  ['How do I leave a product review?', 'Verified reviews can be submitted by customers after an order containing that product reaches Delivered status.'],
];

export function FAQPage() {
  const [openIdx, setOpenIdx] = useState(0);
  return (
    <div className="container-app max-w-3xl py-12">
      <SEOHead title="FAQs" />
      <h1 className="mb-6 text-3xl font-bold text-navy">Frequently Asked Questions</h1>
      <div className="space-y-3">
        {FAQS.map(([q, a], idx) => (
          <div key={q} className="card overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-navy"
            >
              {q}
              <ChevronDown className={`h-4 w-4 transition ${openIdx === idx ? 'rotate-180' : ''}`} />
            </button>
            {openIdx === idx && <p className="border-t border-slate-100 px-5 py-4 text-sm text-slate-600">{a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PolicyPage({ title, sections }) {
  return (
    <div className="container-app max-w-3xl py-12">
      <SEOHead title={title} />
      <h1 className="mb-6 text-3xl font-bold text-navy">{title}</h1>
      <div className="card space-y-5 p-6 text-sm leading-relaxed text-slate-600">
        {sections.map(([heading, text]) => (
          <section key={heading}>
            <h2 className="mb-1.5 text-base font-bold text-navy">{heading}</h2>
            <p>{text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function UnauthorizedPage() {
  return (
    <div className="container-app flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-danger">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="text-2xl font-bold text-navy">Access Denied</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        You do not have administrator permissions to view this page.
      </p>
      <Link to="/" className="btn-primary mt-6">Return Home</Link>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="container-app flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-6xl font-extrabold text-primary">404</p>
      <h1 className="mt-2 text-2xl font-bold text-navy">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary">Go Home</Link>
        <Link to="/shop" className="btn-secondary">Browse Shop</Link>
      </div>
    </div>
  );
}
