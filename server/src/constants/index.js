export const ROLES = {
  CUSTOMER: 'customer',
  ADMIN: 'admin',
};

export const ORDER_STATUS = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURN_REQUESTED: 'Return Requested',
  RETURNED: 'Returned',
};

export const PAYMENT_STATUS = {
  PENDING: 'Pending',
  PAID: 'Paid',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
  PARTIALLY_REFUNDED: 'Partially Refunded',
};

export const PAYMENT_METHODS = {
  COD: 'COD',
  RAZORPAY: 'RAZORPAY',
};

export const ALLOWED_ORDER_TRANSITIONS = {
  Pending: ['Confirmed', 'Processing', 'Cancelled'],
  Confirmed: ['Processing', 'Packed', 'Cancelled'],
  Processing: ['Packed', 'Shipped', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for Delivery', 'Delivered'],
  'Out for Delivery': ['Delivered'],
  Delivered: ['Return Requested'],
  'Return Requested': ['Returned', 'Delivered'],
  Returned: [],
  Cancelled: [],
};

export const CUSTOMER_CANCELLABLE_STATUSES = ['Pending', 'Confirmed', 'Processing'];

export const COOKIE_NAMES = {
  ACCESS: 'pp_access',
  REFRESH: 'pp_refresh',
  CSRF: 'pp_csrf',
};

export const DEFAULT_STORE_SETTINGS = {
  key: 'default',
  storeName: 'Paint & Power',
  tagline: 'Color Your World. Power Your Life.',
  supportEmail: 'support@paintandpower.example',
  supportPhone: '+91-00000-00000',
  businessAddress: 'Demo Industrial Estate, Phase II, Bengaluru, Karnataka 560058, India',
  isDemoContact: true,
  freeShippingThresholdPaise: 249900, // ₹2,499
  standardShippingChargePaise: 14900, // ₹149
  taxRatePercent: 18,
  announcementBar: {
    enabled: true,
    message: 'Free delivery across India on orders above ₹2,499! Use code WELCOME10 for 10% off your first order.',
    ctaLabel: 'Shop Offers',
    ctaLink: '/offers',
  },
  returnPolicyDays: 7,
  codEnabled: true,
  razorpayEnabled: false,
  invoicePrefix: 'PP-INV',
  gstNumber: '',
};
