import { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  MessageSquareWarning,
  CheckCircle2,
  Loader2,
  UploadCloud,
  CheckCheck,
  AlertCircle,
  Clock,
  Send,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import Navbar from '../components/Navbar';
import FooterSection from '../components/FooterSection';
import BackButton from '../components/BackButton';

const COMPLAINT_CATEGORIES = [
  'Product Quality',
  'Delivery Delay',
  'Payment / Refund',
  'Pricing Discrepancy',
  'Farmer / Account Issue',
  'Other',
];

export default function NotificationsAndComplaintsPage({ initialSection = 'notifications' }) {
  const { user, logout } = useAuth();
  const { cartCount, setCartOpen } = useShop();

  const [section, setSection] = useState(initialSection);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [category, setCategory] = useState('Product Quality');
  const [orderCode, setOrderCode] = useState('');
  const [description, setDescription] = useState('');
  const [supportingImageUrl, setSupportingImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [prefs, setPrefs] = useState({
    orderUpdates: true,
    harvestAlerts: true,
    rescueDeals: true,
    groupBuys: true,
  });
  const [prefsSavedMsg, setPrefsSavedMsg] = useState('');

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [notifRes, compRes, prefRes] = await Promise.all([
        api.getNotifications(),
        api.getComplaints(),
        api.getNotificationPreferences().catch(() => ({ preferences: null })),
      ]);
      setNotifications(notifRes.notifications || []);
      setUnreadCount(notifRes.unreadCount || 0);
      setComplaints(compRes.complaints || []);
      if (prefRes?.preferences) setPrefs(prefRes.preferences);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadData();
  }, [user, loadData]);

  const handleMarkRead = async (id = null) => {
    try {
      await api.markNotificationsRead(id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTogglePref = async (key) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setPrefsSavedMsg('');
    try {
      const res = await api.updateNotificationPreferences(next);
      setPrefsSavedMsg(res.message || 'Preferences saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError('');
    try {
      const res = await api.uploadComplaintImage(file);
      setSupportingImageUrl(res.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitSuccess('');
    if (description.trim().length < 10) {
      setError('Please describe your concern in at least 10 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitComplaint({
        category,
        orderCode: orderCode.trim().toUpperCase(),
        description: description.trim(),
        supportingImageUrl: supportingImageUrl.trim(),
      });
      setSubmitSuccess(
        `Complaint registered (${res.referenceId}). An admin will review and update your status.`
      );
      setOrderCode('');
      setDescription('');
      setSupportingImageUrl('');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAF7]">
      <Navbar
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        user={user}
        onLogout={logout}
        activeSection={section}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-start">
          <BackButton />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-[#D9E5DD] p-6 shadow-xs">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
              Role-Protected Account Center ({user?.role})
            </span>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#143627] mt-1">
              Notifications &amp; Support Complaints
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSection('notifications')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                section === 'notifications'
                  ? 'bg-[#1B4332] text-white'
                  : 'bg-[#F6FAF7] text-[#143627] border border-[#DCE8E0]'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>Notifications ({unreadCount} unread)</span>
            </button>

            <button
              type="button"
              onClick={() => setSection('complaints')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                section === 'complaints'
                  ? 'bg-[#1B4332] text-white'
                  : 'bg-[#F6FAF7] text-[#143627] border border-[#DCE8E0]'
              }`}
            >
              <MessageSquareWarning className="w-4 h-4" />
              <span>Complaints ({complaints.length})</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#D9E5DD] p-12 flex items-center justify-center gap-2 text-[#1B4332]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm font-medium">Loading your private feed...</span>
          </div>
        ) : section === 'notifications' ? (
          <section className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-[#143627]">
                  Notification Center
                </h2>
                <p className="text-xs text-[#526B5D]">
                  Private order confirmations, farmer updates, payment alerts, harvest &amp; discount notices.
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleMarkRead()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EDF5F0] text-[#1B4332] text-xs font-bold hover:bg-[#DCEEE2] cursor-pointer"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>Mark All Read</span>
                </button>
              )}
            </div>

            {/* Notification Preferences */}
            <div className="p-4 rounded-xl bg-[#F7FAF8] border border-[#D9E5DD] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-sm text-[#143627]">
                    Notification Preferences
                  </h3>
                  <p className="text-[11px] text-[#526B5D]">
                    Choose which agricultural alerts you want active on your account.
                  </p>
                </div>
                {prefsSavedMsg && (
                  <span className="text-[11px] font-semibold text-[#1B4332]">{prefsSavedMsg}</span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {[
                  { key: 'orderUpdates', label: 'Order & Delivery Updates' },
                  { key: 'harvestAlerts', label: 'Upcoming Harvest Alerts' },
                  { key: 'rescueDeals', label: 'Smart Food Rescue Drops' },
                  { key: 'groupBuys', label: 'Harvest Pool Updates' },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center gap-2 p-2.5 rounded-lg bg-white border border-[#D9E5DD] cursor-pointer font-medium text-[#143627]"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[opt.key])}
                      onChange={() => handleTogglePref(opt.key)}
                      className="accent-[#1B4332] w-4 h-4"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {notifications.length === 0 ? (
              <p className="text-sm text-[#526B5D] py-8 text-center">
                No notifications yet. Order updates and rescue discount alerts appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${
                      n.isRead
                        ? 'bg-[#F6FAF7] border-[#DCE8E0]'
                        : 'bg-[#EDF5F0] border-[#1B4332]/40'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#DCE8E0] text-[10px] font-bold uppercase text-[#1B4332]">
                          {String(n.type || 'info').replace(/_/g, ' ')}
                        </span>
                        <h3 className="font-bold text-sm text-[#143627]">{n.title}</h3>
                        {!n.isRead && (
                          <span className="w-2 h-2 rounded-full bg-[#1B4332]" title="Unread" />
                        )}
                      </div>
                      <p className="text-xs text-[#2D4237] leading-relaxed">{n.message}</p>
                      <p className="text-[11px] text-[#526B5D]">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#DCE8E0] text-[11px] font-bold text-[#1B4332] hover:bg-[#F6FAF7] shrink-0 cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Submit Complaint Form */}
            <form
              onSubmit={handleSubmitComplaint}
              className="lg:col-span-5 bg-white rounded-2xl border border-[#D9E5DD] p-6 shadow-xs space-y-4 h-fit"
            >
              <div>
                <h2 className="font-display font-bold text-lg text-[#143627]">
                  Submit a Support Complaint
                </h2>
                <p className="text-xs text-[#526B5D]">
                  Generates an official Complaint Reference ID (`CMP-...`) reviewed by platform admins.
                </p>
              </div>

              {submitSuccess && (
                <div className="p-3.5 rounded-xl bg-[#EDF5F0] border border-[#B7E4C7] text-xs text-[#1B4332] font-semibold flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitSuccess}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Complaint Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] bg-white text-sm"
                >
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Related Order ID (Optional)
                </label>
                <input
                  type="text"
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value)}
                  placeholder="e.g. ORD-ABC123"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Description *
                </label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue clearly so our team can resolve it..."
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#2D4237]">
                  Supporting Photo / Evidence (Optional)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EDF5F0] border border-[#C7DFD0] text-xs font-bold text-[#1B4332] cursor-pointer">
                    {uploadingImage ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  {supportingImageUrl && (
                    <span className="text-[11px] font-semibold text-[#1B4332]">
                      Attached ({supportingImageUrl.slice(0, 32)}...)
                    </span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{submitting ? 'Submitting...' : 'Submit Complaint'}</span>
              </button>
            </form>

            {/* Complaint History */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D9E5DD] p-6 shadow-xs space-y-4">
              <h2 className="font-display font-bold text-lg text-[#143627]">
                Your Complaint History
              </h2>

              {complaints.length === 0 ? (
                <p className="text-sm text-[#526B5D] py-8 text-center">
                  No complaints submitted under your account.
                </p>
              ) : (
                <div className="space-y-3">
                  {complaints.map((cmp) => (
                    <div
                      key={cmp.id}
                      className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#1B4332]">
                            {cmp.referenceId}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-[#DCE8E0] text-[10px] font-bold text-[#2D4237]">
                            {cmp.category}
                          </span>
                          {cmp.orderCode && (
                            <span className="text-[11px] font-semibold text-[#526B5D]">
                              Order {cmp.orderCode}
                            </span>
                          )}
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            cmp.status === 'resolved'
                              ? 'bg-[#EDF5F0] text-[#1B4332] border border-[#C7DFD0]'
                              : cmp.status === 'dismissed'
                                ? 'bg-gray-200 text-gray-700'
                                : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {cmp.status.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <p className="text-xs text-[#2D4237] leading-relaxed">{cmp.description}</p>

                      {cmp.supportingImageUrl && (
                        <img
                          src={cmp.supportingImageUrl}
                          alt="Supporting complaint evidence"
                          className="w-28 h-20 object-cover rounded-xl border border-[#DCE8E0]"
                        />
                      )}

                      {cmp.adminResolutionNote && (
                        <div className="p-2.5 rounded-xl bg-white border border-[#C7DFD0] text-xs text-[#143627]">
                          <strong>Admin Resolution:</strong> {cmp.adminResolutionNote}
                        </div>
                      )}

                      <p className="text-[11px] text-[#526B5D] inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Filed {new Date(cmp.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <FooterSection onSelectCategory={() => {}} />
    </div>
  );
}
