import { useState } from 'react';
import { Star, Bell, CheckCheck, Send, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../../api/client';
import { AGRICULTURAL_CATEGORIES } from '../../utils/validation';

export function ReviewsView({ reviews, reviewStats, onRefresh, onNotify }) {
  const [replyDrafts, setReplyDrafts] = useState({});
  const [busyId, setBusyId] = useState(null);

  const handleReply = async (reviewId) => {
    const text = (replyDrafts[reviewId] || '').trim();
    if (!text) return;
    setBusyId(reviewId);
    try {
      await api.replyToFarmerReview(reviewId, text);
      onNotify('Reply published.');
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
      onRefresh();
    } catch (err) {
      onNotify(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 text-center md:text-left md:border-r border-[#E5EFE8] md:pr-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
            Customer Rating
          </p>
          <p className="font-display font-extrabold text-5xl text-[#143627] mt-1">
            {reviewStats.average.toFixed(1)}
          </p>
          <p className="text-xs text-[#526B5D] mt-1">
            Based on {reviewStats.total} verified reviews
          </p>
        </div>

        <div className="md:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = reviewStats.distribution[stars] || 0;
            const pct = reviewStats.total > 0 ? Math.round((count / reviewStats.total) * 100) : 0;
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="w-10 font-semibold text-[#143627]">{stars} ★</span>
                <div className="flex-1 h-2.5 rounded-full bg-[#EDF5F0] overflow-hidden">
                  <div style={{ width: `${pct}%` }} className="h-full bg-[#1B4332]" />
                </div>
                <span className="w-8 text-right text-[#526B5D]">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6 space-y-4">
        <h3 className="font-display font-bold text-lg text-[#143627]">
          Customer Feedback
        </h3>
        {reviews.length === 0 ? (
          <p className="text-sm text-[#526B5D] py-8 text-center">No customer reviews yet.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-[#143627]">{r.customerName}</p>
                    <p className="text-xs font-semibold text-[#2D6A4F]">{r.productName}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#DCE8E0] text-xs font-bold text-[#143627]">
                    <Star className="w-3.5 h-3.5 fill-[#E9A825] text-[#E9A825]" />
                    {r.rating}
                  </span>
                </div>

                <p className="text-sm text-[#1F352A]">&ldquo;{r.comment}&rdquo;</p>

                {r.farmerReply ? (
                  <div className="p-3 rounded-xl bg-white border border-[#C7DFD0] text-xs text-[#143627]">
                    <strong className="text-[#1B4332]">Your Reply:</strong> {r.farmerReply}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[r.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      placeholder="Write a thank-you note or reply..."
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#DCE8E0] text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => handleReply(r.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function NotificationsView({ notifications, onRefresh }) {
  const handleMarkAll = async () => {
    await api.markFarmerNotificationsRead();
    onRefresh();
  };

  const handleMarkOne = async (id) => {
    await api.markFarmerNotificationsRead(id);
    onRefresh();
  };

  return (
    <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-[#1B4332]" />
          <h2 className="font-display font-bold text-xl text-[#143627]">
            Farm Notifications
          </h2>
        </div>

        <button
          type="button"
          onClick={handleMarkAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EDF5F0] hover:bg-[#DCE8E0] text-xs font-bold text-[#1B4332] cursor-pointer"
        >
          <CheckCheck className="w-4 h-4" />
          Mark All Read
        </button>
      </div>

      {notifications.length === 0 ? (
        <p className="text-sm text-[#526B5D] py-10 text-center">You have no notifications.</p>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && handleMarkOne(n.id)}
              className={`p-4 rounded-2xl border transition-colors ${
                n.isRead
                  ? 'bg-[#F6FAF7] border-[#E5EFE8]'
                  : 'bg-[#EDF5F0] border-[#95D5B2] cursor-pointer'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-sm text-[#143627]">{n.title}</p>
                {!n.isRead && (
                  <span className="px-2 py-0.5 rounded-full bg-[#1B4332] text-white text-[10px] font-bold">
                    New
                  </span>
                )}
              </div>
              <p className="text-xs text-[#4B6356] mt-1">{n.message}</p>
              <p className="text-[11px] text-[#6B8074] mt-1.5">
                {new Date(n.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function FarmerProfileView({ profile, farmer, onRefresh, onNotify }) {
  const [form, setForm] = useState({
    fullName: profile.fullName || '',
    mobileNumber: profile.mobileNumber || '',
    address: profile.address || '',
    farmName: profile.farmName || '',
    farmLocation: profile.farmLocation || '',
    farmingExperience: profile.farmingExperience ?? 0,
    productCategories: profile.productCategories || ['Vegetables'],
    story: farmer.story || '',
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const toggleCat = (cat) => {
    setForm((prev) => ({
      ...prev,
      productCategories: prev.productCategories.includes(cat)
        ? prev.productCategories.filter((c) => c !== cat)
        : [...prev.productCategories, cat],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await api.updateFarmerProfile(form);
      setSavedMsg(res.message);
      onNotify('Farm profile updated in MongoDB.');
      onRefresh();
    } catch (err) {
      onNotify(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6 sm:p-8 max-w-3xl">
      <h2 className="font-display font-bold text-xl text-[#143627] mb-1">
        Farmer &amp; Farm Profile
      </h2>
      <p className="text-xs text-[#526B5D] mb-6">
        Your farm profile is stored in MongoDB and displayed to shoppers on the marketplace.
      </p>

      {savedMsg && (
        <div className="mb-4 p-3 rounded-xl bg-[#EDF5F0] border border-[#B7E4C7] text-xs text-[#1B4332] flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savedMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">Mobile Number</label>
            <input
              type="tel"
              required
              value={form.mobileNumber}
              onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">Farm Name</label>
            <input
              type="text"
              required
              value={form.farmName}
              onChange={(e) => setForm({ ...form, farmName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">Farm Location</label>
            <input
              type="text"
              required
              value={form.farmLocation}
              onChange={(e) => setForm({ ...form, farmLocation: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">Address</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">
              Farming Experience (Years)
            </label>
            <input
              type="number"
              min="0"
              max="80"
              value={form.farmingExperience}
              onChange={(e) => setForm({ ...form, farmingExperience: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-2">
            Product Categories
          </label>
          <div className="flex flex-wrap gap-2">
            {AGRICULTURAL_CATEGORIES.map((cat) => {
              const active = form.productCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCat(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    active
                      ? 'bg-[#1B4332] text-white border-[#1B4332]'
                      : 'bg-[#F6FAF7] text-[#2D4237] border-[#DCE8E0]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">Farm Story</label>
          <textarea
            rows={3}
            value={form.story}
            onChange={(e) => setForm({ ...form, story: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Save Profile Changes</span>
        </button>
      </form>
    </div>
  );
}
