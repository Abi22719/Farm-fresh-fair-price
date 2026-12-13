import {
  CheckCircle2,
  ShieldCheck,
  Wallet,
  Sprout,
  Scale,
  Info,
} from 'lucide-react';

const BENEFITS = [
  {
    icon: Wallet,
    title: 'Verified Net Farmer Payout',
    description:
      'Farmer earnings are calculated from actual completed transactions minus transparent platform commission, payment gateway fees, and chilled handling costs.',
  },
  {
    icon: Scale,
    title: 'Transparent Farm-Gate Pricing',
    description:
      'Removing multi-tier wholesale brokers lowers household grocery costs while keeping every cost deduction itemized.',
  },
  {
    icon: Sprout,
    title: 'Zero Cold-Storage Wax or Ripeners',
    description:
      'Harvests move straight from field to chilled delivery without warehouse storage coatings or artificial ethylene ripening.',
  },
  {
    icon: ShieldCheck,
    title: 'Full Lot-Level Traceability',
    description:
      'Verify the farm, growing practice, harvest date, and itemized payout behind every basket before checking out.',
  },
];

export default function FairPriceSection({ verifiedLedger = null }) {
  const hasVerifiedOrders = (verifiedLedger?.verifiedOrderCount || 0) > 0;
  const schedule = verifiedLedger?.feeSchedule || {
    commissionRate: 0.06,
    paymentRate: 0.022,
    paymentFixed: 0.15,
    handlingRate: 0.03,
  };

  const purchaseAmt = hasVerifiedOrders ? verifiedLedger.customerPurchaseTotal : 0;
  const farmerAmt = hasVerifiedOrders ? verifiedLedger.farmerPayoutTotal : 0;
  const commAmt = hasVerifiedOrders ? verifiedLedger.platformCommissionTotal : 0;
  const payAmt = hasVerifiedOrders ? verifiedLedger.paymentProcessingTotal : 0;
  const handlingAmt = hasVerifiedOrders ? verifiedLedger.handlingDeductionsTotal : 0;
  const sharePct = hasVerifiedOrders ? verifiedLedger.verifiedSharePct : null;

  const commPctLabel = `${(schedule.commissionRate * 100).toFixed(1)}%`;
  const handlingPctLabel = `${(schedule.handlingRate * 100).toFixed(1)}%`;
  const payPctLabel = `${(schedule.paymentRate * 100).toFixed(1)}% + $${Number(schedule.paymentFixed).toFixed(2)}`;

  const barFarmerPct =
    purchaseAmt > 0 ? Math.max(5, Math.min(95, (farmerAmt / purchaseAmt) * 100)) : 86;
  const barFeesPct = purchaseAmt > 0 ? Math.max(5, 100 - barFarmerPct) : 14;

  return (
    <section id="about-us" className="py-16 lg:py-22 bg-[#FAF8F2] border-y border-[#E6DFCE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Benefits Copy */}
          <div className="lg:col-span-6">
            <span className="inline-block text-xs font-bold uppercase tracking-[0.18em] text-[#B6862C] mb-2">
              Fair Price Ledger Transparency
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#143627] tracking-tight mb-4">
              Every Dollar You Spend Is Itemized
            </h2>
            <p className="text-sm sm:text-base text-[#4B6356] leading-relaxed mb-8">
              Rather than hiding broker markups behind generic marketing numbers, we compute
              verified farmer payouts directly from completed transactions in MongoDB and disclose
              every platform, payment processing, and cold-chain deduction openly.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {BENEFITS.map((b) => {
                const Icon = b.icon;
                return (
                  <div
                    key={b.title}
                    className="bg-white rounded-xl p-5 border border-[#D9E5DD] shadow-xs"
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#EDF5F0] text-[#1B4332] flex items-center justify-center mb-3.5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-base text-[#143627] mb-1.5">
                      {b.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#526B5D] leading-relaxed">
                      {b.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Live Verified Transaction Ledger */}
          <div className="lg:col-span-6">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#D9E5DD] shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E8F0EB]">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                    Verified Transaction Ledger
                  </span>
                  <h3 className="font-display font-bold text-xl text-[#143627] mt-0.5">
                    {hasVerifiedOrders
                      ? `Computed From ${verifiedLedger.verifiedOrderCount} Verified Orders`
                      : 'Disclosed Payout Settlement Formula'}
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-md bg-[#FBF7EC] border border-[#E9D9B3] text-[#8A5A00] text-xs font-bold">
                  {sharePct !== null ? `${sharePct}% Net Verified` : 'Live DB Audited'}
                </span>
              </div>

              {/* Verified Ledger Rows */}
              <div className="space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between py-2 border-b border-[#F0F5F2]">
                  <span className="font-semibold text-[#143627]">Customer Purchase Amount</span>
                  <strong className="font-bold text-[#143627] tabular-nums">
                    {hasVerifiedOrders ? `$${purchaseAmt.toFixed(2)}` : 'Per verified basket'}
                  </strong>
                </div>
                <div className="flex items-center justify-between py-1.5 text-[#4B6356]">
                  <span>Less: Platform Commission ({commPctLabel})</span>
                  <span className="tabular-nums font-medium">
                    {hasVerifiedOrders ? `-$${commAmt.toFixed(2)}` : `-${commPctLabel}`}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 text-[#4B6356]">
                  <span>Less: Payment Processing ({payPctLabel} online / $0 COD)</span>
                  <span className="tabular-nums font-medium">
                    {hasVerifiedOrders ? `-$${payAmt.toFixed(2)}` : 'Actual gateway fee'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 text-[#4B6356] border-b border-[#E8F0EB] pb-3">
                  <span>Less: Cold-Chain &amp; QA Handling ({handlingPctLabel})</span>
                  <span className="tabular-nums font-medium">
                    {hasVerifiedOrders ? `-$${handlingAmt.toFixed(2)}` : `-${handlingPctLabel}`}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="flex items-center gap-1.5 font-bold text-[#1B4332]">
                    <CheckCircle2 className="w-4 h-4 text-[#2D6A4F]" />
                    Verified Farmer Payout
                  </span>
                  <strong className="font-display font-bold text-lg text-[#1B4332] tabular-nums">
                    {hasVerifiedOrders
                      ? `$${farmerAmt.toFixed(2)} (${sharePct}%)`
                      : 'Calculated per order'}
                  </strong>
                </div>
              </div>

              {/* Visual Ratio Bar */}
              {hasVerifiedOrders && (
                <div>
                  <div className="h-7 rounded-lg overflow-hidden flex text-[11px] font-bold">
                    <div
                      style={{ width: `${barFarmerPct}%` }}
                      className="bg-[#1B4332] text-white flex items-center justify-center px-2 truncate"
                    >
                      Farmer Net {sharePct}%
                    </div>
                    <div
                      style={{ width: `${barFeesPct}%` }}
                      className="bg-[#D4A338] text-[#14241B] flex items-center justify-center px-2 truncate"
                    >
                      Disclosed Fees {(100 - sharePct).toFixed(1)}%
                    </div>
                  </div>
                </div>
              )}

              {/* Clear Explanation */}
              <div className="p-3.5 rounded-xl bg-[#F6FAF7] border border-[#D9E5DD] flex items-start gap-2.5 text-xs text-[#4B6356] leading-relaxed">
                <Info className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#143627]">How your payout works:</strong> Every completed
                  order stores its exact gross purchase amount minus platform commission, payment
                  processing fee, and chilled handling deduction in MongoDB. Every order page displays
                  the exact dollar receipt.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
