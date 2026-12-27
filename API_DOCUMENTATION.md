# Paint & Power — REST API Documentation

Base URL: `/api/v1`

## Response Format
```json
{
  "success": true,
  "message": "Human readable summary",
  "data": {},
  "pagination": {
    "page": 1,
    "limit": 12,
    "total": 44,
    "totalPages": 4
  },
  "requestId": "uuid-v4"
}
```
Error format:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Invalid email address" }],
  "requestId": "uuid-v4"
}
```

> **Monetary values**: All prices and totals are returned as **integer paise** (`100` = `₹1.00`).
> **CSRF**: State-changing cookie-authenticated requests include header `X-CSRF-Token` matching cookie `pp_csrf`.

## System Endpoints
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Liveness probe |
| GET | `/ready` | Public | Readiness probe (MongoDB connection status) |
| GET | `/settings/public` | Public | Non-sensitive storefront configuration |

## Authentication (`/auth`)
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register customer account (forces role `customer`) |
| POST | `/auth/login` | Public | Login, set HttpOnly cookies & CSRF token |
| POST | `/auth/logout` | Auth/Cookie | Revoke current session & clear cookies |
| POST | `/auth/refresh` | Refresh Cookie | Rotate refresh token & issue new access token |
| GET | `/auth/me` | Auth | Current authenticated user profile |
| POST | `/auth/forgot-password` | Public | Generate hashed reset token (email when SMTP configured) |
| POST | `/auth/reset-password` | Public | Reset password & revoke all active sessions |
| POST | `/auth/verify-email` | Public | Verify email token |
| POST | `/auth/change-password` | Auth | Change password & revoke other sessions |

## Catalog (`/products`, `/categories`, `/brands`)
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/products` | Public | Search, filter (`category`, `brand`, `minPrice`, `maxPrice`, `minRating`, `inStock`, `featured`, `onOffer`), sort, paginate |
| GET | `/products/featured` | Public | Featured, best-seller, new-arrival, and offer sections |
| GET | `/products/:slug` | Public | Full product details with variants, specs, rating distribution |
| GET | `/products/:slug/related` | Public | Related products in same category |
| GET | `/categories` | Public | Active categories with product counts |
| GET | `/categories/:slug` | Public | Single category details |
| GET | `/brands` | Public | Active brands with product counts |

## Cart (`/cart`) & Wishlist (`/wishlist`)
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/cart` | Auth | Server-computed cart totals & coupon state |
| POST | `/cart/items` | Auth | Add item/variant (stock checked) |
| PATCH | `/cart/items/:itemId` | Auth | Update item quantity (stock checked) |
| DELETE | `/cart/items/:itemId` | Auth | Remove item |
| DELETE | `/cart` | Auth | Clear cart |
| POST | `/cart/merge` | Auth | Merge guest cart items into account cart |
| POST | `/cart/coupon` | Auth | Validate & apply coupon code |
| DELETE | `/cart/coupon` | Auth | Remove applied coupon |
| GET | `/wishlist` | Auth | Fetch wishlist products |
| POST | `/wishlist/items` | Auth | Add product to wishlist (idempotent) |
| DELETE | `/wishlist/items/:productId` | Auth | Remove product from wishlist |
| POST | `/wishlist/merge` | Auth | Merge guest wishlist into account wishlist |

## User Profile & Addresses (`/users`)
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/users/profile` | Auth | Get profile |
| PATCH | `/users/profile` | Auth | Update name/phone |
| GET | `/users/addresses` | Auth | List saved addresses |
| POST | `/users/addresses` | Auth | Add address (Indian mobile & PIN validation) |
| PATCH | `/users/addresses/:id` | Auth | Update owned address / set default |
| DELETE | `/users/addresses/:id` | Auth | Delete owned address |

## Orders (`/orders`) & Payments (`/payments`)
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/orders` | Auth | Create order (transactional, idempotency key required) |
| GET | `/orders` | Auth | Customer order history |
| GET | `/orders/:id` | Auth | Owned order detail & tracking |
| GET | `/orders/:id/invoice` | Auth | Download PDF invoice (owner or admin) |
| POST | `/orders/:id/cancel` | Auth | Cancel eligible order & idempotently restore stock |
| POST | `/orders/:id/return` | Auth | Request return for delivered order |
| POST | `/payments/create` | Auth | Create Razorpay order (if configured) |
| POST | `/payments/verify` | Auth | Verify Razorpay HMAC signature & mark paid |
| POST | `/payments/webhook` | Public (HMAC) | Idempotent Razorpay webhook receiver |

## Reviews (`/products/:productId/reviews`, `/reviews`) & Support
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/products/:productId/reviews` | Public | Approved paginated reviews & distribution |
| POST | `/products/:productId/reviews` | Auth | Submit review (verified delivered purchase required) |
| PATCH | `/reviews/:id` | Auth | Edit owned review |
| DELETE | `/reviews/:id` | Auth | Delete owned review (or admin) |
| POST | `/contact` | Public | Submit contact message (rate-limited, honeypot) |
| POST | `/newsletter/subscribe` | Public | Subscribe email (duplicate-safe) |
| POST | `/newsletter/unsubscribe` | Public | Unsubscribe email |

## Admin (`/admin`) — Requires `role === 'admin'`
- `GET /admin/analytics` (date-range KPIs & chart series)
- `GET /admin/audit-logs`
- `POST /admin/uploads/image` (Multer + magic-byte validation, local/Cloudinary)
- `GET/POST/PATCH/DELETE /admin/products` (`/:id`)
- `GET/POST/PATCH/DELETE /admin/categories` (`/:id`)
- `GET/POST/PATCH/DELETE /admin/brands` (`/:id`)
- `GET /admin/inventory`, `POST /admin/inventory/adjust`, `GET /admin/inventory/movements`
- `GET /admin/orders`, `GET /admin/orders/:id`, `PATCH /admin/orders/:id/status`
- `GET /admin/customers`, `GET /admin/customers/:id`, `PATCH /admin/customers/:id/status`
- `GET/POST/PATCH/DELETE /admin/coupons` (`/:id`)
- `GET /admin/reviews`, `PATCH /admin/reviews/:id/moderate`, `DELETE /admin/reviews/:id`
- `GET /admin/messages`, `PATCH /admin/messages/:id`
- `GET /admin/reports` (sales/inventory/top products CSV/JSON)
- `GET/PATCH /admin/settings`
