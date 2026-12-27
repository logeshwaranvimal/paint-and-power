import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { calcDiscountPercent, formatINR } from '../utils/format';
import { ProductCard } from '../components/product/ProductCard';
import { ProtectedRoute } from '../routes/Guards';
import authReducer from '../store/authSlice';
import cartReducer from '../store/cartSlice';
import wishlistReducer from '../store/wishlistSlice';
import uiReducer from '../store/uiSlice';
import checkoutReducer from '../store/checkoutSlice';

function renderWithStore(ui, preloadedState = {}, initialEntries = ['/']) {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      cart: cartReducer,
      wishlist: wishlistReducer,
      ui: uiReducer,
      checkout: checkoutReducer,
    },
    preloadedState,
  });

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={initialEntries} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{ui}</MemoryRouter>
    </Provider>
  );
}

describe('Formatting utilities', () => {
  it('formats paise into INR currency cleanly', () => {
    expect(formatINR(129900)).toBe('₹1,299');
    expect(formatINR(249900)).toBe('₹2,499');
  });

  it('calculates discount percentage accurately', () => {
    expect(calcDiscountPercent(120000, 150000)).toBe(20);
    expect(calcDiscountPercent(100000, null)).toBe(0);
    expect(calcDiscountPercent(150000, 120000)).toBe(0);
  });
});

describe('ProductCard component', () => {
  it('renders product details, discount badge, and Add button', () => {
    const product = {
      _id: '660000000000000000000001',
      name: 'ApexHue Velvet Paint',
      slug: 'apexhue-velvet-paint',
      sku: 'PNP-PNT-001',
      brandId: { name: 'ApexHue Paints' },
      categoryId: { name: 'Paints' },
      pricePaise: 120000,
      originalPricePaise: 150000,
      stock: 10,
      averageRating: 4.5,
      reviewCount: 4,
      images: [{ url: '/images/cat-paints.jpg', isPrimary: true }],
    };

    renderWithStore(<ProductCard product={product} />);
    expect(screen.getByText('ApexHue Velvet Paint')).toBeInTheDocument();
    expect(screen.getByText('ApexHue Paints')).toBeInTheDocument();
    expect(screen.getByText('-20%')).toBeInTheDocument();
    expect(screen.getByText('₹1,200')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add apexhue velvet paint to cart/i })).toBeEnabled();
  });

  it('disables Add button when product is out of stock', () => {
    const product = {
      _id: '660000000000000000000002',
      name: 'Dust Respirator',
      slug: 'dust-respirator',
      sku: 'PNP-SAF-004',
      pricePaise: 79900,
      stock: 0,
      averageRating: 0,
      reviewCount: 0,
      images: [{ url: '/images/cat-safety.jpg', isPrimary: true }],
    };

    renderWithStore(<ProductCard product={product} />);
    expect(screen.getByRole('button', { name: /add dust respirator to cart/i })).toBeDisabled();
  });
});

describe('ProtectedRoute guard', () => {
  it('redirects unauthenticated users to /login', () => {
    renderWithStore(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/account" element={<div>Secret Account</div>} />
        </Route>
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>,
      {
        auth: { user: null, isAuthenticated: false, initialized: true, loading: false, error: null },
      },
      ['/account']
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Secret Account')).not.toBeInTheDocument();
  });
});
