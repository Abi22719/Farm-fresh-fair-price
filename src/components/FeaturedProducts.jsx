import { Link } from 'react-router-dom';
import { SlidersHorizontal, X, Sparkles, RotateCcw, ArrowRight } from 'lucide-react';
import ProductCard from './ProductCard';

const FILTER_TABS = [
  { slug: 'all', label: 'All Produce' },
  { slug: 'vegetables', label: 'Vegetables' },
  { slug: 'fruits', label: 'Fruits' },
  { slug: 'grains', label: 'Grains' },
  { slug: 'pulses', label: 'Pulses' },
  { slug: 'dairy', label: 'Dairy' },
];

export default function FeaturedProducts({
  products,
  loading,
  selectedCategory,
  searchQuery,
  selectedFarmer,
  sortBy,
  onSelectCategory,
  onClearSearch,
  onClearFarmer,
  onSortChange,
  onResetAll,
  cartMap,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onUpdateQty,
  onQuickView,
  onSelectFarmer,
}) {
  const hasFilters =
    selectedCategory !== 'all' || Boolean(searchQuery) || Boolean(selectedFarmer);

  return (
    <section id="products" className="py-16 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading + Sort */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#2D6A4F] mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Fresh Today • Live Farm Inventory</span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#143627] tracking-tight">
              Featured Farm Harvests
            </h2>
            <p className="text-sm sm:text-base text-[#4B6356] mt-2 max-w-2xl">
              Every product shows its exact farm origin, morning harvest window,
              and how much of your payment goes directly to the grower.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EDF5F0] hover:bg-[#DCE8E0] text-xs sm:text-sm font-bold text-[#1B4332] transition-colors"
            >
              <span>Full Marketplace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]">
              <SlidersHorizontal className="w-4 h-4 text-[#2D6A4F]" />
              <label htmlFor="sort-products" className="text-xs font-semibold text-[#4B6356]">
                Sort:
              </label>
              <select
                id="sort-products"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                className="bg-transparent text-sm font-semibold text-[#143627] focus:outline-none cursor-pointer"
              >
                <option value="featured">Featured Harvests</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Filter Pills & Active Search/Farmer Chips */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#E8F0EB]">
          <div className="flex flex-wrap items-center gap-2">
            {FILTER_TABS.map((tab) => {
              const active = selectedCategory === tab.slug;
              return (
                <button
                  key={tab.slug}
                  type="button"
                  onClick={() => onSelectCategory(tab.slug)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1B4332] text-white shadow-sm'
                      : 'bg-[#F6FAF7] text-[#2D4237] hover:bg-[#E7F2EC] border border-[#DCE8E0]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {searchQuery && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EDF5F0] border border-[#B7E4C7] text-xs font-semibold text-[#1B4332]">
                Search: &ldquo;{searchQuery}&rdquo;
                <button
                  type="button"
                  onClick={onClearSearch}
                  aria-label="Clear search filter"
                  className="hover:text-[#0B2218] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {selectedFarmer && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EDF5F0] border border-[#B7E4C7] text-xs font-semibold text-[#1B4332]">
                Farm: {selectedFarmer.farmName}
                <button
                  type="button"
                  onClick={onClearFarmer}
                  aria-label="Clear farmer filter"
                  className="hover:text-[#0B2218] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {hasFilters && (
              <button
                type="button"
                onClick={onResetAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F] hover:text-[#143627] underline underline-offset-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset all
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-[#E5EFE8] bg-white overflow-hidden"
              >
                <div className="h-56 bg-[#EDF5F0]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-[#E5EFE8] rounded" />
                  <div className="h-5 w-3/4 bg-[#DCE8E0] rounded" />
                  <div className="h-10 bg-[#F2F7F4] rounded-xl" />
                  <div className="h-9 bg-[#DCE8E0] rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-14 px-6 rounded-2xl bg-[#F6FAF7] border border-[#D9E5DD]">
            <p className="font-display font-bold text-xl text-[#143627] mb-2">
              No matching farm harvests found
            </p>
            <p className="text-sm text-[#526B5D] max-w-md mx-auto mb-6">
              Try clearing your search filter or switching to another category to
              explore today&rsquo;s fresh arrivals.
            </p>
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#143627] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                cartQuantity={cartMap[product.id] || 0}
                wishlisted={isWishlisted ? isWishlisted(product.id) : false}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onUpdateQty={onUpdateQty}
                onQuickView={onQuickView}
                onSelectFarmer={onSelectFarmer}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
