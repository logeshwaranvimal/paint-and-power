import { Star } from 'lucide-react';

export function StarRating({ rating = 0, count = null, size = 'sm', showValue = false }) {
  const iconSize = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const rounded = Math.round(Number(rating || 0) * 2) / 2;

  return (
    <div className="inline-flex items-center gap-1" aria-label={`Rated ${rating} out of 5`}>
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = rounded >= star;
          return (
            <Star
              key={star}
              className={`${iconSize} ${
                filled ? 'fill-amber-400 text-amber-400' : 'fill-slate-100 text-slate-300'
              }`}
            />
          );
        })}
      </div>
      {showValue && rating > 0 && (
        <span className="ml-0.5 text-xs font-semibold text-slate-700">{Number(rating).toFixed(1)}</span>
      )}
      {count !== null && (
        <span className="text-xs text-muted">({count})</span>
      )}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="card overflow-hidden p-3">
      <Skeleton className="mb-3 aspect-square w-full rounded-lg" />
      <Skeleton className="mb-2 h-3 w-1/3" />
      <Skeleton className="mb-2 h-4 w-4/5" />
      <Skeleton className="mb-3 h-3 w-1/2" />
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="mb-1.5 text-lg font-semibold text-navy">{title}</h3>
      {description && <p className="mb-6 max-w-md text-sm text-muted">{description}</p>}
      {action}
    </div>
  );
}
