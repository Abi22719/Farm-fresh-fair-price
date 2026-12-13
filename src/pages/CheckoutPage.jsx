import { useState, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import BackButton from '../components/BackButton';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import Navbar from '../components/Navbar';
import FooterSection from '../components/FooterSection';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, logout } = useAuth();
  const { cart, cartCount, clearCart, setCartOpen } = useShop();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerMobile, setCustomerMobile] = useState(user?.mobileNumber || '');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [paymentMethod, setPaymentMethod] = useState('cod');

  const [couponCode, setCouponCode] = useState(searchParams.get('coupon') || '');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');

  // Two-step explicit payment confirmation state
  const [paymentIntent, setPaymentIntent] = useState(null);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [upiHandle, setUpiHandle] = useState('customer@okaxis');
  const [cardLast4, setCardLast4] = useState('4242');
  const [selectedBank, setSelectedBank] = useState('State Bank of India');

  const ONLINE_METHODS = ['upi', 'card', 'netbanking'];
  const requiresOnlineVerification = ONLINE_METHODS.includes(paymentMethod);

  const getMaskedSummary = () => {
    if (paymentMethod === 'upi') return upiHandle.trim() || 'UPI Handle';
    if (paymentMethod === 'card') return `Test Card •••• ${cardLast4.replace(/\D/g, '').slice(-4) || '4242'}`;
    if (paymentMethod === 'netbanking') return `${selectedBank} NetBanking`;
    return 'Cash on Delivery';
  };

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Unique idempotency key per checkout session to prevent duplicate submissions
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  const subtotal = cart.reduce((s, e) => s + e.product.price * e.quantity, 0);
  const deliveryFee = subtotal === 0 ? 0 : subtotal >= 35 ? 0 : 3.5;
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalTotal = Number(Math.max(0.5, subtotal + deliveryFee - discountAmount).toFixed(2));

  const handleValidateCoupon = async () => {
    setCouponError('');
    setPaymentIntent(null);
    try {
      const res = await api.validateCoupon(couponCode, subtotal);
      setAppliedCoupon(res);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    }
  };

  const handleStartTestPayment = async () => {
    setError('');
    setPaymentBusy(true);
    try {
      const created = await api.createPaymentIntent(
        cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
        appliedCoupon?.code || '',
        paymentMethod,
        getMaskedSummary()
      );
      setPaymentIntent(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setPaymentBusy(false);
    }
  };

  const handleConfirmTestPayment = async (simulateFailure = false) => {
    if (!paymentIntent?.paymentIntentId) return;
    setError('');
    setPaymentBusy(true);
    try {
      const confirmed = await api.verifyPayment({
        paymentIntentId: paymentIntent.paymentIntentId,
        gatewaySignature: paymentIntent.gatewaySignature,
        simulateFailure,
      });
      setPaymentIntent((prev) => ({
        ...prev,
        status: confirmed.status,
        transactionRef: confirmed.transactionId,
        transactionId: confirmed.transactionId,
        failureReason: confirmed.failureReason || '',
      }));
      if (confirmed.status === 'failed') {
        setError(confirmed.failureReason || 'Test payment declined by gateway. You can retry payment initiation.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPaymentBusy(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!customerName.trim() || !customerEmail.trim() || !customerMobile.trim() || !deliveryAddress.trim()) {
      setError('Please complete your name, email, mobile number, and delivery address.');
      return;
    }

    if (requiresOnlineVerification && paymentIntent?.status !== 'succeeded') {
      setError('Please initiate and verify your online payment before placing the order.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.placeOrder({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerMobile: customerMobile.trim(),
        deliveryAddress: deliveryAddress.trim(),
        paymentMethod,
        paymentIntentId: requiresOnlineVerification ? paymentIntent.paymentIntentId : null,
        couponCode: appliedCoupon?.code || '',
        idempotencyKey,
        items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
      });
      clearCart();
      navigate(`/order-confirmation/${res.orderCode}`, { replace: true });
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
        onOpenCart={() => setCartOpen(false)}
        user={user}
        onLogout={logout}
        activeSection="products"
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-4">
          <BackButton
            fallbackPath="/cart"
            confirmMessage={
              !submitting &&
              (Boolean(paymentIntent) ||
                Boolean(appliedCoupon) ||
                deliveryAddress !== (user?.address || '') ||
                customerMobile !== (user?.mobileNumber || ''))
                ? 'You have entered delivery details or started payment verification. Leaving now will not submit or duplicate your order. Go back anyway?'
                : ''
            }
          />
        </div>

        <h1 className="font-display font-extrabold text-3xl text-[#143627] mb-8">
          Direct Farm Checkout
        </h1>

        {cart.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D9E5DD] p-10 text-center space-y-4">
            <p className="font-display font-bold text-xl text-[#143627]">
              No items in your basket to check out.
            </p>
            <Link
              to="/marketplace"
              className="inline-block px-6 py-3 rounded-xl bg-[#1B4332] text-white text-sm font-bold"
            >
              Browse Fresh Produce
            </Link>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Delivery & Payment */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs space-y-4">
                <h2 className="font-display font-bold text-lg text-[#143627] flex items-center gap-2">
                  <Truck className="w-5 h-5 text-[#1B4332]" />
                  <span>Delivery Information</span>
                </h2>

                {error && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerMobile}
                      onChange={(e) => setCustomerMobile(e.target.value)}
                      placeholder="+15551234567"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                    Complete Delivery Address *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House / Apt, Street, Landmark, City, Postal Code"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs space-y-4">
                <h2 className="font-display font-bold text-lg text-[#143627] flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#1B4332]" />
                  <span>Payment Method</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'upi',
                      title: 'UPI Instant Pay',
                      desc: 'Pay via any UPI ID (verified in Test Payment Mode unless live keys configured).',
                    },
                    {
                      id: 'card',
                      title: 'Debit & Credit Cards',
                      desc: 'Tokenized test checkout — card numbers and CVV are never stored in MongoDB.',
                    },
                    {
                      id: 'netbanking',
                      title: 'Net Banking',
                      desc: 'Select your partner bank and authorize payment before order confirmation.',
                    },
                    {
                      id: 'cod',
                      title: 'Cash on Delivery (COD)',
                      desc: 'Pay in cash or QR upon fresh doorstep delivery.',
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(opt.id);
                        setPaymentIntent(null);
                      }}
                      className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
                        paymentMethod === opt.id
                          ? 'border-[#1B4332] bg-[#EDF5F0]'
                          : 'border-[#DCE8E0] bg-white'
                      }`}
                    >
                      <p className="font-display font-bold text-sm text-[#143627]">{opt.title}</p>
                      <p className="text-xs text-[#526B5D] mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </div>

                {/* Clearly Labelled Test Payment Mode Authorization Flow */}
                {requiresOnlineVerification && (
                  <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#C7DFD0] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wider">
                        Test Payment Mode • No Real Charge
                      </span>
                      <span className="text-[11px] text-[#526B5D]">
                        Server-verified HMAC signature
                      </span>
                    </div>

                    {paymentMethod === 'upi' && (
                      <div>
                        <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                          UPI Virtual Payment Address (Display Only)
                        </label>
                        <input
                          type="text"
                          value={upiHandle}
                          onChange={(e) => setUpiHandle(e.target.value)}
                          placeholder="name@upi"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCE8E0] text-sm"
                        />
                      </div>
                    )}

                    {paymentMethod === 'card' && (
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[#2D4237]">
                          Test Card Last-4 Digits Only (Card Numbers & CVV Never Stored)
                        </label>
                        <input
                          type="text"
                          maxLength={4}
                          value={cardLast4}
                          onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="4242"
                          className="w-40 px-3 py-2 rounded-xl bg-white border border-[#DCE8E0] text-sm font-mono"
                        />
                      </div>
                    )}

                    {paymentMethod === 'netbanking' && (
                      <div>
                        <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                          Select Partner Bank
                        </label>
                        <select
                          value={selectedBank}
                          onChange={(e) => setSelectedBank(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCE8E0] text-sm"
                        >
                          <option value="State Bank of India">State Bank of India</option>
                          <option value="HDFC Bank">HDFC Bank</option>
                          <option value="ICICI Bank">ICICI Bank</option>
                          <option value="Axis Bank">Axis Bank</option>
                        </select>
                      </div>
                    )}

                    {!paymentIntent ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <p className="text-xs text-[#4B6356]">
                          Initiate verification session for <strong>${finalTotal.toFixed(2)}</strong> via{' '}
                          <strong>{paymentMethod.toUpperCase()}</strong>.
                        </p>
                        <button
                          type="button"
                          disabled={paymentBusy}
                          onClick={handleStartTestPayment}
                          className="px-4 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-bold cursor-pointer"
                        >
                          {paymentBusy ? 'Initiating...' : 'Initiate Payment'}
                        </button>
                      </div>
                    ) : paymentIntent.status === 'requires_confirmation' ? (
                      <div className="space-y-3">
                        <p className="text-xs text-[#143627] font-semibold">
                          Session {paymentIntent.paymentIntentId} ({paymentIntent.mode}) • Amount:{' '}
                          <strong>${paymentIntent.amount.toFixed(2)}</strong>
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={paymentBusy}
                            onClick={() => handleConfirmTestPayment(false)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B4332] text-white text-xs font-bold cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>
                              {paymentBusy ? 'Verifying...' : 'Authorize & Verify Payment'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={paymentBusy}
                            onClick={() => handleConfirmTestPayment(true)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-red-200 bg-white text-red-700 text-xs font-bold hover:bg-red-50 cursor-pointer"
                          >
                            Simulate Failed Payment
                          </button>
                        </div>
                      </div>
                    ) : paymentIntent.status === 'failed' ? (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-red-700">
                          Payment Failed ({paymentIntent.failureReason || 'Declined'}) — Transaction ID not confirmed.
                        </p>
                        <button
                          type="button"
                          onClick={() => setPaymentIntent(null)}
                          className="px-3.5 py-1.5 rounded-xl bg-red-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Retry Payment Initiation
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs font-bold text-[#1B4332]">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          Payment Verified ({paymentIntent.transactionRef}) — ready to confirm order!
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Summary & Confirm */}
            <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs space-y-5">
              <h2 className="font-display font-bold text-xl text-[#143627]">
                Order Summary
              </h2>

              <ul className="divide-y divide-[#EFF5F1] max-h-60 overflow-y-auto">
                {cart.map(({ product, quantity }) => (
                  <li key={product.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-11 h-11 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-[#143627] truncate">{product.name}</p>
                        <p className="text-[#526B5D]">
                          {quantity} × ${product.price.toFixed(2)} ({product.unit})
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-[#143627] shrink-0">
                      ${(product.price * quantity).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Coupon */}
              <div className="pt-3 border-t border-[#E5EFE8] space-y-2">
                <label className="text-xs font-semibold text-[#2D4237] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  Apply Coupon (FAIR10 / HARVEST5)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Coupon code"
                    className="flex-1 px-3 py-2 rounded-xl border border-[#DCE8E0] text-sm uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleValidateCoupon}
                    className="px-4 py-2 rounded-xl bg-[#EDF5F0] text-[#1B4332] text-xs font-bold cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-600">{couponError}</p>}
                {appliedCoupon && (
                  <p className="text-xs text-[#1B4332] font-semibold">
                    ✓ {appliedCoupon.code} applied (-${appliedCoupon.discountAmount.toFixed(2)})
                  </p>
                )}
              </div>

              {/* Totals */}
              <div className="space-y-2 pt-3 border-t border-[#E5EFE8] text-sm">
                <div className="flex justify-between text-[#4B6356]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#143627]">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#4B6356]">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-[#143627]">
                    {deliveryFee === 0 ? 'Free' : `$${deliveryFee.toFixed(2)}`}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#1B4332]">
                    <span>Discount</span>
                    <span className="font-bold">-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-[#E5EFE8] flex justify-between items-baseline">
                  <span className="font-display font-bold text-base text-[#143627]">Final Total</span>
                  <span className="font-display font-extrabold text-2xl text-[#1B4332] tabular-nums">
                    ${finalTotal.toFixed(2)}
                  </span>
                </div>
                {subtotal > 0 && (() => {
                  const comm = Number((subtotal * 0.06).toFixed(2));
                  const proc = paymentMethod === 'cod' ? 0 : Number((subtotal * 0.022 + 0.15).toFixed(2));
                  const handling = Number((subtotal * 0.03).toFixed(2));
                  const netFarmer = Number(Math.max(0, subtotal - comm - proc - handling).toFixed(2));
                  return (
                    <div className="mt-3 p-3.5 rounded-xl bg-[#FAF8F2] border border-[#E6DFCE] space-y-1 text-xs text-[#4B6356]">
                      <p className="font-bold text-[#143627] mb-1">Estimated Payout Ledger Breakdown</p>
                      <div className="flex justify-between">
                        <span>Produce Purchase Amount</span>
                        <span className="tabular-nums font-medium">${subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Platform Commission (6%)</span>
                        <span className="tabular-nums">-${comm.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Payment Processing ({paymentMethod === 'cod' ? 'COD $0' : 'Gateway'})</span>
                        <span className="tabular-nums">-${proc.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between pb-1 border-b border-[#E6DFCE]">
                        <span>Cold-Chain &amp; QA Handling (3%)</span>
                        <span className="tabular-nums">-${handling.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-[#1B4332] pt-0.5">
                        <span>Net Verified Farmer Payout</span>
                        <span className="tabular-nums">${netFarmer.toFixed(2)}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <button
                type="submit"
                disabled={
                  submitting ||
                  (requiresOnlineVerification && paymentIntent?.status !== 'succeeded')
                }
                className="w-full py-3.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] disabled:bg-[#9EB3A7] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? 'Confirming Order...' : 'Confirm Direct Farm Order'}</span>
              </button>
            </aside>
          </form>
        )}
      </main>

      <FooterSection onSelectCategory={() => {}} />
    </div>
  );
}
