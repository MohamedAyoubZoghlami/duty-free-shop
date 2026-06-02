import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import Layout from '@/components/Layout';

// Eagerly load the most common pages
import Home from '@/pages/Home';
import Products from '@/pages/Products';
import Login from '@/pages/Login';
import Register from '@/pages/Register';

// Lazy-load everything else
const ProductDetail     = lazy(() => import('@/pages/ProductDetail'));
const VerifyCode        = lazy(() => import('@/pages/VerifyCode'));
const ForgotPassword    = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword     = lazy(() => import('@/pages/ResetPassword'));
const Profile           = lazy(() => import('@/pages/Profile'));
const ReservationHistory = lazy(() => import('@/pages/ReservationHistory'));
const Cart              = lazy(() => import('@/pages/Cart'));
const Checkout          = lazy(() => import('@/pages/Checkout'));
const QrConfirmation    = lazy(() => import('@/pages/QrConfirmation'));
const Privacy           = lazy(() => import('@/pages/Privacy'));
const Terms             = lazy(() => import('@/pages/Terms'));
const About             = lazy(() => import('@/pages/About'));
const Contact           = lazy(() => import('@/pages/Contact'));

// Admin (separate chunk)
const AdminLayout       = lazy(() => import('@/components/AdminLayout'));
const AdminDashboard    = lazy(() => import('@/pages/admin/Dashboard'));
const AdminProducts     = lazy(() => import('@/pages/admin/Products'));
const AdminCategories   = lazy(() => import('@/pages/admin/Categories'));
const AdminReservations = lazy(() => import('@/pages/admin/Reservations'));
const AdminUsers        = lazy(() => import('@/pages/admin/Users'));
const AdminLowStock     = lazy(() => import('@/pages/admin/LowStock'));
const AdminSalesReport  = lazy(() => import('@/pages/admin/SalesReport'));

// Staff (separate chunk)
const StaffDashboard    = lazy(() => import('@/pages/Staff'));

const Wishlist          = lazy(() => import('@/pages/Wishlist'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="w-6 h-6 border-2 border-airport-navy border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="flex flex-col items-center gap-4">
        <img src="/logo.png" alt="Logo" className="w-10 h-10 rounded-xl object-contain" />
        <div className="w-6 h-6 border-2 border-airport-navy border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  );
}

function PrivateRoute({ children, roles }) {
  const { isAuthenticated, isAdmin, isStaff, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles) {
    const roleMap = { admin: isAdmin, staff: isStaff };
    const allowed = roles.some((r) => roleMap[r] || r === 'any');
    if (!allowed) return <Navigate to="/" replace />;
  }
  return children;
}

function Lazy({ children }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Public */}
          <Route index element={<Home />} />
          <Route path="products" element={<Products />} />
          <Route path="products/:id" element={<Lazy><ProductDetail /></Lazy>} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="verify-code"     element={<Lazy><VerifyCode /></Lazy>} />
          <Route path="forgot-password" element={<Lazy><ForgotPassword /></Lazy>} />
          <Route path="reset-password" element={<Lazy><ResetPassword /></Lazy>} />
          <Route path="about"   element={<Lazy><About /></Lazy>} />
          <Route path="contact" element={<Lazy><Contact /></Lazy>} />
          <Route path="privacy" element={<Lazy><Privacy /></Lazy>} />
          <Route path="terms"   element={<Lazy><Terms /></Lazy>} />

          {/* Protected — any authenticated user */}
          <Route path="cart" element={
            <PrivateRoute>
              <Lazy><Cart /></Lazy>
            </PrivateRoute>
          } />
          <Route path="checkout" element={
            <PrivateRoute>
              <Lazy><Checkout /></Lazy>
            </PrivateRoute>
          } />
          <Route path="reservations/:id/confirmation" element={
            <PrivateRoute>
              <Lazy><QrConfirmation /></Lazy>
            </PrivateRoute>
          } />
          <Route path="reservations" element={
            <PrivateRoute>
              <Lazy><ReservationHistory /></Lazy>
            </PrivateRoute>
          } />
          <Route path="profile" element={
            <PrivateRoute>
              <Lazy><Profile /></Lazy>
            </PrivateRoute>
          } />
          <Route path="wishlist" element={
            <PrivateRoute>
              <Lazy><Wishlist /></Lazy>
            </PrivateRoute>
          } />
        </Route>

        {/* Staff portal (admin + staff) */}
        <Route path="/staff" element={
          <PrivateRoute roles={['admin', 'staff']}>
            <Lazy><StaffDashboard /></Lazy>
          </PrivateRoute>
        } />

        {/* Admin portal (admin only) */}
        <Route path="/admin" element={
          <PrivateRoute roles={['admin']}>
            <Lazy><AdminLayout /></Lazy>
          </PrivateRoute>
        }>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard"    element={<Lazy><AdminDashboard /></Lazy>} />
          <Route path="products"     element={<Lazy><AdminProducts /></Lazy>} />
          <Route path="categories"   element={<Lazy><AdminCategories /></Lazy>} />
          <Route path="reservations" element={<Lazy><AdminReservations /></Lazy>} />
          <Route path="users"        element={<Lazy><AdminUsers /></Lazy>} />
          <Route path="low-stock"    element={<Lazy><AdminLowStock /></Lazy>} />
          <Route path="reports"      element={<Lazy><AdminSalesReport /></Lazy>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}
