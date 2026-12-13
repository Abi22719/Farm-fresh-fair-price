import { useState } from 'react';
import { Loader2, MailCheck, AlertCircle } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { api } from '../api/client';
import { isValidEmail } from '../utils/validation';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [serverError, setServerError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldError('');
    setServerError('');

    if (!isValidEmail(email)) {
      setFieldError('Please enter a valid email address.');
      return;
    }

    setBusy(true);
    try {
      const res = await api.forgotPassword(email.trim());
      setSubmittedMsg(res.message);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      badge="Password Recovery"
      title="Reset Your Farm Fresh Fair Price Password"
      subtitle="Enter your registered email address and we will issue secure password reset instructions."
    >
      <div className="space-y-6">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#143627]">
            Forgot Password
          </h2>
          <p className="text-xs sm:text-sm text-[#526B5D] mt-1">
            Applies to Customer, Farmer, and Administrator accounts.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        {submittedMsg ? (
          <div className="p-6 rounded-2xl bg-[#EDF5F0] border border-[#B7E4C7] space-y-3 text-center">
            <MailCheck className="w-10 h-10 text-[#1B4332] mx-auto" />
            <h3 className="font-display font-bold text-lg text-[#143627]">
              Check Your Email
            </h3>
            <p className="text-sm text-[#4B6356]">{submittedMsg}</p>
            <Link
              to="/login"
              className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-[#1B4332] text-white text-sm font-semibold"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#2D4237] mb-1">
                Registered Email Address *
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                  fieldError ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
                }`}
              />
              {fieldError && <p className="text-xs text-red-600 mt-1">{fieldError}</p>}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{busy ? 'Sending Instructions...' : 'Send Reset Instructions'}</span>
            </button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
