import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBasket,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import BackButton from '../components/BackButton';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import Navbar from '../components/Navbar';
import FooterSection from '../components/FooterSection';

export default function CartPage() {
  const { user, logout } = useAuth();
  const {
    cart,
    cartCount,
    updateCartQty,
    removeFromCart,
    setCartOpen,
    toast,
  } = useShop();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const subtotal = cart.reduce((s, e) => s + e.product.price * e.quantity, 0);
  const deliveryFee = subtotal === 0 ? 0 : subtotal >= 35 ? 0 : 3.5;
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalTotal = Math.max(0, subtotal + deliveryFee - discountAmount);
  const farmerPayout = cart.reduce(
    (s, e) =>
      s + (e.product.transparency?.farmerReceives ?? Number((e.product.price * 0.888).toFixed(2))) * e.quantity,
    0
  );

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    setValidatingCoupon(true);
    try {
      const res = await api.validateCoupon(couponInput, subtotal);
      setAppliedCoupon(res);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    } finally {
      setValidatingCoupon(false);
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
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="space-y-3">
            <BackButton fallbackPath="/marketplace" />
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#143627]">
              Your Shopping Cart ({cartCount})
            </h1>
          </div>
        </div>

        {cart.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D9E5DD] p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#EDF5F0] text-[#1B4332] flex items-center justify-center mx-auto">
              <ShoppingBasket className="w-8 h-8" />
            </div>
            <h2 className="font-display font-bold text-2xl text-[#143627]">
              Your farm basket is empty
            </h2>
            <p className="text-sm text-[#526B5D] max-w-md mx-auto">
              Browse morning-harvested vegetables, fruits, grains, pulses, and grass-fed dairy directly from local farms.
            </p>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1B4332] text-white text-sm font-bold"
            >
              Explore Marketplace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items */}
            <div className="lg:col-span-8 space-y-4">
              {cart.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-[#DCE8E0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  <Link to={`/products/${product.id}`} className="shrink-0">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-24 h-24 rounded-xl object-cover border border-[#E5EFE8]"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/products/${product.id}`}
                      className="font-display font-bold text-lg text-[#143627] hover:text-[#1B4332]"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-[#526B5D] mt-0.5">
                      Grown by {product.farmerName} • {product.origin}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                      <span className="font-bold text-[#1B4332]">
                        ${product.price.toFixed(2)} / {product.unit}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#EDF5F0] text-[#1B4332] font-semibold">
                        Available stock: {product.stock}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="inline-flex items-center gap-2 bg-[#F6FAF7] border border-[#DCE8E0] rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity - 1)}
                        className="w-8 h-8 rounded-lg bg-white text-[#1B4332] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-bold text-[#143627]">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={quantity >= product.stock}
                        onClick={() => updateCartQty(product.id, quantity + 1)}
                        className="w-8 h-8 rounded-lg bg-white text-[#1B4332] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[72px]">
                      <p className="font-display font-extrabold text-lg text-[#143627]">
                        ${(product.price * quantity).toFixed(2)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="p-2 rounded-xl text-[#6B8074] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#D9E5DD] p-6 space-y-5 shadow-xs">
              <h2 className="font-display font-bold text-xl text-[#143627]">
                Order Summary
              </h2>

              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <label className="text-xs font-semibold text-[#2D4237] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  Coupon Code (e.g. FAIR10 or HARVEST5)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-2 rounded-xl border border-[#DCE8E0] text-sm uppercase focus:outline-none focus:border-[#1B4332]"
                  />
                  <button
                    type="submit"
                    disabled={validatingCoupon || !couponInput.trim()}
                    className="px-4 py-2 rounded-xl bg-[#EDF5F0] hover:bg-[#DCE8E0] text-[#1B4332] text-xs font-bold cursor-pointer"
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
              </form>

              <div className="space-y-2.5 pt-3 border-t border-[#E5EFE8] text-sm">
                <div className="flex justify-between text-[#4B6356]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#143627]">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#4B6356]">
                  <span>Delivery Fee (Free $35+)</span>
                  <span className="font-semibold text-[#143627]">
                    {deliveryFee === 0 ? 'Free' : `$${deliveryFee.toFixed(2)}`}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#1B4332]">
                    <span>Coupon Discount</span>
                    <span className="font-bold">-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-[#E5EFE8] flex justify-between items-baseline">
                  <span className="font-display font-bold text-base text-[#143627]">Total</span>
                  <span className="font-display font-extrabold text-2xl text-[#1B4332]">
                    ${finalTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#EDF5F0] border border-[#C7DFD0] text-xs text-[#143627] flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-[#1B4332]" />
                  Direct Farmer Payout
                </span>
                <strong className="text-[#1B4332]">${farmerPayout.toFixed(2)}</strong>
              </div>

              <Link
                to={`/checkout${appliedCoupon ? `?coupon=${appliedCoupon.code}` : ''}`}
                className="w-full py-3.5 px-5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </aside>
          </div>
        )}
      </main>

      <FooterSection onSelectCategory={() => {}} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-[#143627] text-white text-sm font-medium shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
