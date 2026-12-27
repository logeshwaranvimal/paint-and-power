import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

export function Footer() {
  const settings = useSelector((s) => s.ui.settings);
  const year = new Date().getFullYear();

  return (
    <footer className="bg-navy pb-20 text-slate-300 lg:pb-0">
      <div className="container-app grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <BrandLogo dark />
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Color Your World. Power Your Life. Your one-stop online store for paints, electrical
            accessories, lighting, power tools, and hardware across India.
          </p>
          {settings?.isDemoContact && (
            <p className="mt-3 inline-block rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-300">
              Demo store configuration — replace contact details before live launch.
            </p>
          )}
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">
            Categories
          </h3>
          <ul className="space-y-2 text-sm">
            {[
              ['Paints', '/category/paints'],
              ['Brushes & Rollers', '/category/paint-brushes-and-rollers'],
              ['Electrical Wires', '/category/electrical-wires'],
              ['Switches & Sockets', '/category/switches-and-sockets'],
              ['Fans & Lighting', '/category/fans'],
              ['Power Tools', '/category/power-tools'],
            ].map(([label, to]) => (
              <li key={to}>
                <Link to={to} className="transition hover:text-electric">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">
            Customer Support
          </h3>
          <ul className="space-y-2 text-sm">
            {[
              ['About Us', '/about'],
              ['Contact Us', '/contact'],
              ['FAQs', '/faq'],
              ['Shipping Policy', '/shipping-policy'],
              ['Return Policy', '/return-policy'],
              ['Privacy Policy', '/privacy-policy'],
              ['Terms & Conditions', '/terms'],
            ].map(([label, to]) => (
              <li key={to}>
                <Link to={to} className="transition hover:text-electric">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">
            Contact Info
          </h3>
          <ul className="space-y-3 text-sm text-slate-400">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
              <span>{settings?.businessAddress}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-electric" />
              <span>{settings?.supportPhone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-electric" />
              <span>{settings?.supportEmail}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-app flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-400 sm:flex-row">
          <p>© {year} Paint &amp; Power. All rights reserved.</p>
          <p>Prices shown in INR (₹) inclusive of applicable GST.</p>
        </div>
      </div>
    </footer>
  );
}
