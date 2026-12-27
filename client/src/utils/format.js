export function formatINR(paise, { showDecimals = false } = {}) {
  const value = Number(paise || 0) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(value);
}

export function calcDiscountPercent(pricePaise, originalPricePaise) {
  if (!originalPricePaise || originalPricePaise <= pricePaise) return 0;
  return Math.round(((originalPricePaise - pricePaise) / originalPricePaise) * 100);
}

export function formatDate(dateInput) {
  if (!dateInput) return '—';
  return new Date(dateInput).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  return new Date(dateInput).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getPrimaryImage(product) {
  if (!product) return '/images/cat-hardware.jpg';
  if (typeof product.image === 'string' && product.image) return product.image;
  const imgs = product.images || [];
  const primary = imgs.find((i) => i.isPrimary) || imgs[0];
  return primary?.url || '/images/cat-hardware.jpg';
}

export function getOrderStatusBadgeClass(status) {
  switch (status) {
    case 'Delivered':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'Shipped':
    case 'Out for Delivery':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'Confirmed':
    case 'Processing':
    case 'Packed':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Cancelled':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'Return Requested':
    case 'Returned':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getPaymentStatusBadgeClass(status) {
  switch (status) {
    case 'Paid':
      return 'bg-green-100 text-green-800';
    case 'Failed':
      return 'bg-red-100 text-red-800';
    case 'Refunded':
    case 'Partially Refunded':
      return 'bg-amber-100 text-amber-800';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}
