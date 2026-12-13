import { Link } from 'react-router-dom';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBasket,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export default function CartDrawer({
  open,
  onClose,
  cartItems,
  onUpdateQty,
  onRemoveItem,
}) {
  if (!open) return null;

  const subtotal = cartItems.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0
  );
  const deliveryFee = subtotal === 0 ? 0 : subtotal >= 35 ? 0 : 3.5;
  const total = subtotal + deliveryFee;
  const farmerPayout = cartItems.reduce(
    (sum, entry) =>
      sum +
      (entry.product.transparency?.farmerReceives ?? Number((entry.product.price * 0.888).toFixed(2))) *
        entry.quantity,
    0
  );
  const retailTotal = cartItems.reduce(
    (sum, entry) => sum + entry.product.marketPrice * entry.quantity,
    0
  );
  const totalSaved = Math.max(0, retailTotal - subtotal);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B2218]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping basket"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E5EFE8] flex items-center justify-between bg-[#F6FAF7]">
          <div className="flex items-center gap-2.5">
            <ShoppingBasket className="w-5 h-5 text-[#1B4332]" />
            <h2 className="font-display font-bold text-lg text-[#143627]">
              Your Farm Basket
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close basket"
            className="p-2 rounded-xl hover:bg-[#E5EFE8] text-[#4B6356] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {cartItems.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-14 h-14 rounded-2xl bg-[#EDF5F0] text-[#2D6A4F] flex items-center justify-center mx-auto mb-4">
                <ShoppingBasket className="w-7 h-7" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#143627]">
                Your basket is empty
              </h3>
              <p className="text-sm text-[#526B5D] mt-1 max-w-xs mx-auto mb-6">
                Add fresh vegetables, fruits, grains, pulses, or Smart Food Rescue
                crates directly from local farms.
              </p>
              <Link
                to="/marketplace"
                onClick={onClose}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4332] text-white text-sm font-bold"
              >
                Browse Marketplace
              </Link>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {cartItems.map(({ product, quantity }) => (
                  <li
                    key={product.id}
                    className="flex gap-3.5 p-3.5 rounded-2xl border border-[#DCE8E0] bg-white"
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E5EFE8]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/products/${product.id}`}
                          onClick={onClose}
                          className="font-semibold text-sm text-[#143627] truncate hover:text-[#1B4332]"
                        >
                          {product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="text-[#7D9186] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-[11px] text-[#526B5D]">
                        ${product.price.toFixed(2)} / {product.unit} • {product.stock} left
                      </p>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center gap-2 bg-[#F6FAF7] border border-[#DCE8E0] rounded-lg px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity - 1)}
                            className="p-1 text-[#1B4332] hover:bg-white rounded cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold text-[#143627] min-w-4 text-center">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity + 1)}
                            disabled={quantity >= product.stock}
                            className="p-1 text-[#1B4332] hover:bg-white rounded disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="font-display font-bold text-sm text-[#1B4332]">
                          ${(product.price * quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Fair Price Impact Summary */}
              <div className="rounded-2xl bg-[#EDF5F0] border border-[#C7DFD0] p-4 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#143627]">
                  <ShieldCheck className="w-4 h-4 text-[#1B4332]" />
                  <span>Direct Fair-Price Impact</span>
                </div>
                <div className="flex justify-between text-[#4B6356]">
                  <span>Estimated net farmer payout (after fees)</span>
                  <strong className="text-[#1B4332] tabular-nums">${farmerPayout.toFixed(2)}</strong>
                </div>
                <div className="flex justify-between text-[#4B6356]">
                  <span>You saved vs. supermarket</span>
                  <strong className="text-[#1B4332]">${totalSaved.toFixed(2)}</strong>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        {cartItems.length > 0 && (
          <div className="p-6 border-t border-[#E5EFE8] bg-[#F6FAF7] space-y-3">
            <div className="space-y-1 text-xs text-[#4B6356]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-[#143627]">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery (Free $35+)</span>
                <span className="font-semibold text-[#143627]">
                  {deliveryFee === 0 ? 'Free' : `$${deliveryFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#143627] pt-1">
                <span>Estimated Total</span>
                <span className="font-display text-lg text-[#1B4332]">
                  ${total.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/cart"
                onClick={onClose}
                className="py-3 px-4 rounded-xl border border-[#1B4332] text-center text-xs sm:text-sm font-bold text-[#1B4332] hover:bg-white transition-colors"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={onClose}
                className="py-3 px-4 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
