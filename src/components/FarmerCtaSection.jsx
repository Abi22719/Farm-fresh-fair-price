import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sprout, CheckCircle2, ArrowRight, Loader2 } from 'lucide-react';
import { api } from '../api/client';

export default function FarmerCtaSection() {
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    farmName: '',
    email: '',
    phone: '',
    location: '',
    farmSizeAcres: '',
    categories: 'Vegetables, Fruits',
    practiceType: 'Organic / Zero-Pesticide',
    notes: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.registerFarmer(form);
      setConfirmation(res);
      setForm({
        fullName: '',
        farmName: '',
        email: '',
        phone: '',
        location: '',
        farmSizeAcres: '',
        categories: 'Vegetables, Fruits',
        practiceType: 'Organic / Zero-Pesticide',
        notes: '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-16 lg:py-20 bg-[#F6FAF7] border-t border-[#E5EFE8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#143627] text-white p-8 sm:p-12 shadow-md border border-[#2D6A4F]/40">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#B6862C]/20 border border-[#D4A338]/40 text-[#F6E3B4] text-xs font-bold uppercase tracking-wider mb-4">
                <Sprout className="w-3.5 h-3.5" />
                <span>For Farmers &amp; Agricultural Co-ops</span>
              </div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-white mb-4">
                Grow the Food. Receive Verified Net Farm Payouts.
              </h2>
              <p className="text-sm sm:text-base text-[#D8F3DC] leading-relaxed max-w-2xl mb-6">
                Join 4+ regional farm collectives selling directly to local
                households. Set your own fair farm-gate prices, receive next-day
                digital payouts, and turn surplus crops into revenue through
                Smart Food Rescue.
              </p>
              <div className="flex flex-wrap gap-4 text-xs sm:text-sm text-[#E6F2EA]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#74C69D]" />
                  Zero listing or middleman fees
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#74C69D]" />
                  Chilled pickup at your farm gate
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#74C69D]" />
                  24h harvest payout settlement
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-center gap-3">
              <Link
                to="/register/farmer"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-white text-[#143627] hover:bg-[#D8F3DC] font-display font-bold text-base shadow-lg transition-colors"
              >
                <span>Create Farmer Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setShowForm((prev) => !prev);
                  setConfirmation(null);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>
                  {showForm ? 'Hide Quick Inquiry Form' : 'Or Submit Quick Farm Inquiry'}
                </span>
              </button>
              <p className="text-xs text-[#B7E4C7] text-center lg:text-right">
                Takes 2 minutes • Agronomist verification within 24 hours
              </p>
            </div>
          </div>

          {/* Expandable Farmer Application Form */}
          {showForm && (
            <div className="mt-10 pt-8 border-t border-white/15">
              {confirmation ? (
                <div className="rounded-2xl bg-white text-[#143627] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F] mb-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Application Submitted • {confirmation.applicationId}
                    </div>
                    <h3 className="font-display font-bold text-xl text-[#143627]">
                      Welcome to Farm Fresh Fair Price!
                    </h3>
                    <p className="text-sm text-[#4B6356] mt-1">
                      {confirmation.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmation(null)}
                    className="px-4 py-2 rounded-xl bg-[#EDF5F0] text-[#1B4332] text-sm font-semibold hover:bg-[#DCE8E0] cursor-pointer shrink-0"
                  >
                    Submit Another
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-white text-[#14241B] rounded-2xl p-6 sm:p-8 shadow-xl"
                >
                  <h3 className="font-display font-bold text-xl text-[#143627] mb-1">
                    Partner Farmer Onboarding Form
                  </h3>
                  <p className="text-xs sm:text-sm text-[#526B5D] mb-6">
                    Tell us about your farm and seasonal harvests so we can schedule
                    an onboarding visit.
                  </p>

                  {error && (
                    <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Farmer Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        placeholder="e.g. Suresh Patil"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Farm / Collective Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.farmName}
                        onChange={(e) => setForm({ ...form, farmName: e.target.value })}
                        placeholder="e.g. Green Valley Organics"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="farmer@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+1 (555) 234-5678"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        District / Location *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        placeholder="e.g. Nashik, Maharashtra"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Farm Size (Acres) *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.farmSizeAcres}
                        onChange={(e) => setForm({ ...form, farmSizeAcres: e.target.value })}
                        placeholder="e.g. 12 acres"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Primary Categories *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.categories}
                        onChange={(e) => setForm({ ...form, categories: e.target.value })}
                        placeholder="Vegetables, Fruits, Grains, Pulses, Dairy"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Farming Practice *
                      </label>
                      <select
                        value={form.practiceType}
                        onChange={(e) => setForm({ ...form, practiceType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm bg-white focus:outline-none focus:border-[#1B4332]"
                      >
                        <option value="Organic / Zero-Pesticide">Organic / Zero-Pesticide</option>
                        <option value="Regenerative Farming">Regenerative Farming</option>
                        <option value="Integrated Pest Management (IPM)">Integrated Pest Management (IPM)</option>
                        <option value="Pasture-Raised A2 Dairy">Pasture-Raised A2 Dairy</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Harvest Notes (Optional)
                      </label>
                      <input
                        type="text"
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        placeholder="Weekly output, seasonal crops..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Submit Farm Application</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
