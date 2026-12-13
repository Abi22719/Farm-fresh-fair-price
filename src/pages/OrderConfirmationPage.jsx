import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, ShieldCheck, ArrowRight, PackageCheck } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import Navbar from '../components/Navbar';
import FooterSection from '../components/FooterSection';
import BackButton from '../components/BackButton';

export default function OrderConfirmationPage() {
  const { orderCode } = useParams();
  const { user, logout } = useAuth();
  const { cartCount, setCartOpen } = useShop();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getOrderByCode(orderCode)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orderCode]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAF7]">
      <Navbar
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(false)}
        user={user}
        onLogout={logout}
        activeSection="products"
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-5">
        <div>
          <BackButton fallbackPath="/marketplace" skipPaths={['/checkout']} />
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-20 text-[#1B4332] gap-2">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Loading order confirmation...</span>
          </div>
        ) : error || !order ? (
          <div className="bg-white rounded-2xl border border-[#D9E5DD] p-10 text-center space-y-4">
            <p className="font-bold text-lg text-[#143627]">{error || 'Order not found'}</p>
            <Link
              to="/marketplace"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#1B4332] text-white text-sm font-bold"
            >
              Return to Marketplace
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-8 shadow-sm space-y-6">
            <div className="text-center space-y-3 pb-6 border-b border-[#E5EFE8]">
              <CheckCircle2 className="w-14 h-14 text-[#1B4332] mx-auto" />
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#EDF5F0] text-[#1B4332] text-xs font-bold">
                Order Confirmed • {order.orderCode}
              </span>
              <h1 className="font-display font-extrabold text-3xl text-[#143627]">
                Thank You, {order.customerName}!
              </h1>
              <p className="text-sm text-[#4B6356] max-w-lg mx-auto">
                Your order has been stored in MongoDB, stock has been reserved, and the partner farmer(s) have been notified.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                <span className="text-[#526B5D] block">Order Status</span>
                <strong className="text-sm text-[#143627] capitalize">
                  {order.status.replaceAll('_', ' ')}
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                <span className="text-[#526B5D] block">Payment Status</span>
                <strong className="text-sm text-[#1B4332] capitalize">
                  {order.paymentStatus.replaceAll('_', ' ')}
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#EDF5F0] border border-[#B7E4C7]">
                <span className="text-[#2D6A4F] block">Direct To Farmers</span>
                <strong className="text-sm text-[#1B4332]">${order.farmerPayout.toFixed(2)}</strong>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#4B6356]">
              <p>
                <strong>Delivery Address:</strong> {order.deliveryAddress}
              </p>
              {order.customerMobile && (
                <p>
                  <strong>Mobile:</strong> {order.customerMobile}
                </p>
              )}
            </div>

            <div className="space-y-3 pt-3 border-t border-[#E5EFE8]">
              <h2 className="font-display font-bold text-base text-[#143627] flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-[#1B4332]" />
                <span>Ordered Items</span>
              </h2>
              {order.items.map((it, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8] text-xs"
                >
                  <div>
                    <p className="font-bold text-[#143627]">{it.name}</p>
                    <p className="text-[#526B5D]">
                      {it.quantity} × ${it.unitPrice.toFixed(2)} ({it.unit || 'unit'})
                    </p>
                  </div>
                  <strong className="text-[#1B4332]">${it.lineTotal.toFixed(2)}</strong>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 pt-3 border-t border-[#E5EFE8] text-sm">
              <div className="flex justify-between text-[#526B5D]">
                <span>Subtotal</span>
                <span>${order.subtotalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#526B5D]">
                <span>Delivery</span>
                <span>{order.deliveryFee === 0 ? 'Free' : `$${order.deliveryFee.toFixed(2)}`}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-[#1B4332]">
                  <span>Coupon ({order.couponCode})</span>
                  <span>-${order.discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-display font-extrabold text-lg text-[#143627] pt-2">
                <span>Total</span>
                <span className="text-[#1B4332] tabular-nums">${order.totalAmount.toFixed(2)}</span>
              </div>
            </div>

            {/* Verified Farmer Payout Breakdown */}
            <div className="p-4 rounded-xl bg-[#FAF8F2] border border-[#E6DFCE] space-y-1.5 text-xs text-[#4B6356]">
              <p className="font-bold text-[#143627] mb-1">
                Verified Farmer Payout Breakdown
              </p>
              <div className="flex justify-between">
                <span>Customer Produce Purchase Amount</span>
                <span className="tabular-nums font-medium">${order.subtotalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Less: Platform Commission</span>
                <span className="tabular-nums">-${Number(order.platformCommission || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Less: Payment Processing Charge</span>
                <span className="tabular-nums">-${Number(order.paymentProcessingFee || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between pb-1.5 border-b border-[#E6DFCE]">
                <span>Less: Cold-Chain &amp; Handling Deductions</span>
                <span className="tabular-nums">-${Number(order.handlingDeductions || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-[#1B4332] pt-0.5">
                <span>Net Verified Farmer Payout</span>
                <span className="tabular-nums">${Number(order.farmerPayout || 0).toFixed(2)}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#EDF5F0] border border-[#B7E4C7] flex items-center gap-2.5 text-xs text-[#143627]">
              <ShieldCheck className="w-5 h-5 text-[#1B4332] shrink-0" />
              <span>
                You can track live farmer acceptance &amp; harvest status updates anytime in your Customer Dashboard.
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/marketplace"
                className="flex-1 text-center py-3 px-4 rounded-xl border border-[#DCE8E0] text-sm font-bold text-[#1B4332] hover:bg-[#F6FAF7]"
              >
                Continue Shopping
              </Link>
              <Link
                to={`/track-order/${order.orderCode}`}
                className="flex-1 text-center py-3 px-4 rounded-xl border border-[#1B4332] bg-[#EDF5F0] text-sm font-bold text-[#1B4332] hover:bg-[#DCEEE2] inline-flex items-center justify-center gap-1.5"
              >
                <span>Track Order on Map</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {user && (
                <Link
                  to="/dashboard/customer"
                  className="flex-1 text-center py-3 px-4 rounded-xl bg-[#1B4332] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <span>Customer Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        )}
      </main>

      <FooterSection onSelectCategory={() => {}} />
    </div>
  );
}
