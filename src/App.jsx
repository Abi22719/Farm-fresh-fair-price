import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import MarketplacePage from './pages/MarketplacePage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import AuthPortalChoicePage from './pages/AuthPortalChoicePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProtectedRoute from './components/ProtectedRoute';
import CustomerDashboard from './pages/CustomerDashboard';
import FarmerDashboard from './pages/FarmerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import OrderTrackingPage from './pages/OrderTrackingPage';
import NotificationsAndComplaintsPage from './pages/NotificationsAndComplaintsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/marketplace" element={<MarketplacePage />} />
      <Route path="/products/:id" element={<ProductDetailsPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/order-confirmation/:orderCode" element={<OrderConfirmationPage />} />
      <Route path="/track-order" element={<OrderTrackingPage />} />
      <Route path="/track-order/:orderCode" element={<OrderTrackingPage />} />

      {/* Role-Protected Notifications & Complaints */}
      <Route
        path="/notifications"
        element={
          <ProtectedRoute allowedRoles={['customer', 'farmer', 'admin']}>
            <NotificationsAndComplaintsPage initialSection="notifications" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/complaints"
        element={
          <ProtectedRoute allowedRoles={['customer', 'farmer', 'admin']}>
            <NotificationsAndComplaintsPage initialSection="complaints" />
          </ProtectedRoute>
        }
      />

      {/* Separate Login & Registration Workflows */}
      <Route path="/login" element={<AuthPortalChoicePage mode="login" />} />
      <Route path="/login/customer" element={<LoginPage portal="customer" />} />
      <Route path="/login/farmer" element={<LoginPage portal="farmer" />} />
      <Route path="/login/admin" element={<LoginPage portal="admin" />} />

      <Route path="/register" element={<AuthPortalChoicePage mode="register" />} />
      <Route path="/register/customer" element={<RegisterPage defaultRole="customer" />} />
      <Route path="/register/farmer" element={<RegisterPage defaultRole="farmer" />} />

      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Role-Protected Dashboards */}
      <Route
        path="/dashboard/customer"
        element={
          <ProtectedRoute allowedRoles={['customer', 'admin']}>
            <CustomerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/farmer"
        element={
          <ProtectedRoute allowedRoles={['farmer', 'admin']}>
            <FarmerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
