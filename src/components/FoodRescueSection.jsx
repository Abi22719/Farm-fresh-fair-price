import { Recycle, Clock, ShoppingBasket, Plus, Minus, Sparkles } from 'lucide-react';

export default function FoodRescueSection({
  rescueProducts,
  cartMap,
  onAddToCart,
  onUpdateQty,
  onQuickView,
}) {
  return (
    <section
      id="food-rescue"
      className="py-16 lg:py-24 bg-[#EDF5F0] border-y border-[#D4E4DA]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Feature Banner */}
        <div className="rounded-2xl bg-[#1B4332] text-white overflow-hidden shadow-md mb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-[#95D5B2] text-xs font-bold uppercase tracking-wider mb-4">
                <Recycle className="w-3.5 h-3.5" />
                <span>Smart Food Rescue • Zero Farm Waste</span>
              </div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-white mb-4">
                Rescue Peak-Fresh Surplus Harvests at Up to 50% Off
              </h2>
              <p className="text-sm sm:text-base text-[#D8F3DC] leading-relaxed max-w-xl mb-6">
                Supermarkets reject up to 28% of nutritious farm produce simply
                for being curved, oversized, or extra morning surplus. Our Smart
                Food Rescue connects these vibrant crops straight to your kitchen—saving
                you money while protecting farmer livelihoods.
              </p>

              <div className="grid grid-cols-3 gap-3 sm:gap-4 max-w-lg">
                <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
                  <p className="font-display font-bold text-xl sm:text-2xl text-white">
                    45–50%
                  </p>
                  <p className="text-[11px] text-[#B7E4C7]">Shopper savings</p>
                </div>
                <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
                  <p className="font-display font-bold text-xl sm:text-2xl text-white">
                    14.8 Tons
                  </p>
                  <p className="text-[11px] text-[#B7E4C7]">Harvest rescued</p>
                </div>
                <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
                  <p className="font-display font-bold text-xl sm:text-2xl text-white">
                    100%
                  </p>
                  <p className="text-[11px] text-[#B7E4C7]">Same-day fresh</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 h-72 lg:h-full min-h-[300px] relative">
              <img
                src="/images/rescue-harvest.jpg"
                alt="Smart Food Rescue wooden crate filled with fresh imperfect vegetables and fruits"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#1B4332]/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm text-[#143627] rounded-2xl p-3.5 shadow-lg flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-[#EDF5F0] text-[#1B4332] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#143627]">
                      Today&rsquo;s Rescue Drop Is Live
                    </p>
                    <p className="text-[11px] text-[#526B5D]">
                      Limited crate quantities • Dispatched tonight
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Rescue Deals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {rescueProducts.map((item) => {
            const qty = cartMap[item.id] || 0;
            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#C7DFD0] hover:border-[#1B4332] hover:shadow-lg transition-all overflow-hidden flex flex-col"
              >
                <div className="relative h-48 overflow-hidden bg-[#F6FAF7]">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    onClick={() => onQuickView(item)}
                    className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1B4332] text-white text-xs font-bold shadow">
                    Save {item.rescueDiscountPct}%
                  </span>
                  {item.rescueExpiresHours && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#143627] text-[11px] font-bold shadow">
                      <Clock className="w-3 h-3 text-[#2D6A4F]" />
                      {item.rescueExpiresHours}h left
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                      <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#2D6A4F]">
                        {item.rescueReason || 'Farm Surplus Rescue'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#EDF5F0] text-[#1B4332] text-[10px] font-semibold">
                        Safety Checked
                      </span>
                    </div>
                    <h3
                      onClick={() => onQuickView(item)}
                      className="font-display font-bold text-base text-[#143627] leading-snug cursor-pointer hover:text-[#1B4332]"
                    >
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#526B5D] mt-1">
                      From {item.farmerName} • {item.unit}
                    </p>
                    <p className="text-[11px] text-[#4B6356] mt-1">
                      Harvested:{' '}
                      <strong>
                        {item.harvestDate ? new Date(item.harvestDate).toLocaleDateString() : 'Fresh Drop'}
                      </strong>{' '}
                      • Closes:{' '}
                      <strong>
                        {item.rescueExpiresAt
                          ? new Date(item.rescueExpiresAt).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : `${item.rescueExpiresHours || 14}h window`}
                      </strong>
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#EFF5F1]">
                    <div className="flex items-baseline justify-between mb-3">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-display font-extrabold text-xl text-[#1B4332] tabular-nums">
                            ${item.price.toFixed(2)}
                          </span>
                          <span className="text-xs text-[#7D9186] line-through tabular-nums">
                            ${item.marketPrice.toFixed(2)}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-[#8A5A00]">
                          Save ${Math.max(0, item.marketPrice - item.price).toFixed(2)} ({item.rescueDiscountPct}% off)
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-[#1B4332] bg-[#EDF5F0] px-2 py-0.5 rounded-md">
                        {item.stock} left
                      </span>
                    </div>

                    {qty > 0 ? (
                      <div className="flex items-center justify-between bg-[#EDF5F0] border border-[#B7E4C7] rounded-xl p-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, qty - 1)}
                          className="w-8 h-8 rounded-lg bg-white text-[#1B4332] hover:bg-[#1B4332] hover:text-white flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold text-[#143627]">
                          {qty} rescued
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, qty + 1)}
                          disabled={qty >= item.stock}
                          className="w-8 h-8 rounded-lg bg-white text-[#1B4332] hover:bg-[#1B4332] hover:text-white disabled:opacity-40 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={item.stock <= 0}
                        onClick={() => onAddToCart(item)}
                        className="w-full py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ShoppingBasket className="w-4 h-4" />
                        <span>Rescue This Harvest</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
