import {
  Package,
  CheckCircle2,
  ShoppingBag,
  Clock,
  DollarSign,
  Boxes,
  Plus,
  AlertTriangle,
  CalendarClock,
  Star,
  Award,
  ArrowRight,
  Check,
  X,
} from 'lucide-react';
import SalesLineChart from './SalesLineChart';

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  accepted: 'bg-blue-50 text-blue-800 border-blue-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  preparing: 'bg-[#EDF5F0] text-[#1B4332] border-[#B7E4C7]',
  ready_for_pickup: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  completed: 'bg-[#1B4332] text-white border-[#1B4332]',
};

const NEXT_TRANSITION = {
  accepted: { next: 'preparing', label: 'Start Preparing' },
  preparing: { next: 'ready_for_pickup', label: 'Ready for Pickup' },
  ready_for_pickup: { next: 'completed', label: 'Complete Order' },
};

export default function FarmerOverviewTab({
  data,
  onNavigateTab,
  onOpenQuickAdd,
  onQuickRestock,
  onUpdateOrderStatus,
}) {
  const {
    overview,
    monthlySales,
    recentOrders,
    topProducts,
    lowStockAlerts,
    upcomingHarvests,
    reviews,
  } = data;

  const cards = [
    {
      label: 'Total Products',
      value: overview.totalProducts,
      sub: 'Listed on farm store',
      icon: Package,
      tab: 'my-products',
    },
    {
      label: 'Active Products',
      value: overview.activeProducts,
      sub: 'Live for shoppers',
      icon: CheckCircle2,
      tab: 'my-products',
    },
    {
      label: 'Total Orders',
      value: overview.totalOrders,
      sub: 'Direct farm orders',
      icon: ShoppingBag,
      tab: 'orders',
    },
    {
      label: 'Pending Orders',
      value: overview.pendingOrders,
      sub: 'Awaiting acceptance',
      icon: Clock,
      tab: 'orders',
    },
    {
      label: 'Monthly Earnings',
      value: `$${overview.monthlyEarnings.toFixed(2)}`,
      sub: '88% direct farmer share',
      icon: DollarSign,
      tab: 'earnings',
      highlight: true,
    },
    {
      label: 'Available Stock',
      value: `${overview.availableStock} units`,
      sub: `${overview.reservedStock || 0} reserved • ${overview.totalSold || 0} sold`,
      icon: Boxes,
      tab: 'inventory',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Farm Welcome & Quick Add Product CTA */}
      <div className="rounded-2xl bg-[#143627] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#95D5B2]">
            {data.farmer.farmName} • {data.farmer.location}
          </span>
          <h2 className="font-display font-bold text-xl sm:text-2xl mt-1">
            Good morning, {data.farmer.name}
          </h2>
          <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
            You receive <strong>{data.farmer.fairSharePct}%</strong> of every dollar sold directly to customers.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenQuickAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#143627] hover:bg-[#D8F3DC] text-sm font-bold shadow cursor-pointer shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Quick Add Product</span>
        </button>
      </div>

      {/* 6 Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className={`text-left rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer hover:shadow-md ${
                card.highlight
                  ? 'bg-[#EDF5F0] border-[#95D5B2]'
                  : 'bg-white border-[#DCE8E0] hover:border-[#2D6A4F]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-[#4B6356]">
                  {card.label}
                </span>
                <span className="w-8 h-8 rounded-lg bg-[#EDF5F0] text-[#1B4332] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="font-display font-extrabold text-2xl text-[#143627]">
                {card.value}
              </p>
              <p className="text-[11px] text-[#5B7265] mt-1">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Chart + Top Selling Products */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8">
          <SalesLineChart data={monthlySales} />
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#2D6A4F]" />
                <h3 className="font-display font-bold text-base text-[#143627]">
                  Top-Selling Products
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('my-products')}
                className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            {topProducts.length === 0 ? (
              <p className="text-xs text-[#526B5D] py-8 text-center">
                No sales recorded yet. Publish produce to begin tracking top sellers.
              </p>
            ) : (
              <div className="space-y-3">
                {topProducts.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8]"
                  >
                    <span className="w-5 text-xs font-extrabold text-[#2D6A4F] text-center">
                      #{idx + 1}
                    </span>
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#DCE8E0]"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#143627] truncate">{p.name}</p>
                      <p className="text-[11px] text-[#526B5D]">
                        {p.soldCount} sold • ${p.price.toFixed(2)}/{p.unit}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#1B4332] shrink-0">
                      ${p.estimatedRevenue.toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display font-bold text-lg text-[#143627]">
              Recent Orders
            </h3>
            <p className="text-xs text-[#526B5D]">
              Accept or reject new orders and advance fulfillment progress.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1B4332] hover:underline cursor-pointer"
          >
            <span>Manage All Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-10 text-center rounded-xl bg-[#F6FAF7] border border-[#E5EFE8] text-sm text-[#526B5D]">
            No customer orders yet. Orders placed for your products appear here automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E5EFE8] text-[11px] uppercase tracking-wider text-[#526B5D]">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Items</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3 pr-4">Your Payout</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF5F1]">
                {recentOrders.slice(0, 5).map((order) => {
                  const nextStep = NEXT_TRANSITION[order.status];
                  return (
                    <tr key={order.id} className="hover:bg-[#F6FAF7]/70">
                      <td className="py-3 pr-4 font-bold text-[#143627] whitespace-nowrap">
                        {order.orderCode}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#143627]">{order.customerName}</p>
                        <p className="text-[11px] text-[#5B7265] truncate max-w-[180px]">
                          {order.deliveryAddress}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#2D4237]">
                        {order.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold capitalize text-[#4B6356]">
                        {(order.paymentStatus || 'pending_cod').replaceAll('_', ' ')}
                      </td>
                      <td className="py-3 pr-4 font-bold text-[#1B4332] whitespace-nowrap">
                        ${order.farmerPayout.toFixed(2)}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${
                            STATUS_STYLES[order.status] || STATUS_STYLES.pending
                          }`}
                        >
                          {order.status.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 whitespace-nowrap">
                        {order.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(order.id, 'accepted')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1B4332] text-white text-xs font-bold cursor-pointer"
                            >
                              <Check className="w-3 h-3" /> Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(order.id, 'rejected')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
                            >
                              <X className="w-3 h-3" /> Reject
                            </button>
                          </div>
                        ) : nextStep ? (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, nextStep.next)}
                            className="px-2.5 py-1 rounded-lg bg-[#EDF5F0] hover:bg-[#DCE8E0] text-[#1B4332] text-xs font-bold cursor-pointer"
                          >
                            {nextStep.label}
                          </button>
                        ) : (
                          <span className="text-xs text-[#6B8074]">—</span>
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

      {/* Bottom 3 Columns: Low-Stock Alerts, Upcoming Harvests, Recent Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-base text-[#143627] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Low-Stock Alerts</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold">
              {lowStockAlerts.length}
            </span>
          </div>

          {lowStockAlerts.length === 0 ? (
            <p className="text-xs text-[#526B5D] py-6 text-center bg-[#F6FAF7] rounded-xl">
              All products are well-stocked above alert thresholds.
            </p>
          ) : (
            <div className="space-y-3">
              {lowStockAlerts.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#143627] truncate">{item.name}</p>
                    <p className="text-[11px] text-amber-800">
                      Only <strong>{item.stock}</strong> left (min: {item.lowStockThreshold})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickRestock(item.id, item.stock + 20)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1B4332] hover:bg-[#143627] text-white text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    +20 Stock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-base text-[#143627] flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#2D6A4F]" />
              <span>Upcoming Harvests</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('harvest-calendar')}
              className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
            >
              Calendar
            </button>
          </div>

          {upcomingHarvests.length === 0 ? (
            <p className="text-xs text-[#526B5D] py-6 text-center bg-[#F6FAF7] rounded-xl">
              No harvests scheduled yet. Open Harvest Calendar to plan upcoming picks.
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingHarvests.slice(0, 4).map((h) => (
                <div
                  key={h.id}
                  className="p-3 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#143627] truncate">{h.cropName}</p>
                    <span className="px-2 py-0.5 rounded-full bg-[#EDF5F0] text-[#1B4332] text-[10px] font-bold capitalize">
                      {h.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#526B5D] mt-1">
                    {new Date(h.harvestDate).toLocaleDateString()} • {h.plotName} • ~{h.expectedYieldKg} kg
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-base text-[#143627] flex items-center gap-2">
              <Star className="w-4 h-4 fill-[#E9A825] text-[#E9A825]" />
              <span>Recent Customer Reviews</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('reviews')}
              className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
            >
              All ({reviews.length})
            </button>
          </div>

          {reviews.length === 0 ? (
            <p className="text-xs text-[#526B5D] py-6 text-center bg-[#F6FAF7] rounded-xl">
              Customer reviews will appear here once buyers rate your harvests.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-[#143627]">{r.customerName}</span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#143627]">
                      <Star className="w-3 h-3 fill-[#E9A825] text-[#E9A825]" />
                      {r.rating}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#2D6A4F]">{r.productName}</p>
                  <p className="text-xs text-[#4B6356] mt-1 line-clamp-2">&ldquo;{r.comment}&rdquo;</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
