import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { api } from '../api/client';
import { evaluatePasswordStrength } from '../utils/validation';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';

  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [doneMsg, setDoneMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token.trim()) {
      setError('A valid password reset token is required.');
      return;
    }
    const strength = evaluatePasswordStrength(password);
    if (!strength.isStrong) {
      setError('Password must be 8+ characters with uppercase, lowercase, number, and special character.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }

    setBusy(true);
    try {
      const res = await api.resetPassword({
        token: token.trim(),
        password,
        confirmPassword,
      });
      setDoneMsg(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      badge="Set New Password"
      title="Choose a Strong New Password"
      subtitle="Your new password is hashed securely with bcrypt before storage."
    >
      <div className="space-y-6">
        <h2 className="font-display font-bold text-2xl text-[#143627]">
          Reset Password
        </h2>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {doneMsg ? (
          <div className="p-6 rounded-2xl bg-[#EDF5F0] border border-[#B7E4C7] space-y-3 text-center">
            <CheckCircle2 className="w-10 h-10 text-[#1B4332] mx-auto" />
            <h3 className="font-display font-bold text-lg text-[#143627]">
              Password Updated
            </h3>
            <p className="text-sm text-[#4B6356]">{doneMsg}</p>
            <Link
              to="/login"
              className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-[#1B4332] text-white text-sm font-semibold"
            >
              Sign In Now
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!initialToken && (
              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Reset Token *
                </label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste reset token"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                New Password *
              </label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, mixed case + symbol"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B8074] cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Confirm New Password *
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Update Password</span>
            </button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
