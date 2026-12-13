/**
 * Verified Farmer Payout Ledger Engine
 *
 * Computes actual farmer payout from purchase amount minus transparent deductions:
 *   Farmer Payout = Customer Purchase Amount
 *                   - Platform Commission
 *                   - Payment Processing Charges
 *                   - Cold-Chain & Quality Handling Deductions
 *
 * Never uses a static 88% / 99% marketing ratio for ledger accounting.
 */

export function getFeeSchedule() {
  const commissionRate = Math.min(
    0.25,
    Math.max(0, Number(process.env.PLATFORM_COMMISSION_RATE ?? 0.06))
  );
  const paymentRate = Math.min(
    0.1,
    Math.max(0, Number(process.env.PAYMENT_FEE_RATE ?? 0.022))
  );
  const paymentFixed = Math.max(0, Number(process.env.PAYMENT_FEE_FIXED ?? 0.15));
  const handlingRate = Math.min(
    0.15,
    Math.max(0, Number(process.env.HANDLING_DEDUCTION_RATE ?? 0.03))
  );

  return {
    commissionRate,
    paymentRate,
    paymentFixed,
    handlingRate,
  };
}

export function calculateOrderLedgerBreakdown(grossPurchaseAmount, paymentMethod = 'cod') {
  const purchase = Number(Math.max(0, Number(grossPurchaseAmount || 0)).toFixed(2));
  if (purchase <= 0) {
    return {
      customerPurchaseAmount: 0,
      platformCommission: 0,
      paymentProcessingFee: 0,
      handlingDeductions: 0,
      otherDeductions: 0,
      farmerPayout: 0,
      effectiveFarmerPct: 0,
    };
  }

  const { commissionRate, paymentRate, paymentFixed, handlingRate } = getFeeSchedule();

  const platformCommission = Number((purchase * commissionRate).toFixed(2));
  const isOnlinePayment = paymentMethod && paymentMethod !== 'cod';
  const paymentProcessingFee = isOnlinePayment
    ? Number((purchase * paymentRate + paymentFixed).toFixed(2))
    : 0;
  const handlingDeductions = Number((purchase * handlingRate).toFixed(2));
  const otherDeductions = 0;

  const totalDeductions =
    platformCommission + paymentProcessingFee + handlingDeductions + otherDeductions;
  const farmerPayout = Number(Math.max(0, purchase - totalDeductions).toFixed(2));
  const effectiveFarmerPct = Number(((farmerPayout / purchase) * 100).toFixed(1));

  return {
    customerPurchaseAmount: purchase,
    platformCommission,
    paymentProcessingFee,
    handlingDeductions,
    otherDeductions,
    farmerPayout,
    effectiveFarmerPct,
  };
}

export function allocateOrderItemPayout(lineTotal, orderLedger) {
  if (!orderLedger || orderLedger.customerPurchaseAmount <= 0) return 0;
  const ratio = orderLedger.farmerPayout / orderLedger.customerPurchaseAmount;
  return Number((Number(lineTotal || 0) * ratio).toFixed(2));
}

/**
 * Aggregates real completed & paid transactions from MongoDB Orders.
 * Never returns fabricated metrics when zero verified transactions exist.
 */
export async function computeVerifiedLedgerSummary(OrderModel, extraMatch = {}) {
  const verifiedOrders = await OrderModel.find({
    status: { $ne: 'rejected' },
    paymentStatus: { $in: ['paid', 'pending_cod'] },
    $or: [{ status: 'completed' }, { paymentStatus: 'paid' }],
    ...extraMatch,
  }).lean();

  let customerPurchaseTotal = 0;
  let farmerPayoutTotal = 0;
  let platformCommissionTotal = 0;
  let paymentProcessingTotal = 0;
  let handlingDeductionsTotal = 0;
  let otherDeductionsTotal = 0;

  for (const ord of verifiedOrders) {
    const gross = Number(ord.subtotalAmount || ord.totalAmount || 0);
    // Use stored itemized fields if present; otherwise derive consistently from order's paymentMethod
    const fallback = calculateOrderLedgerBreakdown(gross, ord.paymentMethod || 'cod');
    const comm =
      typeof ord.platformCommission === 'number' && ord.platformCommission > 0
        ? ord.platformCommission
        : fallback.platformCommission;
    const payFee =
      typeof ord.paymentProcessingFee === 'number' && (ord.paymentProcessingFee > 0 || ord.paymentMethod === 'cod')
        ? ord.paymentProcessingFee
        : fallback.paymentProcessingFee;
    const handling =
      typeof ord.handlingDeductions === 'number' && ord.handlingDeductions > 0
        ? ord.handlingDeductions
        : fallback.handlingDeductions;
    const other = Number(ord.otherDeductions || 0);
    const payout =
      typeof ord.farmerPayout === 'number' && ord.farmerPayout > 0
        ? ord.farmerPayout
        : Math.max(0, gross - comm - payFee - handling - other);

    customerPurchaseTotal += gross;
    platformCommissionTotal += comm;
    paymentProcessingTotal += payFee;
    handlingDeductionsTotal += handling;
    otherDeductionsTotal += other;
    farmerPayoutTotal += payout;
  }

  const roundedPurchase = Number(customerPurchaseTotal.toFixed(2));
  const roundedPayout = Number(farmerPayoutTotal.toFixed(2));
  const verifiedSharePct =
    roundedPurchase > 0 ? Number(((roundedPayout / roundedPurchase) * 100).toFixed(1)) : null;

  return {
    verifiedOrderCount: verifiedOrders.length,
    customerPurchaseTotal: roundedPurchase,
    farmerPayoutTotal: roundedPayout,
    platformCommissionTotal: Number(platformCommissionTotal.toFixed(2)),
    paymentProcessingTotal: Number(paymentProcessingTotal.toFixed(2)),
    handlingDeductionsTotal: Number(handlingDeductionsTotal.toFixed(2)),
    otherDeductionsTotal: Number(otherDeductionsTotal.toFixed(2)),
    verifiedSharePct,
    feeSchedule: getFeeSchedule(),
  };
}
