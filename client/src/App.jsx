import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { checkAuth } from './store/authSlice';
import { fetchCart } from './store/cartSlice';
import { fetchWishlist } from './store/wishlistSlice';
import { fetchPublicSettings } from './store/uiSlice';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { CustomerLayout } from './layouts/CustomerLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { AdminRoute, ProtectedRoute } from './routes/Guards';

// Code-split routes
const HomePage = lazy(() => import('./pages/customer/HomePage').then((m) => ({ default: m.HomePage })));
const ShopPage = lazy(() => import('./pages/customer/ShopPage').then((m) => ({ default: m.ShopPage })));
const ProductDetailsPage = lazy(() => import('./pages/customer/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage })));
const CartPage = lazy(() => import('./pages/customer/CartPage').then((m) => ({ default: m.CartPage })));
const WishlistPage = lazy(() => import('./pages/customer/WishlistPage').then((m) => ({ default: m.WishlistPage })));
const CheckoutPage = lazy(() => import('./pages/customer/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const OrderSuccessPage = lazy(() => import('./pages/customer/CheckoutPage').then((m) => ({ default: m.OrderSuccessPage })));
const AccountLayout = lazy(() => import('./pages/customer/AccountPages').then((m) => ({ default: m.AccountLayout })));
const AccountOverviewPage = lazy(() => import('./pages/customer/AccountPages').then((m) => ({ default: m.AccountOverviewPage })));
const AccountProfilePage = lazy(() => import('./pages/customer/AccountPages').then((m) => ({ default: m.AccountProfilePage })));
const AccountAddressesPage = lazy(() => import('./pages/customer/AccountPages').then((m) => ({ default: m.AccountAddressesPage })));
const AccountOrdersPage = lazy(() => import('./pages/customer/AccountPages').then((m) => ({ default: m.AccountOrdersPage })));
const OrderDetailPage = lazy(() => import('./pages/customer/AccountPages').then((m) => ({ default: m.OrderDetailPage })));
const AccountSecurityPage = lazy(() => import('./pages/customer/AccountPages').then((m) => ({ default: m.AccountSecurityPage })));
const AboutPage = lazy(() => import('./pages/customer/StaticPages').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/customer/StaticPages').then((m) => ({ default: m.ContactPage })));
const FAQPage = lazy(() => import('./pages/customer/StaticPages').then((m) => ({ default: m.FAQPage })));
const PolicyPage = lazy(() => import('./pages/customer/StaticPages').then((m) => ({ default: m.PolicyPage })));
const UnauthorizedPage = lazy(() => import('./pages/customer/StaticPages').then((m) => ({ default: m.UnauthorizedPage })));
const NotFoundPage = lazy(() => import('./pages/customer/StaticPages').then((m) => ({ default: m.NotFoundPage })));

const LoginPage = lazy(() => import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/auth/PasswordPages').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/auth/PasswordPages').then((m) => ({ default: m.ResetPasswordPage })));

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })));
const AdminProductFormPage = lazy(() => import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductFormPage })));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminCategoriesPage })));
const AdminBrandsPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminBrandsPage })));
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminInventoryPage })));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminOrdersPage })));
const AdminOrderDetailPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminOrderDetailPage })));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminCustomersPage })));
const AdminCouponsPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminCouponsPage })));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminReviewsPage })));
const AdminMessagesPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminMessagesPage })));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminReportsPage })));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminSettingsPage })));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

