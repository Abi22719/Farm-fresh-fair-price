import { X, Star, BadgeCheck, Clock, MapPin, ShoppingBasket, ShieldCheck } from 'lucide-react';

export default function ProductModal({
  product,
  cartQuantity,
  onClose,
  onAddToCart,
}) {
  if (!product) return null;

  const { transparency } = product;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B2218]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-[#DCE8E0] max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-[#1B4332] text-[#143627] hover:text-white flex items-center justify-center shadow-md cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative h-64 md:h-auto bg-[#F2F7F4]">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.isRescue && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#1B4332] text-[#D8F3DC] text-xs font-bold shadow">
                Smart Food Rescue • -{product.rescueDiscountPct}%
              </span>
            )}
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs mb-2">
                <span className="font-bold uppercase tracking-wider text-[#2D6A4F]">
                  {product.categoryName}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#143627]">
                  <Star className="w-3.5 h-3.5 fill-[#E9A825] text-[#E9A825]" />
                  {product.rating.toFixed(1)} ({product.reviewsCount} reviews)
                </span>
              </div>

              <h3 className="font-display font-bold text-2xl text-[#143627] leading-tight">
                {product.name}
              </h3>

              <div className="flex items-baseline gap-2.5 mt-3">
                <span className="font-display font-extrabold text-3xl text-[#1B4332]">
                  ${product.price.toFixed(2)}
                </span>
                <span className="text-sm text-[#7D9186] line-through">
                  ${product.marketPrice.toFixed(2)}
                </span>
                <span className="text-xs font-medium text-[#526B5D]">
                  / {product.unit}
                </span>
              </div>

              <p className="text-sm text-[#4B6356] leading-relaxed mt-3">
                {product.description}
              </p>

              {/* Harvest & Origin */}
              <div className="grid grid-cols-2 gap-2.5 mt-4 text-xs">
                <div className="p-2.5 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8]">
                  <span className="flex items-center gap-1 text-[#2D6A4F] font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    Harvest Window
                  </span>
                  <span className="block font-bold text-[#143627] mt-0.5">
                    {product.harvestWindow}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8]">
                  <span className="flex items-center gap-1 text-[#2D6A4F] font-semibold">
                    <MapPin className="w-3.5 h-3.5" />
                    Origin
                  </span>
                  <span className="block font-bold text-[#143627] mt-0.5">
                    {product.origin}
                  </span>
                </div>
              </div>

              {/* Farmer Info */}
              <div className="mt-4 flex items-center gap-3 p-3 rounded-xl bg-[#EDF5F0] border border-[#C7DFD0]">
                <img
                  src={product.farmerAvatar}
                  alt={product.farmerName}
                  className="w-10 h-10 rounded-full object-cover border border-[#74C69D]"
                />
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-[#143627]">
                      {product.farmerName}
                    </span>
                    {product.farmerVerified && (
                      <BadgeCheck className="w-4 h-4 text-[#1B4332]" />
                    )}
                  </div>
                  <p className="text-xs text-[#4B6356]">{product.farmName}</p>
                </div>
              </div>

              {/* Fair Price Breakdown */}
              <div className="mt-4 p-3.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]">
                <div className="flex items-center justify-between text-xs font-bold text-[#143627] mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1B4332]" />
                    Fair Price Split
                  </span>
                  <span className="text-[#1B4332]">
                    ${transparency.farmerReceives.toFixed(2)} ({transparency.farmerSharePct}%) to farmer
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#DCE8E0] overflow-hidden flex">
                  <div
                    style={{ width: `${transparency.farmerSharePct}%` }}
                    className="bg-[#1B4332]"
                  />
                  <div
                    style={{ width: `${100 - transparency.farmerSharePct}%` }}
                    className="bg-[#74C69D]"
                  />
                </div>
                <p className="text-[11px] text-[#526B5D] mt-1.5">
                  You save ${transparency.customerSavings.toFixed(2)} vs. retail
                  while funding direct farm earnings.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => {
                onAddToCart(product);
                onClose();
              }}
              className="w-full py-3.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] disabled:bg-[#9EB3A7] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShoppingBasket className="w-4 h-4" />
              <span>
                {cartQuantity > 0
                  ? `Add Another (${cartQuantity} in basket)`
                  : 'Add to Farm Basket'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
