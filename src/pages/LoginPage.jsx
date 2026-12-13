import { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { getDashboardPath, useAuth } from '../context/AuthContext';
import { isValidEmail } from '../utils/validation';

const PORTAL_META = {
  customer: {
    badge: 'Customer Portal',
    title: 'Welcome Back to Fresh Morning Harvests',
    subtitle:
      'Sign in to review your direct farm orders, delivery tracking, and Smart Food Rescue savings.',
    heading: 'Customer Login',
    registerPath: '/register/customer',
    registerLabel: 'Create a Customer account',
  },
  farmer: {
    badge: 'Farmer Partner Portal',
    title: 'Manage Your Farm Harvests & Direct Payouts',
    subtitle:
      'Sign in to publish fresh produce, track customer orders, and manage your farm profile.',
    heading: 'Farmer Login',
    registerPath: '/register/farmer',
    registerLabel: 'Register your farm',
  },
  admin: {
    badge: 'Administrator Portal',
    title: 'Marketplace Governance & Farm Verification',
    subtitle:
      'Authorized operations access for verifying partner farms and monitoring marketplace health.',
    heading: 'Admin Login',
    registerPath: null,
    registerLabel: null,
  },
};

export default function LoginPage({ portal = 'customer' }) {
  const navigate = useNavigate();
  const { user, authLoading, login } = useAuth();
  const meta = PORTAL_META[portal] || PORTAL_META.customer;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [suggestedPortal, setSuggestedPortal] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setServerError('');
    setFieldErrors({});
    setSuggestedPortal('');
  }, [portal]);

  if (!authLoading && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuggestedPortal('');

    const errs = {};
    if (!isValidEmail(email)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errs.password = 'Please enter your password.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await login(portal, { email: email.trim(), password });
      setSuccessMsg('Signed in successfully! Redirecting to your dashboard...');
      setTimeout(() => {
        navigate(res.redirectTo || getDashboardPath(res.user.role), { replace: true });
      }, 300);
    } catch (err) {
      setServerError(err.message || 'Unable to sign in. Please check your credentials.');
      if (err.data?.actualRole) {
        setSuggestedPortal(err.data.actualRole);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell badge={meta.badge} title={meta.title} subtitle={meta.subtitle}>
      <div className="space-y-6">
        {/* Portal Switcher */}
        <div className="flex flex-wrap items-center gap-2 p-1 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]">
          <Link
            to="/login/customer"
            className={`flex-1 text-center py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              portal === 'customer'
                ? 'bg-[#1B4332] text-white shadow-xs'
                : 'text-[#4B6356] hover:text-[#143627]'
            }`}
          >
            Customer Login
          </Link>
          <Link
            to="/login/farmer"
            className={`flex-1 text-center py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              portal === 'farmer'
                ? 'bg-[#1B4332] text-white shadow-xs'
                : 'text-[#4B6356] hover:text-[#143627]'
            }`}
          >
            Farmer Login
          </Link>
          <Link
            to="/login/admin"
            className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              portal === 'admin'
                ? 'bg-[#1B4332] text-white shadow-xs'
                : 'text-[#4B6356] hover:text-[#143627]'
            }`}
          >
            Admin
          </Link>
        </div>

        <div>
          <h2 className="font-display font-bold text-2xl text-[#143627]">
            {meta.heading}
          </h2>
          <p className="text-xs sm:text-sm text-[#526B5D] mt-1">
            Enter your registered email and password to continue.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p>{serverError}</p>
              {suggestedPortal && (
                <Link
                  to={`/login/${suggestedPortal}`}
                  className="inline-block mt-1 font-bold underline text-red-800"
                >
                  Switch to {suggestedPortal} login portal →
                </Link>
              )}
            </div>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-[#EDF5F0] border border-[#B7E4C7] text-xs sm:text-sm text-[#1B4332] flex items-center gap-2.5 font-medium"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-[#2D4237] mb-1">
              Email Address *
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                fieldErrors.email
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#DCE8E0] focus:border-[#1B4332]'
              }`}
            />
            {fieldErrors.email && (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#2D4237]">
                Password *
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#2D6A4F] hover:text-[#143627] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border text-sm focus:outline-none ${
                  fieldErrors.password
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#DCE8E0] focus:border-[#1B4332]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B8074] hover:text-[#143627] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? 'Signing In...' : `Sign In as ${portal.charAt(0).toUpperCase() + portal.slice(1)}`}</span>
          </button>
        </form>

        {meta.registerPath && (
          <div className="pt-4 border-t border-[#E5EFE8] text-xs sm:text-sm text-[#526B5D] flex items-center justify-between gap-2">
            <span>New to Farm Fresh Fair Price?</span>
            <Link to={meta.registerPath} className="font-bold text-[#1B4332] hover:underline">
              {meta.registerLabel} →
            </Link>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
