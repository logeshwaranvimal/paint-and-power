import { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, MapPin, Paintbrush, Zap } from 'lucide-react';
import { formatINR } from '../../utils/format';

/**
 * Interactive Paint Coverage & Cost Estimator for paint product pages.
 */
export function PaintCalculator({ product, selectedVariant = null, onSelectQuantity }) {
  const [wallArea, setWallArea] = useState(400);
  const [doorsWindows, setDoorsWindows] = useState(2);
  const [coats, setCoats] = useState(2);

  // Parse coverage rate from paintSpecs.coverageArea (e.g. "130–140 sq.ft/L (1 coat)")
  const coveragePerLiter = useMemo(() => {
    const raw = product?.paintSpecs?.coverageArea || '';
    const match = raw.match(/(\d+)/);
    return match ? Math.max(20, Number(match[1])) : 110;
  }, [product]);

  // Parse container size from selected variant (if any) or product paintSpecs (default 4L)
  const containerLiters = useMemo(() => {
    const raw =
      selectedVariant?.attributes?.size ||
      selectedVariant?.label ||
      product?.paintSpecs?.containerSize ||
      '';
    const match = raw.match(/(\d+(\.\d+)?)/);
    return match ? Math.max(0.5, Number(match[1])) : 4;
  }, [selectedVariant, product]);

  const unitPricePaise = selectedVariant ? selectedVariant.pricePaise : (product?.pricePaise || 0);

  const result = useMemo(() => {
    const netArea = Math.max(0, Number(wallArea || 0) - Number(doorsWindows || 0) * 20);
    const totalSqFtToCoat = netArea * Number(coats || 1);
    const litersNeeded = totalSqFtToCoat / coveragePerLiter;
    const packsNeeded = Math.max(1, Math.ceil(litersNeeded / containerLiters));
    return {
      netArea,
      litersNeeded: Math.round(litersNeeded * 10) / 10,
      packsNeeded,
      estimatedCostPaise: packsNeeded * unitPricePaise,
    };
  }, [wallArea, doorsWindows, coats, coveragePerLiter, containerLiters, unitPricePaise]);

  return (
    <div className="rounded-xl border border-primary/20 bg-primary-50/40 p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
          <Paintbrush className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-bold text-navy">Paint Coverage &amp; Cost Estimator</h3>
          <p className="text-xs text-muted">
            Based on ~{coveragePerLiter} sq.ft/L per coat &amp; {containerLiters} L pack
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Wall Area (sq.ft)</label>
          <input
            type="number"
            min="50"
            max="10000"
            value={wallArea}
            onChange={(e) => setWallArea(e.target.value)}
            className="input-field py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Doors &amp; Windows</label>
          <input
            type="number"
            min="0"
            max="30"
            value={doorsWindows}
            onChange={(e) => setDoorsWindows(e.target.value)}
            className="input-field py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Number of Coats</label>
          <select
            value={coats}
            onChange={(e) => setCoats(Number(e.target.value))}
            className="input-field py-2 text-xs"
          >
            <option value={1}>1 Coat (Refresh)</option>
            <option value={2}>2 Coats (Recommended)</option>
            <option value={3}>3 Coats (Dark → Light)</option>
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-3.5 text-xs shadow-sm">
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          <span>
            Net Area: <strong className="text-navy">{result.netArea} sq.ft</strong>
          </span>
          <span>
            Est. Paint: <strong className="text-navy">{result.litersNeeded} L</strong>
          </span>
          <span>
            Recommended: <strong className="text-primary">{result.packsNeeded} pack(s)</strong> (
            {formatINR(result.estimatedCostPaise)})
          </span>
        </div>
        {onSelectQuantity && (
          <button
            type="button"
            onClick={() => onSelectQuantity(result.packsNeeded)}
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-primary-700"
          >
            <Calculator className="h-3.5 w-3.5" /> Apply Qty ({result.packsNeeded})
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Quick Electrical Wire Gauge & Load Recommendation Helper.
 */
export function WireGaugeHelper() {
  const [loadType, setLoadType] = useState('power');

  const recommendations = {
    lighting: {
      label: 'LED Lights, Fans & TV Points (up to 10 A)',
      gauge: '1.0 – 1.5 sq.mm',
      breaker: '6 A – 10 A MCB',
      tip: 'Ideal for bedroom/living-room lighting circuits and ceiling fans.',
    },
    power: {
      label: 'Power Sockets, Fridge, Microwave, Geyser (16 A – 20 A)',
      gauge: '2.5 sq.mm',
      breaker: '16 A – 20 A MCB',
      tip: 'Standard domestic power line wire to minimize heat buildup.',
    },
    heavy: {
      label: 'Split AC (1.5–2 Ton), Induction, Mains (25 A – 32 A)',
      gauge: '4.0 – 6.0 sq.mm',
      breaker: '25 A – 32 A MCB',
      tip: 'Use dedicated FRLS heavy-gauge lines for high-wattage loads.',
    },
  };

  const rec = recommendations[loadType];

  return (
    <div className="rounded-xl border border-electric/30 bg-sky-50/50 p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy text-electric">
          <Zap className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-bold text-navy">Wire Gauge &amp; Load Helper</h3>
          <p className="text-xs text-muted">Quick reference guide (consult a licensed electrician)</p>
        </div>
      </div>

      <select
        value={loadType}
        onChange={(e) => setLoadType(e.target.value)}
        aria-label="Select electrical load type"
        className="input-field py-2 text-xs"
      >
        <option value="lighting">Lighting, Fans &amp; Small Sockets</option>
        <option value="power">Geyser, Fridge, Kitchen Sockets</option>
        <option value="heavy">Split AC, Heavy Appliances &amp; Mains</option>
      </select>

      <div className="mt-3 rounded-lg bg-white p-3.5 text-xs shadow-sm">
        <p className="font-medium text-slate-600">{rec.label}</p>
        <div className="mt-2 flex flex-wrap gap-4">
          <span>
            Suggested Gauge: <strong className="text-primary">{rec.gauge}</strong>
          </span>
          <span>
            Typical Breaker: <strong className="text-navy">{rec.breaker}</strong>
          </span>
        </div>
        <p className="mt-1.5 text-[11px] text-muted">{rec.tip}</p>
      </div>
    </div>
  );
}

/**
 * Indian 6-digit PIN-code delivery estimator (local heuristic for demo storefront).
 */
export function PinCodeChecker() {
  const [pin, setPin] = useState('');
  const [result, setResult] = useState(null);

  const check = (e) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
      setResult({ valid: false, message: 'Enter a valid 6-digit Indian PIN code (e.g., 560001).' });
      return;
    }
    const prefix = Number(cleaned.slice(0, 2));
    // Faster estimate for metro/south hubs, standard otherwise (demo estimate)
    const fast = (prefix >= 56 && prefix <= 60) || (prefix >= 40 && prefix <= 41) || (prefix >= 11 && prefix <= 12);
    const days = fast ? '2–4 business days' : '4–6 business days';
    setResult({
      valid: true,
      days,
      cod: true,
      pin: cleaned,
    });
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
      <form onSubmit={check} className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            placeholder="Enter 6-digit PIN code"
            aria-label="Delivery PIN code"
            className="input-field py-2 pl-9 text-xs"
          />
        </div>
        <button type="submit" className="btn-secondary shrink-0 px-3.5 py-2 text-xs">
          Check Delivery
        </button>
      </form>
      {result && (
        <div className="mt-2.5 text-xs">
          {result.valid ? (
            <p className="flex items-center gap-1.5 text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Estimated delivery to <strong>{result.pin}</strong> in <strong>{result.days}</strong> • COD available
                <span className="ml-1 text-[10px] text-muted">(demo estimate)</span>
              </span>
            </p>
          ) : (
            <p className="text-danger">{result.message}</p>
          )}
        </div>
      )}
    </div>
  );
}
