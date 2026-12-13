import { useState } from 'react';
import {
  Scale,
  CalendarPlus,
  Loader2,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { api } from '../../api/client';
import ReferencePriceChart from './ReferencePriceChart';

export function FairPriceAnalyticsView({ analytics }) {
  const insights = analytics.productInsights || [];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = insights[selectedIdx] || null;

  return (
    <div className="space-y-6">
      {/* Overall Direct vs Traditional Payout */}
      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
              <Scale className="w-4 h-4" />
              <span>Fair Price Analytics &amp; AI Insights</span>
            </div>
            <h2 className="font-display font-bold text-xl text-[#143627] mt-0.5">
              Direct Farm Earnings vs. Reference Market Benchmarks
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#EDF5F0] text-[#1B4332] text-xs font-bold">
            {analytics.fairSharePct}% Direct Share
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[#EDF5F0] border border-[#B7E4C7]">
            <p className="text-xs font-semibold text-[#2D6A4F]">Earned Directly</p>
            <p className="font-display font-extrabold text-2xl text-[#143627] mt-1">
              ${analytics.directFarmerEarned.toFixed(2)}
            </p>
            <p className="text-[11px] text-[#4B6356] mt-0.5">
              Out of ${analytics.totalGrossSales.toFixed(2)} gross sales
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
            <p className="text-xs font-semibold text-[#526B5D]">Traditional Wholesale (32%)</p>
            <p className="font-display font-extrabold text-2xl text-[#526B5D] mt-1">
              ${analytics.traditionalFarmerEarned.toFixed(2)}
            </p>
            <p className="text-[11px] text-[#5B7265] mt-0.5">Typical mandi/broker return</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#143627] text-white">
            <p className="text-xs font-semibold text-[#95D5B2]">Extra Farmer Gain</p>
            <p className="font-display font-extrabold text-2xl mt-1">
              +${analytics.extraEarnedViaDirect.toFixed(2)}
            </p>
            <p className="text-[11px] text-[#D8F3DC] mt-0.5">
              ~{analytics.avgDiscountToCustomers}% avg shopper savings
            </p>
          </div>
        </div>
      </div>

      {/* Product-Level Market Comparison + AI Recommendation */}
      {insights.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DCE8E0] p-8 text-center text-sm text-[#526B5D]">
          Add products to your farm catalog to view per-product market price benchmarks and AI recommendations.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-lg text-[#143627]">
                Product Benchmark &amp; AI Price Advisor
              </h3>
              <p className="text-xs text-[#526B5D]">
                Select any of your products to compare against dated reference benchmarks and peer farmers.
              </p>
            </div>

            <select
              value={selectedIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              aria-label="Select product for price analytics"
              className="px-4 py-2 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] text-sm font-bold text-[#143627] cursor-pointer"
            >
              {insights.map((ins, idx) => (
                <option key={ins.productId} value={idx}>
                  {ins.productName} (${ins.farmerPrice.toFixed(2)})
                </option>
              ))}
            </select>
          </div>

          {current && (
            <>
              {/* Source & Update Date Banner */}
              <div className="px-4 py-2.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B6356]">
                <span>
                  <strong>Reference Source:</strong> {current.referenceSource}
                </span>
                <span>
                  <strong>Updated:</strong>{' '}
                  {new Date(current.referenceUpdatedAt).toLocaleDateString()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-[#EDF5F0] border border-[#B7E4C7]">
                  <p className="text-xs text-[#2D6A4F] font-semibold">Your Selling Price</p>
                  <p className="font-display font-extrabold text-2xl text-[#143627] mt-1">
                    ${current.farmerPrice.toFixed(2)}
                  </p>
                  <p className="text-[11px] text-[#4B6356]">per {current.unit}</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                  <p className="text-xs text-[#526B5D] font-semibold">Reference Market Price</p>
                  <p className="font-display font-extrabold text-2xl text-[#143627] mt-1">
                    ${current.referencePrice.toFixed(2)}
                  </p>
                  <p className="text-[11px] text-[#5B7265]">Benchmark rate</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                  <p className="text-xs text-[#526B5D] font-semibold">Price Difference</p>
                  <p className="font-display font-extrabold text-2xl text-[#1B4332] mt-1">
                    {current.priceDifference <= 0 ? '-' : '+'}$
                    {Math.abs(current.priceDifference).toFixed(2)}
                  </p>
                  <p className="text-[11px] text-[#4B6356]">
                    {Math.abs(current.priceDifferencePct)}%{' '}
                    {current.priceDifference <= 0 ? 'below' : 'above'} market
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                  <p className="text-xs text-[#526B5D] font-semibold">Market Trend</p>
                  <p className="font-display font-bold text-xl text-[#143627] mt-1 inline-flex items-center gap-1.5 capitalize">
                    {current.trend === 'rising' ? (
                      <TrendingUp className="w-5 h-5 text-[#1B4332]" />
                    ) : current.trend === 'seasonal_dip' ? (
                      <TrendingDown className="w-5 h-5 text-amber-600" />
                    ) : (
                      <Minus className="w-5 h-5 text-[#2D6A4F]" />
                    )}
                    {current.trend.replaceAll('_', ' ')}
                  </p>
                  <p className="text-[11px] text-[#5B7265]">{current.trendPct}% recent shift</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <ReferencePriceChart
                    historicalPrices={current.historicalPrices}
                    title={`6-Month Historical Price Trend (${current.categoryName})`}
                  />

                  {/* Peer Farmer Price Comparison */}
                  <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                    <h4 className="font-display font-bold text-sm text-[#143627] mb-3">
                      Compare Prices Across {current.categoryName} Farmers
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#DCE8E0] text-[#526B5D]">
                            <th className="py-2 pr-3">Farmer</th>
                            <th className="py-2 pr-3">Product</th>
                            <th className="py-2 pr-3">Location</th>
                            <th className="py-2 text-right">Price</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5EFE8]">
                          {current.peerPrices.map((peer) => (
                            <tr
                              key={peer.productId}
                              className={peer.isSelf ? 'bg-[#EDF5F0] font-bold' : ''}
                            >
                              <td className="py-2 pr-3 text-[#143627]">
                                {peer.farmerName} {peer.isSelf ? '(You)' : ''}
                              </td>
                              <td className="py-2 pr-3 text-[#4B6356]">{peer.productName}</td>
                              <td className="py-2 pr-3 text-[#526B5D]">{peer.location}</td>
                              <td className="py-2 text-right font-bold text-[#1B4332]">
                                ${peer.price.toFixed(2)} / {peer.unit}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* AI Price Recommendation Card */}
                <div className="lg:col-span-5">
                  {current.aiRecommendation && (
                    <div className="h-full p-6 rounded-2xl bg-[#143627] text-white flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 text-[#95D5B2] text-xs font-bold">
                            <Sparkles className="w-3.5 h-3.5" />
                            AI-Generated Recommendation
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#74C69D] text-[#0B2218] text-[11px] font-bold">
                            {current.aiRecommendation.pricePosition}
                          </span>
                        </div>

                        <div>
                          <p className="text-xs text-[#B7E4C7]">Suggested Selling Range</p>
                          <p className="font-display font-extrabold text-3xl text-white mt-0.5">
                            ${current.aiRecommendation.suggestedMinPrice.toFixed(2)} – $
                            {current.aiRecommendation.suggestedMaxPrice.toFixed(2)}
                          </p>
                          <p className="text-xs text-[#95D5B2] mt-1">
                            Your entered price: <strong>${current.farmerPrice.toFixed(2)}</strong> •
                            Optimal midpoint:{' '}
                            <strong>${current.aiRecommendation.suggestedOptimalPrice.toFixed(2)}</strong>
                          </p>
                        </div>

                        <p className="text-xs sm:text-sm text-[#D8F3DC] leading-relaxed pt-2 border-t border-white/15">
                          {current.aiRecommendation.explanation}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-white/15 text-[11px] text-[#95D5B2]">
                        <p>
                          <strong>Model:</strong> {current.aiRecommendation.engine}
                        </p>
                        <p className="mt-0.5 text-[#CBE6D3]/80">
                          Disclaimer: AI recommendations are estimates derived from seeded historical benchmarks, category, location, seasonal variation, and live supply/demand—never unverified market claims.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function HarvestCalendarView({ harvests, onRefresh, onNotify }) {
  const [form, setForm] = useState({
    cropName: '',
    categorySlug: 'vegetables',
    plotName: 'Terrace Plot A1',
    harvestDate: '',
    expectedYieldKg: '100',
    preBookingEnabled: true,
    unitPrice: '3.50',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const today = new Date();
  const [calMonth, setCalMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const handleAddHarvest = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createFarmerHarvest({
        ...form,
        expectedYieldKg: Number(form.expectedYieldKg),
        unitPrice: Number(form.unitPrice),
      });
      onNotify(`Scheduled harvest for ${form.cropName}.`);
      setForm({
        cropName: '',
        categorySlug: 'vegetables',
        plotName: 'Terrace Plot A1',
        harvestDate: '',
        expectedYieldKg: '100',
        preBookingEnabled: true,
        unitPrice: '3.50',
        notes: '',
      });
      onRefresh();
    } catch (err) {
      onNotify(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await api.updateFarmerHarvestStatus(id, status);
      onNotify(
        status === 'harvested'
          ? 'Marked harvested and recorded actual harvest date!'
          : 'Harvest schedule updated.'
      );
      onRefresh();
    } catch (err) {
      onNotify(err.message);
    }
  };

  // Build calendar grid for calMonth
  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const harvestByDay = {};
  for (const h of harvests) {
    const dt = new Date(h.harvestDate);
    if (dt.getFullYear() === year && dt.getMonth() === month) {
      const day = dt.getDate();
      harvestByDay[day] = harvestByDay[day] || [];
      harvestByDay[day].push(h);
    }
  }

  return (
    <div className="space-y-6">
      {/* Visual Monthly Harvest Calendar */}
      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#143627]">
              Visual Harvest Calendar
            </h2>
            <p className="text-xs text-[#526B5D]">
              Track expected vs. actual harvest dates and customer pre-bookings.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCalMonth(new Date(year, month - 1, 1))}
              className="p-2 rounded-xl border border-[#DCE8E0] hover:bg-[#F6FAF7] cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-display font-bold text-sm text-[#143627] min-w-[130px] text-center">
              {calMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={() => setCalMonth(new Date(year, month + 1, 1))}
              className="p-2 rounded-xl border border-[#DCE8E0] hover:bg-[#F6FAF7] cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#526B5D] mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} className="h-20 rounded-xl bg-[#F6FAF7]/50" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const dayEvents = harvestByDay[day] || [];
            const isToday =
              today.getFullYear() === year &&
              today.getMonth() === month &&
              today.getDate() === day;

            return (
              <div
                key={day}
                className={`min-h-20 p-1.5 rounded-xl border text-left flex flex-col gap-1 ${
                  isToday
                    ? 'border-[#1B4332] bg-[#EDF5F0]/60'
                    : 'border-[#E5EFE8] bg-[#F6FAF7]/40'
                }`}
              >
                <span
                  className={`text-[11px] font-bold ${
                    isToday ? 'text-[#1B4332]' : 'text-[#4B6356]'
                  }`}
                >
                  {day}
                </span>
                {dayEvents.map((ev) => (
                  <span
                    key={ev.id}
                    className={`block px-1.5 py-0.5 rounded text-[10px] font-semibold truncate ${
                      ev.status === 'harvested'
                        ? 'bg-[#1B4332] text-white'
                        : ev.status === 'ready'
                          ? 'bg-[#74C69D] text-[#0B2218]'
                          : 'bg-white border border-[#C7DFD0] text-[#143627]'
                    }`}
                    title={`${ev.cropName} (${ev.expectedYieldKg} kg)`}
                  >
                    {ev.cropName}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Schedule Form + Harvest List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DCE8E0] p-6">
          <h3 className="font-display font-bold text-lg text-[#143627] mb-1 flex items-center gap-2">
            <CalendarPlus className="w-5 h-5 text-[#1B4332]" />
            <span>Schedule Upcoming Harvest</span>
          </h3>
          <p className="text-xs text-[#526B5D] mb-4">
            Enable customer pre-booking so buyers can reserve fresh harvests before pick day.
          </p>

          <form onSubmit={handleAddHarvest} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Product / Crop Name *
              </label>
              <input
                type="text"
                required
                value={form.cropName}
                onChange={(e) => setForm({ ...form, cropName: e.target.value })}
                placeholder="e.g. Sweet Corn / Heirloom Tomatoes"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Category *
                </label>
                <select
                  value={form.categorySlug}
                  onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm bg-white"
                >
                  <option value="vegetables">Vegetables</option>
                  <option value="fruits">Fruits</option>
                  <option value="grains">Grains</option>
                  <option value="pulses">Pulses</option>
                  <option value="dairy">Dairy</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Expected Quantity (kg) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.expectedYieldKg}
                  onChange={(e) => setForm({ ...form, expectedYieldKg: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Expected Harvest Date *
                </label>
                <input
                  type="date"
                  required
                  value={form.harvestDate}
                  onChange={(e) => setForm({ ...form, harvestDate: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Pre-Book Price ($/kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={form.unitPrice}
                  onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                  Plot / Orchard
                </label>
                <input
                  type="text"
                  value={form.plotName}
                  onChange={(e) => setForm({ ...form, plotName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#143627] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.preBookingEnabled}
                    onChange={(e) =>
                      setForm({ ...form, preBookingEnabled: e.target.checked })
                    }
                    className="accent-[#1B4332] w-4 h-4"
                  />
                  Enable Customer Pre-Booking
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">Notes</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Morning pick time, crate count..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Add to Harvest Calendar</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#DCE8E0] p-6">
          <h3 className="font-display font-bold text-lg text-[#143627] mb-4">
            Scheduled &amp; Completed Harvests ({harvests.length})
          </h3>

          {harvests.length === 0 ? (
            <p className="text-sm text-[#526B5D] py-10 text-center bg-[#F6FAF7] rounded-xl">
              No harvests scheduled yet.
            </p>
          ) : (
            <div className="space-y-3">
              {harvests.map((h) => (
                <div
                  key={h.id}
                  className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display font-bold text-sm text-[#143627]">
                        {h.cropName}
                      </p>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#DCE8E0] text-[11px] font-bold text-[#1B4332] capitalize">
                        {h.status}
                      </span>
                      {h.preBookingEnabled && (
                        <span className="px-2 py-0.5 rounded-full bg-[#EDF5F0] text-[#1B4332] text-[10px] font-bold">
                          Pre-bookable (${Number(h.unitPrice || 3.5).toFixed(2)}/kg •{' '}
                          {h.preBookedKg || 0}/{h.expectedYieldKg} kg booked)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#526B5D] mt-1">
                      Expected: <strong>{new Date(h.harvestDate).toDateString()}</strong> •{' '}
                      {h.plotName} • Est. <strong>{h.expectedYieldKg} kg</strong>
                    </p>
                    {h.actualHarvestDate && (
                      <p className="text-xs text-[#1B4332] font-semibold mt-0.5">
                        Actual Harvest Date: {new Date(h.actualHarvestDate).toDateString()}
                      </p>
                    )}
                    {h.notes && <p className="text-xs text-[#4B6356] mt-1">{h.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {h.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(h.id, 'ready')}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#DCE8E0] text-xs font-semibold text-[#1B4332] cursor-pointer"
                      >
                        Mark Ready
                      </button>
                    )}
                    {h.status !== 'harvested' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(h.id, 'harvested')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Harvested
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
