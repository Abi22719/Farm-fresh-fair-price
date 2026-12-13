import { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { getDashboardPath, useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import {
  AGRICULTURAL_CATEGORIES,
  evaluatePasswordStrength,
  isValidMobile,
  validateRegistrationForm,
} from '../utils/validation';

export default function RegisterPage({ defaultRole = 'customer' }) {
  const navigate = useNavigate();
  const { user, authLoading, authConfig, register } = useAuth();

  const [role, setRole] = useState(defaultRole);
  const [form, setForm] = useState({
    fullName: '',
    mobileNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    address: '',
    farmName: '',
    farmLocation: '',
    farmingExperience: '',
    productCategories: ['Vegetables'],
  });

  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Mobile OTP state (active when OTP is configured on the server)
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpToken, setOtpToken] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMessage, setOtpMessage] = useState('');

  useEffect(() => {
    setRole(defaultRole);
    setFieldErrors({});
    setServerError('');
  }, [defaultRole]);

  if (!authLoading && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  const strength = evaluatePasswordStrength(form.password);
  const otpRequired = Boolean(authConfig?.otpEnabled);

  const toggleCategory = (cat) => {
    setForm((prev) => {
      const exists = prev.productCategories.includes(cat);
      const next = exists
        ? prev.productCategories.filter((c) => c !== cat)
        : [...prev.productCategories, cat];
      return { ...prev, productCategories: next };
    });
  };

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    navigate(nextRole === 'farmer' ? '/register/farmer' : '/register/customer', {
      replace: true,
    });
  };

  const handleSendOtp = async () => {
    setOtpMessage('');
    setServerError('');
    if (!isValidMobile(form.mobileNumber)) {
      setFieldErrors((prev) => ({
        ...prev,
        mobileNumber: 'Enter a valid 10–15 digit mobile number first.',
      }));
      return;
    }
    setOtpBusy(true);
    try {
      const res = await api.sendOtp(form.mobileNumber);
      setOtpSent(true);
      setOtpVerified(false);
      setOtpToken('');
      setOtpMessage(res.message);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setOtpMessage('');
    setServerError('');
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setOtpMessage('Enter the 6-digit verification code.');
      return;
    }
    setOtpBusy(true);
    try {
      const res = await api.verifyOtp(form.mobileNumber, otpCode.trim());
      setOtpVerified(true);
      setOtpToken(res.otpVerificationToken);
      setOtpMessage(res.message);
      setFieldErrors((prev) => ({ ...prev, mobileNumber: undefined }));
    } catch (err) {
      setServerError(err.message);
    } finally {
      setOtpBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errs = validateRegistrationForm(form, role, otpRequired, otpVerified);
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await register(role, {
        ...form,
        role,
        otpVerificationToken: otpRequired ? otpToken : undefined,
      });
      setSuccessMsg('Account created successfully! Redirecting to your dashboard...');
      setTimeout(() => {
        navigate(res.redirectTo || getDashboardPath(res.user.role), { replace: true });
      }, 350);
    } catch (err) {
      setServerError(err.message || 'Unable to register. Please verify your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const isFarmer = role === 'farmer';

  return (
    <AuthShell
      badge={isFarmer ? 'Farmer Onboarding' : 'Customer Sign Up'}
      title={
        isFarmer
          ? 'Register Your Farm for Verified Direct Settlement'
          : 'Create Your Farm Fresh Fair Price Account'
      }
      subtitle={
        isFarmer
          ? 'Set up your direct farmer profile with your farm location, experience, and seasonal crop categories.'
          : 'Order morning-harvested produce, save with Smart Food Rescue, and support local growers directly.'
      }
    >
      <div className="space-y-5">
        {/* Separate Registration Workflow Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]">
          <button
            type="button"
            onClick={() => handleRoleSwitch('customer')}
            className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              !isFarmer
                ? 'bg-[#1B4332] text-white shadow-xs'
                : 'text-[#4B6356] hover:text-[#143627]'
            }`}
          >
            Customer Registration
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch('farmer')}
            className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              isFarmer
                ? 'bg-[#1B4332] text-white shadow-xs'
                : 'text-[#4B6356] hover:text-[#143627]'
            }`}
          >
            Farmer Registration
          </button>
        </div>

        <div>
          <h2 className="font-display font-bold text-2xl text-[#143627]">
            {isFarmer ? 'Farmer Partner Registration' : 'Customer Registration'}
          </h2>
          <p className="text-xs sm:text-sm text-[#526B5D] mt-0.5">
            All fields marked with * are required. Duplicate emails or mobile numbers are prevented.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-[#EDF5F0] border border-[#B7E4C7] text-xs sm:text-sm text-[#1B4332] flex items-center gap-2 font-medium"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Enter full name"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                  fieldErrors.fullName ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
                }`}
              />
              {fieldErrors.fullName && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.fullName}</p>
              )}
            </div>

            {/* User Role */}
            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                User Role *
              </label>
              <select
                value={role}
                onChange={(e) => handleRoleSwitch(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] bg-white text-sm font-medium text-[#143627] focus:outline-none focus:border-[#1B4332]"
              >
                <option value="customer">Customer</option>
                <option value="farmer">Farmer</option>
              </select>
            </div>
          </div>

          {/* Email & Mobile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                  fieldErrors.email ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
                }`}
              />
              {fieldErrors.email && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Mobile Number *
              </label>
              <div className="flex gap-2">
                <input
                  type="tel"
                  required
                  value={form.mobileNumber}
                  onChange={(e) => {
                    setForm({ ...form, mobileNumber: e.target.value });
                    setOtpVerified(false);
                    setOtpToken('');
                  }}
                  placeholder="+15551234567"
                  className={`flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                    fieldErrors.mobileNumber
                      ? 'border-red-400'
                      : 'border-[#DCE8E0] focus:border-[#1B4332]'
                  }`}
                />
                {otpRequired && !otpVerified && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpBusy}
                    className="px-3 py-2 rounded-xl bg-[#EDF5F0] hover:bg-[#DCE8E0] text-[#1B4332] text-xs font-bold shrink-0 cursor-pointer"
                  >
                    {otpBusy ? '...' : otpSent ? 'Resend' : 'Send OTP'}
                  </button>
                )}
              </div>
              {fieldErrors.mobileNumber && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.mobileNumber}</p>
              )}
            </div>
          </div>

          {/* Mobile OTP Verification Panel (renders dynamically if OTP is configured) */}
          {otpRequired ? (
            <div className="p-3.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#143627]">
                  <Smartphone className="w-4 h-4 text-[#2D6A4F]" />
                  Mobile OTP Verification Required
                </span>
                {otpVerified && (
                  <span className="inline-flex items-center gap-1 text-[#1B4332] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified
                  </span>
                )}
              </div>

              {otpSent && !otpVerified && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="flex-1 px-3 py-2 rounded-lg border border-[#DCE8E0] bg-white text-sm focus:outline-none focus:border-[#1B4332]"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={otpBusy}
                    className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-xs font-bold cursor-pointer"
                  >
                    Verify Code
                  </button>
                </div>
              )}
              {otpMessage && <p className="text-xs text-[#2D6A4F]">{otpMessage}</p>}
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8] flex items-center gap-2 text-[11px] text-[#526B5D]">
              <Smartphone className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
              <span>
                Mobile OTP gateway is optional (not configured on this server); valid mobile format is still enforced.
              </span>
            </div>
          )}

          {/* Address */}
          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">
              Address *
            </label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Street address, city, postal code"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                fieldErrors.address ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
              }`}
            />
            {fieldErrors.address && (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.address}</p>
            )}
          </div>

          {/* Farmer-Specific Additional Fields */}
          {isFarmer && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#EDF5F0] border border-[#C7DFD0] space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1B4332]">
                <ShieldCheck className="w-4 h-4" />
                <span>Farm &amp; Harvest Details</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                    Farm Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.farmName}
                    onChange={(e) => setForm({ ...form, farmName: e.target.value })}
                    placeholder="e.g. Green Valley Organics"
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm focus:outline-none ${
                      fieldErrors.farmName ? 'border-red-400' : 'border-[#C7DFD0] focus:border-[#1B4332]'
                    }`}
                  />
                  {fieldErrors.farmName && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.farmName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                    Farm Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.farmLocation}
                    onChange={(e) => setForm({ ...form, farmLocation: e.target.value })}
                    placeholder="e.g. Nashik Valley"
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm focus:outline-none ${
                      fieldErrors.farmLocation
                        ? 'border-red-400'
                        : 'border-[#C7DFD0] focus:border-[#1B4332]'
                    }`}
                  />
                  {fieldErrors.farmLocation && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.farmLocation}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Farming Experience (Years) *
                </label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  required
                  value={form.farmingExperience}
                  onChange={(e) => setForm({ ...form, farmingExperience: e.target.value })}
                  placeholder="e.g. 12"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm focus:outline-none ${
                    fieldErrors.farmingExperience
                      ? 'border-red-400'
                      : 'border-[#C7DFD0] focus:border-[#1B4332]'
                  }`}
                />
                {fieldErrors.farmingExperience && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.farmingExperience}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-2">
                  Agricultural Product Categories *
                </label>
                <div className="flex flex-wrap gap-2">
                  {AGRICULTURAL_CATEGORIES.map((cat) => {
                    const checked = form.productCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#1B4332] text-white border-[#1B4332]'
                            : 'bg-white text-[#2D4237] border-[#C7DFD0] hover:border-[#1B4332]'
                        }`}
                      >
                        {checked ? `✓ ${cat}` : cat}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.productCategories && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.productCategories}</p>
                )}
              </div>
            </div>
          )}

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 8 chars, mixed case + symbol"
                  className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border text-sm focus:outline-none ${
                    fieldErrors.password
                      ? 'border-red-400'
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

            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Confirm Password *
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                  fieldErrors.confirmPassword
                    ? 'border-red-400'
                    : 'border-[#DCE8E0] focus:border-[#1B4332]'
                }`}
              />
              {fieldErrors.confirmPassword && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          {/* Password Strength Meter */}
          {form.password && (
            <div className="p-3 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8] space-y-2">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 flex-1 rounded-full ${
                      strength.score >= step
                        ? strength.isStrong
                          ? 'bg-[#1B4332]'
                          : 'bg-[#52B788]'
                        : 'bg-[#DCE8E0]'
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#526B5D]">
                <span className={strength.checks.minLength ? 'text-[#1B4332] font-semibold' : ''}>
                  • 8+ characters
                </span>
                <span className={strength.checks.hasUpper ? 'text-[#1B4332] font-semibold' : ''}>
                  • Uppercase
                </span>
                <span className={strength.checks.hasLower ? 'text-[#1B4332] font-semibold' : ''}>
                  • Lowercase
                </span>
                <span className={strength.checks.hasNumber ? 'text-[#1B4332] font-semibold' : ''}>
                  • Number
                </span>
                <span className={strength.checks.hasSpecial ? 'text-[#1B4332] font-semibold' : ''}>
                  • Special character
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {submitting
                ? 'Creating Account...'
                : isFarmer
                  ? 'Register Farmer Account'
                  : 'Register Customer Account'}
            </span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#E5EFE8] text-xs sm:text-sm text-[#526B5D] flex items-center justify-between">
          <span>Already have an account?</span>
          <Link
            to={isFarmer ? '/login/farmer' : '/login/customer'}
            className="font-bold text-[#1B4332] hover:underline"
          >
            Sign in instead →
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
