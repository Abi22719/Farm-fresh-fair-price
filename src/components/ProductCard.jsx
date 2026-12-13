import { Link } from 'react-router-dom';
import {
  Star,
  Plus,
  Minus,
  ShoppingBasket,
  BadgeCheck,
  Clock,
  Eye,
  Heart,
  MapPin,
} from 'lucide-react';

export default function ProductCard({
  product,
  cartQuantity = 0,
  wishlisted = false,
  onToggleWishlist,
  onAddToCart,
  onUpdateQty,
  onQuickView,
  onSelectFarmer,
}) {
  const savingsPct = product.marketPrice
    ? Math.round(((product.marketPrice - product.price) / product.marketPrice) * 100)
    : 0;

  const isLowStock = product.stock > 0 && product.stock <= (product.lowStockThreshold ?? 10);
  const isOutOfStock = product.stock <= 0 || product.availabilityStatus === 'out_of_stock';

  return (
    <article className="group bg-white rounded-xl border border-[#D9E5DD] hover:border-[#2D6A4F]/60 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
      {/* Consistent Image Container */}
      <div className="relative h-52 w-full overflow-hidden bg-[#F2F7F4]">
        <Link to={`/products/${product.id}`} className="block w-full h-full">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        </Link>

        {/* Top Badges & Wishlist */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-sm text-[11px] font-semibold text-[#1B4332] border border-[#D9E5DD] shadow-xs">
            <Clock className="w-3 h-3 text-[#2D6A4F]" />
            {product.harvestWindow}
          </span>

          <div className="flex items-center gap-1.5">
            {product.isRescue ? (
              <span className="px-2.5 py-1 rounded-md bg-[#1B4332] text-white text-[11px] font-bold shadow-xs">
                -{product.rescueDiscountPct}% Rescue
              </span>
            ) : savingsPct > 0 ? (
              <span className="px-2.5 py-1 rounded-md bg-[#EDF5F0] border border-[#B7E4C7] text-[#1B4332] text-[11px] font-bold shadow-xs">
                Save {savingsPct}%
              </span>
            ) : null}

            {onToggleWishlist && (
              <button
                type="button"
                onClick={() => onToggleWishlist(product)}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className={`w-8 h-8 rounded-lg flex items-center justify-center border shadow-xs transition-colors cursor-pointer ${
                  wishlisted
                    ? 'bg-[#1B4332] border-[#1B4332] text-white'
                    : 'bg-white/95 border-[#D9E5DD] text-[#4B6356] hover:text-[#1B4332]'
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-white' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* View Details / Quick View */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-[#1B4332] text-[#143627] hover:text-white text-[11px] font-semibold border border-[#D9E5DD] shadow-xs transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Quick View</span>
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          {/* Category & Rating */}
          <div className="flex items-center justify-between gap-2 text-xs mb-2">
            <span className="uppercase tracking-wider font-bold text-[#2D6A4F]">
              {product.categoryName}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#143627]">
              <Star className="w-3.5 h-3.5 fill-[#E9A825] text-[#E9A825]" />
              {Number(product.rating || 4.9).toFixed(1)}
              <span className="text-[#6B8074] font-normal">({product.reviewsCount || 0})</span>
            </span>
          </div>

          {/* Product Name */}
          <Link
            to={`/products/${product.id}`}
            className="block font-display font-bold text-lg text-[#143627] leading-snug group-hover:text-[#1B4332]"
          >
            {product.name}
          </Link>
          <p className="text-xs text-[#5B7265] mt-1 line-clamp-2 leading-relaxed">
            {product.description}
          </p>

          {/* Farmer Name & Location */}
          <button
            type="button"
            onClick={() => onSelectFarmer && onSelectFarmer(product.farmerId)}
            className="mt-3 w-full flex items-center gap-2.5 p-2 rounded-xl bg-[#F6FAF7] hover:bg-[#EDF5F0] border border-[#E5EFE8] text-left transition-colors cursor-pointer"
          >
            <img
              src={product.farmerAvatar}
              alt={product.farmerName}
              className="w-7 h-7 rounded-full object-cover border border-[#B7E4C7] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="text-xs font-semibold text-[#143627] truncate">
                  {product.farmerName}
                </span>
                {product.farmerVerified && (
                  <BadgeCheck className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-[#5B7265] truncate flex items-center gap-1">
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{product.origin || product.farmerLocation}</span>
              </p>
            </div>
          </button>
        </div>

        {/* Pricing, Stock Availability & Cart Action */}
        <div className="pt-3 border-t border-[#EFF5F1]">
          <div className="flex items-end justify-between gap-2 mb-3">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display font-extrabold text-2xl text-[#1B4332]">
                  ${product.price.toFixed(2)}
                </span>
                <span className="text-xs text-[#7D9186] line-through">
                  ${product.marketPrice.toFixed(2)}
                </span>
              </div>
              <p className="text-[11px] text-[#526B5D] font-medium">
                per {product.unit} •{' '}
                <span className="text-[#2D6A4F] font-semibold">
                  ${product.transparency.farmerReceives.toFixed(2)} to farmer
                </span>
              </p>
            </div>

            <span
              className={`text-[11px] font-bold px-2 py-1 rounded-lg border shrink-0 ${
                isOutOfStock
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : isLowStock
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-[#F6FAF7] text-[#1B4332] border-[#E2ECE6]'
              }`}
            >
              {isOutOfStock
                ? 'Out of stock'
                : isLowStock
                  ? `Only ${product.stock} left`
                  : `In stock (${product.stock})`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {cartQuantity > 0 ? (
              <div className="flex-1 flex items-center justify-between bg-[#EDF5F0] border border-[#B7E4C7] rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.id, cartQuantity - 1)}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 rounded-lg bg-white text-[#1B4332] hover:bg-[#1B4332] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold text-[#143627]">
                  {cartQuantity} in basket
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.id, cartQuantity + 1)}
                  disabled={cartQuantity >= product.stock}
                  aria-label="Increase quantity"
                  className="w-9 h-9 rounded-lg bg-white text-[#1B4332] hover:bg-[#1B4332] hover:text-white disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => onAddToCart(product)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#1B4332] hover:bg-[#143627] disabled:bg-[#9EB3A7] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
              >
                <ShoppingBasket className="w-4 h-4" />
                <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
              </button>
            )}

            <Link
              to={`/products/${product.id}`}
              className="px-3 py-2.5 rounded-xl border border-[#DCE8E0] hover:border-[#1B4332] text-xs font-bold text-[#1B4332] hover:bg-[#F6FAF7] transition-colors shrink-0"
            >
              Details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
