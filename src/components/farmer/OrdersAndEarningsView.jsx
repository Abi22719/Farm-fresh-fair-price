import { useState } from 'react';
import { Wallet, CheckCircle2, Clock, Check, X } from 'lucide-react';

const STATUS_TABS = [
  { id: 'all', label: 'All Orders' },
  { id: 'pending', label: 'New Orders' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready_for_pickup', label: 'Ready for Pickup' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'completed', label: 'Completed' },
  { id: 'rejected', label: 'Rejected' },
];

const STATUS_BADGES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  accepted: 'bg-blue-50 text-blue-800 border-blue-200',
  preparing: 'bg-[#EDF5F0] text-[#1B4332] border-[#B7E4C7]',
  ready_for_pickup: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  out_for_delivery: 'bg-teal-50 text-teal-800 border-teal-200',
  completed: 'bg-[#1B4332] text-white border-[#1B4332]',
  rejected: 'bg-red-50 text-red-700 border-red-200',
};

const NEXT_STEPS = {
  accepted: [
    { next: 'preparing', label: 'Start Preparing', primary: true },
    { next: 'rejected', label: 'Reject', primary: false },
  ],
  preparing: [{ next: 'ready_for_pickup', label: 'Mark Ready for Pickup', primary: true }],
  ready_for_pickup: [{ next: 'out_for_delivery', label: 'Mark Out for Delivery', primary: true }],
  out_for_delivery: [{ next: 'completed', label: 'Mark Delivered', primary: true }],
};

export function OrdersView({ orders, searchTerm, onUpdateOrderStatus }) {
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderCode.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.items.some((it) => it.name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-[#143627]">
            Farmer Order Management ({filtered.length})
          </h2>
          <p className="text-xs text-[#526B5D]">
            Accept or reject new orders and advance authorized fulfillment stages. Customers are notified automatically.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.id === 'all'
                ? orders.length
                : orders.filter((o) => o.status === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#1B4332] text-white'
                    : 'bg-[#F6FAF7] text-[#4B6356] border border-[#DCE8E0] hover:bg-[#EDF5F0]'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center bg-[#F6FAF7] rounded-xl text-sm text-[#526B5D]">
          No orders in this status category.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E5EFE8] text-[11px] uppercase tracking-wider text-[#526B5D]">
                <th className="py-3 pr-4">Order ID &amp; Date</th>
                <th className="py-3 pr-4">Customer &amp; Address</th>
                <th className="py-3 pr-4">Product &amp; Qty</th>
                <th className="py-3 pr-4">Total / Payout</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-4">Order Status</th>
                <th className="py-3 text-right">Process Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF5F1]">
              {filtered.map((o) => {
                const transitions = NEXT_STEPS[o.status] || [];
                return (
                  <tr key={o.id} className="hover:bg-[#F6FAF7]/70">
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <p className="font-bold text-[#143627]">{o.orderCode}</p>
                      <p className="text-[11px] text-[#5B7265]">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-[#143627]">{o.customerName}</p>
                      {o.customerMobile && (
                        <p className="text-[11px] text-[#2D6A4F]">{o.customerMobile}</p>
                      )}
                      <p className="text-[11px] text-[#5B7265] max-w-[200px]">
                        {o.deliveryAddress}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#2D4237]">
                      {o.items.map((it, idx) => (
                        <div key={idx}>
                          <strong>{it.quantity}×</strong> {it.name}
                        </div>
                      ))}
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <p className="font-bold text-[#1B4332]">${o.grossAmount.toFixed(2)}</p>
                      <p className="text-[11px] text-[#2D6A4F]">
                        Net: ${o.farmerPayout.toFixed(2)}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="px-2 py-0.5 rounded-md bg-[#F6FAF7] border border-[#DCE8E0] text-[11px] font-semibold capitalize text-[#143627]">
                        {(o.paymentStatus || 'pending_cod').replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${
                          STATUS_BADGES[o.status] || STATUS_BADGES.pending
                        }`}
                      >
                        {o.status.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      {o.status === 'pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(o.id, 'accepted')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B4332] hover:bg-[#143627] text-white text-xs font-bold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateOrderStatus(o.id, 'rejected', 'Declined by farm')
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      ) : transitions.length > 0 ? (
                        <div className="inline-flex items-center gap-1.5">
                          {transitions.map((t) => (
                            <button
                              key={t.next}
                              type="button"
                              onClick={() => onUpdateOrderStatus(o.id, t.next)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                t.primary
                                  ? 'bg-[#1B4332] hover:bg-[#143627] text-white'
                                  : 'border border-red-200 text-red-600 hover:bg-red-50'
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-[#6B8074]">Finalized</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function EarningsView({ overview, orders, fairSharePct }) {
  const activeOrders = orders.filter((o) => o.status !== 'rejected');
  const settledOrders = activeOrders.filter((o) => o.status === 'completed');
  const settledTotal = settledOrders.reduce((s, o) => s + o.farmerPayout, 0);
  const pendingTotal = Math.max(0, overview.totalEarnings - settledTotal);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#DCE8E0]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#2D6A4F] mb-2">
            <Wallet className="w-4 h-4" /> Total Direct Earnings
          </div>
          <p className="font-display font-extrabold text-3xl text-[#143627]">
            ${overview.totalEarnings.toFixed(2)}
          </p>
          <p className="text-xs text-[#526B5D] mt-1">
            {fairSharePct != null
              ? `${fairSharePct}% verified net settlement`
              : 'Computed from completed verified orders'}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DCE8E0]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#2D6A4F] mb-2">
            <CheckCircle2 className="w-4 h-4" /> Completed Payouts
          </div>
          <p className="font-display font-extrabold text-3xl text-[#1B4332]">
            ${settledTotal.toFixed(2)}
          </p>
          <p className="text-xs text-[#526B5D] mt-1">From completed orders</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DCE8E0]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-amber-700 mb-2">
            <Clock className="w-4 h-4" /> In Fulfillment
          </div>
          <p className="font-display font-extrabold text-3xl text-[#143627]">
            ${pendingTotal.toFixed(2)}
          </p>
          <p className="text-xs text-[#526B5D] mt-1">Pending / preparing / pickup</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6">
        <h3 className="font-display font-bold text-lg text-[#143627] mb-4">
          Payout Ledger
        </h3>
        {activeOrders.length === 0 ? (
          <p className="text-sm text-[#526B5D] py-8 text-center">No earnings transactions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E5EFE8] text-[11px] uppercase tracking-wider text-[#526B5D]">
                  <th className="py-3 pr-4">Order Code</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Gross Sale</th>
                  <th className="py-3 pr-4">Logistics &amp; QA</th>
                  <th className="py-3 pr-4">Net Farmer Payout</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF5F1]">
                {activeOrders.map((o) => {
                  const fee = Math.max(0, o.grossAmount - o.farmerPayout);
                  return (
                    <tr key={o.id}>
                      <td className="py-3 pr-4 font-bold text-[#143627]">{o.orderCode}</td>
                      <td className="py-3 pr-4 text-xs text-[#526B5D]">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4">${o.grossAmount.toFixed(2)}</td>
                      <td className="py-3 pr-4 text-[#526B5D]">${fee.toFixed(2)}</td>
                      <td className="py-3 pr-4 font-bold text-[#1B4332]">
                        ${o.farmerPayout.toFixed(2)}
                      </td>
                      <td className="py-3 capitalize text-xs font-semibold text-[#2D6A4F]">
                        {o.status.replaceAll('_', ' ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
