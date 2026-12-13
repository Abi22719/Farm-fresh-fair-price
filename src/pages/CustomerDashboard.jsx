import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBasket,
  MapPin,
  Phone,
  ShieldCheck,
  HeartHandshake,
  Loader2,
  ArrowRight,
  Bell,
  Wallet,
  MapPin as MapPinIcon,
  MessageSquareWarning,
} from 'lucide-react';
import DashboardHeader from '../components/DashboardHeader';
import BackButton from '../components/BackButton';
import { api } from '../api/client';

const STATUS_BADGE = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  accepted: 'bg-blue-50 text-blue-800 border-blue-200',
  preparing: 'bg-[#EDF5F0] text-[#1B4332] border-[#B7E4C7]',
  ready_for_pickup: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  completed: 'bg-[#1B4332] text-white border-[#1B4332]',
  rejected: 'bg-red-50 text-red-700 border-red-200',
};

export default function CustomerDashboard() {
  const [data, setData] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.getCustomerDashboard(),
      api.getPaymentHistory().catch(() => ({ payments: [] })),
    ])
      .then(([dashRes, payRes]) => {
        setData(dashRes);
        setPayments(payRes.payments || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#F6FAF7]">
      <DashboardHeader roleLabel="Customer Dashboard" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="flex items-center justify-start">
          <BackButton fallbackPath="/" />
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-20 text-[#1B4332] gap-2">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-sm font-medium">Loading your customer dashboard...</span>
          </div>
        ) : error ? (
          <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        ) : (
          <>
            {/* Welcome & Profile */}
            <div className="rounded-2xl bg-[#143627] text-white p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#95D5B2]">
                  Welcome back
                </span>
                <h1 className="font-display font-bold text-2xl sm:text-3xl mt-1">
                  {data.profile.name}
                </h1>
                <div className="flex flex-wrap gap-4 mt-3 text-xs sm:text-sm text-[#D8F3DC]">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-4 h-4 text-[#74C69D]" />
                    {data.profile.mobileNumber}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#74C69D]" />
                    {data.profile.address}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 shrink-0">
                <Link
                  to="/notifications"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/15 border border-white/25 text-white hover:bg-white/25 text-xs font-bold transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  <span>Notification Center</span>
                </Link>
                <Link
                  to="/complaints"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/15 border border-white/25 text-white hover:bg-white/25 text-xs font-bold transition-colors"
                >
                  <MessageSquareWarning className="w-4 h-4" />
                  <span>Complaints</span>
                </Link>
                <Link
                  to="/marketplace"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#143627] hover:bg-[#D8F3DC] text-sm font-bold transition-colors shrink-0"
                >
                  <span>Shop Morning Harvests</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white rounded-2xl p-6 border border-[#DCE8E0]">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F] mb-2">
                  <ShoppingBasket className="w-4 h-4" />
                  <span>Total Orders</span>
                </div>
                <p className="font-display font-bold text-3xl text-[#143627]">
                  {data.stats.orderCount}
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#DCE8E0]">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F] mb-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Total Spent</span>
                </div>
                <p className="font-display font-bold text-3xl text-[#143627]">
                  ${data.stats.totalSpent.toFixed(2)}
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#DCE8E0]">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F] mb-2">
                  <HeartHandshake className="w-4 h-4" />
                  <span>Direct To Farmers</span>
                </div>
                <p className="font-display font-bold text-3xl text-[#1B4332]">
                  ${data.stats.totalFarmerSupport.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Order Status Updates Feed */}
            {data.notifications?.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs space-y-4">
                <h2 className="font-display font-bold text-xl text-[#143627] flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[#1B4332]" />
                  <span>Live Order Status Updates</span>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.notifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className="p-4 rounded-2xl bg-[#EDF5F0] border border-[#C7DFD0]"
                    >
                      <p className="font-bold text-sm text-[#143627]">{n.title}</p>
                      <p className="text-xs text-[#2D4237] mt-1">{n.message}</p>
                      <p className="text-[11px] text-[#526B5D] mt-1">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Orders with Status History */}
            <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs">
              <h2 className="font-display font-bold text-xl text-[#143627] mb-4">
                Your Direct Farm Orders
              </h2>
              {data.orders.length === 0 ? (
                <div className="text-center py-12 bg-[#F6FAF7] rounded-2xl border border-[#E5EFE8]">
                  <p className="text-sm font-semibold text-[#143627]">
                    No orders placed yet.
                  </p>
                  <p className="text-xs text-[#526B5D] mt-1 mb-4">
                    Explore fresh vegetables, fruits, grains, pulses, and dairy on the marketplace.
                  </p>
                  <Link
                    to="/marketplace"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-semibold"
                  >
                    Browse Produce
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {data.orders.map((order) => (
                    <div
                      key={order.id}
                      className="p-5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/order-confirmation/${order.orderCode}`}
                              className="font-display font-bold text-base text-[#143627] hover:underline"
                            >
                              {order.orderCode}
                            </Link>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${
                                STATUS_BADGE[order.status] || STATUS_BADGE.pending
                              }`}
                            >
                              {order.status.replaceAll('_', ' ')}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white border border-[#DCE8E0] text-[11px] font-semibold capitalize text-[#4B6356]">
                              Payment: {(order.paymentStatus || 'pending_cod').replaceAll('_', ' ')}
                            </span>
                            <Link
                              to={`/track-order/${order.orderCode}`}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#1B4332] text-white text-[11px] font-bold hover:bg-[#143627]"
                            >
                              <MapPinIcon className="w-3 h-3" />
                              <span>Track Order</span>
                            </Link>
                          </div>
                          <p className="text-xs text-[#526B5D] mt-1">
                            Delivering to: {order.deliveryAddress}
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="font-display font-bold text-lg text-[#1B4332]">
                            ${order.totalAmount.toFixed(2)}
                          </p>
                          <p className="text-[11px] text-[#2D6A4F] font-semibold">
                            ${order.farmerPayout.toFixed(2)} direct to growers
                          </p>
                        </div>
                      </div>

                      {order.statusHistory?.length > 0 && (
                        <div className="pt-2 border-t border-[#E5EFE8] flex flex-wrap gap-2">
                          {order.statusHistory.map((h, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-lg bg-white border border-[#DCE8E0] text-[11px] text-[#4B6356]"
                            >
                              <strong className="capitalize text-[#143627]">
                                {h.status.replaceAll('_', ' ')}:
                              </strong>{' '}
                              {h.message}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment History */}
            <div className="bg-white rounded-3xl border border-[#DCE8E0] p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#1B4332]" />
                <h2 className="font-display font-bold text-xl text-[#143627]">
                  Payment History &amp; Transactions
                </h2>
              </div>

              {payments.length === 0 ? (
                <p className="text-xs text-[#526B5D]">
                  No online payment sessions recorded yet for this account.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F8F5] border-y border-[#D9E5DD] text-[#4E6558] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold">Transaction ID</th>
                        <th className="py-3 px-4 font-semibold">Order</th>
                        <th className="py-3 px-4 font-semibold">Method</th>
                        <th className="py-3 px-4 font-semibold text-right">Amount</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold">Refund Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8F0EB]">
                      {payments.map((p) => (
                        <tr key={p.id} className="text-[#143627] hover:bg-[#F7FAF8]">
                          <td className="py-3 px-4 font-mono font-semibold">
                            {p.transactionId || p.intentCode}
                          </td>
                          <td className="py-3 px-4 font-semibold">{p.orderCode || '—'}</td>
                          <td className="py-3 px-4 uppercase">
                            {p.paymentMethod} {p.maskedSummary ? `(${p.maskedSummary})` : ''}
                          </td>
                          <td className="py-3 px-4 text-right font-bold tabular-nums">${Number(p.amount).toFixed(2)}</td>
                          <td className="py-3 px-4 capitalize font-semibold">{p.status}</td>
                          <td className="py-3 px-4 capitalize">{p.refundStatus || 'none'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