function AppBootstrap({ children }) {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(fetchPublicSettings());
    dispatch(checkAuth()).finally(() => {
      dispatch(fetchCart());
      dispatch(fetchWishlist());
    });
  }, [dispatch]);
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ScrollToTop />
        <AppBootstrap>
          <ErrorBoundary>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                {/* Public & Customer Routes */}
                <Route element={<CustomerLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/search" element={<ShopPage />} />
                  <Route path="/offers" element={<ShopPage presetOnOffer />} />
                  <Route path="/category/:slug" element={<ShopPage />} />
                  <Route path="/product/:slug" element={<ProductDetailsPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faq" element={<FAQPage />} />
                  <Route
                    path="/privacy-policy"
                    element={
                      <PolicyPage
                        title="Privacy Policy"
                        sections={[
                          ['Data We Collect', 'We store only account, shipping address, and order details necessary to fulfill your orders securely.'],
                          ['Authentication Security', 'Passwords are hashed using bcrypt. Session cookies are HttpOnly and never exposed to client scripts.'],
                          ['Payments', 'Card numbers and CVVs are never stored on our servers.'],
                        ]}
                      />
                    }
                  />
                  <Route
                    path="/terms"
                    element={
                      <PolicyPage
                        title="Terms & Conditions"
                        sections={[
                          ['Pricing & Currency', 'All prices are listed in Indian Rupees (INR) and include applicable GST. Totals are recalculated on our server at checkout.'],
                          ['Orders & Availability', 'Order acceptance is subject to real-time stock verification.'],
                          ['Demo Notice', 'Demonstration products and contact details in this environment are placeholders.'],
                        ]}
                      />
                    }
                  />
                  <Route
                    path="/shipping-policy"
                    element={
                      <PolicyPage
                        title="Shipping Policy"
                        sections={[
                          ['Coverage', 'Standard delivery is available across serviceable Indian PIN codes.'],
                          ['Free Delivery', 'Orders meeting the free-shipping threshold (₹2,499 by default) qualify for free standard shipping.'],
                          ['Timelines', 'Orders typically ship within 24–48 business hours and arrive in 3–6 business days.'],
                        ]}
                      />
                    }
                  />
                  <Route
                    path="/return-policy"
                    element={
                      <PolicyPage
                        title="Return & Cancellation Policy"
                        sections={[
                          ['Cancellations', 'Orders in Pending, Confirmed, or Processing status can be cancelled from your account with automatic stock restoration.'],
                          ['Returns', 'Eligible unopened items can be requested for return within 7 days of delivery.'],
                        ]}
                      />
                    }
                  />
                  <Route path="/unauthorized" element={<UnauthorizedPage />} />

                  {/* Protected Customer Routes */}
                  <Route element={<ProtectedRoute />}>
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
                    <Route path="/account" element={<AccountLayout />}>
                      <Route index element={<AccountOverviewPage />} />
                      <Route path="profile" element={<AccountProfilePage />} />
                      <Route path="addresses" element={<AccountAddressesPage />} />
                      <Route path="orders" element={<AccountOrdersPage />} />
                      <Route path="orders/:orderId" element={<OrderDetailPage />} />
                      <Route path="security" element={<AccountSecurityPage />} />
                    </Route>
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Protected Admin Routes */}
                <Route element={<AdminRoute />}>
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboardPage />} />
                    <Route path="products" element={<AdminProductsPage />} />
                    <Route path="products/new" element={<AdminProductFormPage />} />
                    <Route path="products/:id/edit" element={<AdminProductFormPage />} />
                    <Route path="categories" element={<AdminCategoriesPage />} />
                    <Route path="brands" element={<AdminBrandsPage />} />
                    <Route path="inventory" element={<AdminInventoryPage />} />
                    <Route path="orders" element={<AdminOrdersPage />} />
                    <Route path="orders/:id" element={<AdminOrderDetailPage />} />
                    <Route path="customers" element={<AdminCustomersPage />} />
                    <Route path="coupons" element={<AdminCouponsPage />} />
                    <Route path="reviews" element={<AdminReviewsPage />} />
                    <Route path="messages" element={<AdminMessagesPage />} />
                    <Route path="reports" element={<AdminReportsPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                  </Route>
                </Route>
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </AppBootstrap>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3200,
            style: { borderRadius: '10px', fontSize: '13px', fontWeight: 500 },
          }}
        />
      </BrowserRouter>
    </MotionConfig>
  );
}
