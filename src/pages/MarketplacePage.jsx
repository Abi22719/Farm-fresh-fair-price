import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  Heart,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Sprout,
  CalendarClock,
  Sparkles,
  Users,
  Clock,
  ShoppingCart,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import Navbar from '../components/Navbar';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import CartDrawer from '../components/CartDrawer';
import FooterSection from '../components/FooterSection';
import VoiceSearchButton from '../components/VoiceSearchButton';
import BackButton from '../components/BackButton';

const CATEGORIES = [
  { slug: 'all', label: 'All Categories' },
  { slug: 'vegetables', label: 'Vegetables' },
  { slug: 'fruits', label: 'Fruits' },
  { slug: 'grains', label: 'Grains' },
  { slug: 'pulses', label: 'Pulses' },
  { slug: 'dairy', label: 'Dairy' },
  { slug: 'rescue', label: 'Rescue Fresh Food' },
];

const PAGE_LIMIT = 8;

export default function MarketplacePage() {
  const { user, logout } = useAuth();
  const {
    cart,
    cartMap,
    cartCount,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    wishlistIds,
    isWishlisted,
    toggleWishlist,
    toast,
    showToast,
  } = useShop();

  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [locationFilter, setLocationFilter] = useState(searchParams.get('location') || 'all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [upcomingHarvests, setUpcomingHarvests] = useState([]);
  const [prebookBusyId, setPrebookBusyId] = useState(null);
  const [rescueDeals, setRescueDeals] = useState([]);
  const [groupBuys, setGroupBuys] = useState([]);
  const [groupQtyMap, setGroupQtyMap] = useState({});
  const [groupEmail, setGroupEmail] = useState(user?.email || '');
  const [groupMobile, setGroupMobile] = useState(user?.mobileNumber || '');
  const [groupBusyId, setGroupBusyId] = useState(null);
  const [voiceBanner, setVoiceBanner] = useState('');

  const fetchMarketplace = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getProducts({
        q: query || undefined,
        category: category !== 'all' ? category : undefined,
        location: locationFilter !== 'all' ? locationFilter : undefined,
        minPrice: minPrice !== '' ? minPrice : undefined,
        maxPrice: maxPrice !== '' ? maxPrice : undefined,
        sort: sortBy,
        page: wishlistOnly ? 1 : page,
        limit: wishlistOnly ? 48 : PAGE_LIMIT,
      });
      const list = wishlistOnly
        ? res.products.filter((p) => wishlistIds.includes(p.id))
        : res.products;

      setProducts(list);
      setLocations(res.locations || []);
      setTotal(wishlistOnly ? list.length : res.total);
      setTotalPages(wishlistOnly ? 1 : res.totalPages || 1);
    } catch (err) {
      console.error('Marketplace fetch failed:', err);
    } finally {
      setLoading(false);
    }
  }, [query, category, locationFilter, minPrice, maxPrice, sortBy, page, wishlistOnly, wishlistIds]);

  useEffect(() => {
    fetchMarketplace();
  }, [fetchMarketplace]);

  const loadUpcomingHarvests = useCallback(() => {
    api
      .getUpcomingHarvests()
      .then((res) => setUpcomingHarvests(res.harvests || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadUpcomingHarvests();
    api
      .getProducts({ category: 'rescue', limit: 6 })
      .then((res) => setRescueDeals(res.products || []))
      .catch(() => {});
  }, [loadUpcomingHarvests]);

  const loadGroupBuys = useCallback(() => {
    api
      .getGroupBuys()
      .then((res) => setGroupBuys(res.groupBuys || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadGroupBuys();
  }, [loadGroupBuys]);

  useEffect(() => {
    if (user?.email) setGroupEmail(user.email);
    if (user?.mobileNumber) setGroupMobile(user.mobileNumber);
  }, [user]);

  const handleVoiceResult = ({ transcript, searchQuery, category: parsedCat, location: parsedLoc }) => {
    if (searchQuery) {
      setSearchInput(searchQuery);
      setQuery(searchQuery);
    } else {
      setSearchInput('');
      setQuery('');
    }
    if (parsedCat) setCategory(parsedCat);
    if (parsedLoc) {
      const matchedLoc = locations.find((l) => l.toLowerCase().includes(parsedLoc.toLowerCase()));
      if (matchedLoc) setLocationFilter(matchedLoc);
    }
    setPage(1);
    setVoiceBanner(
      `Voice search (${transcript}): ${
        [
          searchQuery ? `keyword "${searchQuery}"` : null,
          parsedCat ? `category "${parsedCat}"` : null,
          parsedLoc ? `near "${parsedLoc}"` : null,
        ]
          .filter(Boolean)
          .join(', ') || 'applied'
      }`
    );
  };

  const handleJoinGroupBuy = async (gb) => {
    const email = (user?.email || groupEmail).trim();
    const mobile = (user?.mobileNumber || groupMobile).trim();
    if (!email || !mobile) {
      showToast('Please enter your email and mobile number (or sign in) to reserve a Group Buy slot.');
      return;
    }
    const qty = Number(groupQtyMap[gb.id] || gb.minOrderQuantity || 1);
    setGroupBusyId(gb.id);
    try {
      const res = await api.joinGroupBuy(gb.id, {
        customerName: user?.name || email.split('@')[0],
        customerEmail: email,
        customerMobile: mobile,
        deliveryAddress: user?.address || 'Local Farm Hub Pickup',
        quantity: qty,
      });
      showToast(res.message || 'Joined group purchase!');
      loadGroupBuys();
      fetchMarketplace();
    } catch (err) {
      showToast(err.message);
    } finally {
      setGroupBusyId(null);
    }
  };

  const handleLeaveGroupBuy = async (gb) => {
    const email = (user?.email || groupEmail).trim();
    if (!email) {
      showToast('Enter your booking email to cancel your reservation.');
      return;
    }
    setGroupBusyId(gb.id);
    try {
      const res = await api.leaveGroupBuy(gb.id, { customerEmail: email });
      showToast(res.message || 'Group reservation cancelled.');
      loadGroupBuys();
      fetchMarketplace();
    } catch (err) {
      showToast(err.message);
    } finally {
      setGroupBusyId(null);
    }
  };

  const handlePrebook = async (harvest) => {
    setPrebookBusyId(harvest.id);
    try {
      const res = await api.prebookHarvest(harvest.id, {
        quantityKg: 2,
        customerName: user?.name || 'Marketplace Shopper',
      });
      showToast(res.message);
      loadUpcomingHarvests();
    } catch (err) {
      showToast(err.message);
    } finally {
      setPrebookBusyId(null);
    }
  };

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleResetFilters = () => {
    setSearchInput('');
    setQuery('');
    setCategory('all');
    setLocationFilter('all');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('featured');
    setWishlistOnly(false);
    setPage(1);
    setSearchParams({});
  };

  const startItem = total === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endItem = Math.min(total, page * PAGE_LIMIT);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAF7]">
      <Navbar
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        user={user}
        onLogout={logout}
        activeSection="products"
      />

      {/* Marketplace Hero Banner */}
      <section className="bg-[#143627] text-white py-10 sm:py-14 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#95D5B2] mb-2">
                <Sprout className="w-4 h-4" />
                <span>Direct Farm Marketplace</span>
              </div>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight">
                Shop Fresh Harvests Directly From Farms
              </h1>
              <p className="text-sm sm:text-base text-[#D8F3DC] mt-2 max-w-2xl">
                Filter by category, price range, and farmer location. Every product is loaded live from MongoDB with itemized direct farmer payout transparency.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setWishlistOnly((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold transition-colors cursor-pointer self-start lg:self-auto ${
                wishlistOnly
                  ? 'bg-white text-[#143627] border-white'
                  : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlistOnly ? 'fill-[#1B4332] text-[#1B4332]' : ''}`} />
              <span>Saved Wishlist ({wishlistIds.length})</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex items-center justify-start">
          <BackButton fallbackPath="/" />
        </div>
        {/* Search + Filter Controls Bar */}
        <div className="bg-white rounded-2xl border border-[#D9E5DD] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3.5 items-center">
            {/* Search by product name + Voice Search */}
            <div className="lg:col-span-4 flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]">
              <Search className="w-4 h-4 text-[#2D6A4F] shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by product name or farm..."
                aria-label="Search marketplace products"
                className="w-full text-sm text-[#14241B] bg-transparent focus:outline-none"
              />
              <VoiceSearchButton onVoiceResult={handleVoiceResult} />
            </div>

            {/* Filter by Farmer Location */}
            <div className="lg:col-span-3 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]">
              <MapPin className="w-4 h-4 text-[#2D6A4F] shrink-0" />
              <select
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by farmer location"
                className="w-full text-sm font-medium text-[#143627] bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="all">All Farm Locations</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter by Price Range */}
            <div className="lg:col-span-3 flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="0.5"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Min $"
                aria-label="Minimum price"
                className="w-1/2 px-3 py-2.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
              />
              <span className="text-[#6B8074] text-xs">–</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Max $"
                aria-label="Maximum price"
                className="w-1/2 px-3 py-2.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            {/* Sort Selector */}
            <div className="lg:col-span-2 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]">
              <SlidersHorizontal className="w-4 h-4 text-[#2D6A4F] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort products"
                className="w-full text-xs sm:text-sm font-semibold text-[#143627] bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest Products</option>
                <option value="price-asc">Lowest Price</option>
                <option value="price-desc">Highest Price</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>

          {/* Category Filter Chips + Result Count */}
          {voiceBanner && (
            <div className="px-3.5 py-2 rounded-xl bg-[#EDF5F0] border border-[#C7DFD0] text-xs text-[#1B4332] flex items-center justify-between gap-2">
              <span>{voiceBanner}</span>
              <button
                type="button"
                onClick={() => setVoiceBanner('')}
                className="font-bold hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E8F0EB]">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setCategory(cat.slug);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    category === cat.slug
                      ? 'bg-[#1B4332] text-white shadow-xs'
                      : 'bg-[#F6FAF7] text-[#2D4237] border border-[#DCE8E0] hover:bg-[#EDF5F0]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-[#526B5D]">
              <span>
                {loading
                  ? 'Loading harvests...'
                  : total > 0
                    ? `Showing ${startItem}–${endItem} of ${total} products`
                    : '0 products found'}
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 font-bold text-[#1B4332] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Product Grid or Empty State */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#E5EFE8] bg-white overflow-hidden"
              >
                <div className="h-56 bg-[#EDF5F0]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-20 bg-[#E5EFE8] rounded" />
                  <div className="h-5 w-3/4 bg-[#DCE8E0] rounded" />
                  <div className="h-12 bg-[#F2F7F4] rounded-xl" />
                  <div className="h-9 bg-[#DCE8E0] rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D9E5DD] py-14 px-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EDF5F0] text-[#1B4332] flex items-center justify-center mx-auto">
              <Search className="w-7 h-7" />
            </div>
            <h2 className="font-display font-bold text-2xl text-[#143627]">
              No Matching Agricultural Products Found
            </h2>
            <p className="text-sm text-[#526B5D] max-w-md mx-auto">
              {wishlistOnly
                ? 'Your wishlist is currently empty or none of your saved items match these filters.'
                : 'No products matched your current search term, category, price range, or farm location.'}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Show All Available Products
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartQuantity={cartMap[product.id] || 0}
                  wishlisted={isWishlisted(product.id)}
                  onToggleWishlist={toggleWishlist}
                  onAddToCart={(p) => addToCart(p, 1)}
                  onUpdateQty={updateCartQty}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                aria-label="Marketplace pagination"
                className="flex items-center justify-center gap-2 pt-4"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-[#DCE8E0] text-xs sm:text-sm font-semibold text-[#143627] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>

                {Array.from({ length: totalPages }).map((_, i) => {
                  const pNum = i + 1;
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => {
                        setPage(pNum);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-9 h-9 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                        page === pNum
                          ? 'bg-[#1B4332] text-white'
                          : 'bg-white border border-[#DCE8E0] text-[#143627] hover:bg-[#EDF5F0]'
                      }`}
                    >
                      {pNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-[#DCE8E0] text-xs sm:text-sm font-semibold text-[#143627] disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </nav>
            )}
          </>
        )}

        {/* Smart Food Rescue Discounts Section */}
        {rescueDeals.length > 0 && (
          <section className="pt-6">
            <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1B4332]">
                    <Sparkles className="w-4 h-4" />
                    <span>Rescue Fresh Food</span>
                  </div>
                  <h2 className="font-display font-bold text-2xl text-[#143627] mt-0.5">
                    Smart Food Rescue Discounts
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('rescue');
                    setPage(1);
                    window.scrollTo({ top: 180, behavior: 'smooth' });
                  }}
                  className="px-4 py-2 rounded-xl bg-[#EDF5F0] hover:bg-[#1B4332] hover:text-white text-[#1B4332] text-xs font-bold border border-[#C7DFD0] cursor-pointer transition-colors"
                >
                  Filter Only Rescue Deals
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {rescueDeals.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] flex flex-col justify-between gap-3"
                  >
                    <div className="flex gap-3">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-20 h-20 rounded-xl object-cover shrink-0 border border-[#DCE8E0]"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                          {item.rescueDiscountPct || 35}% OFF • {item.rescueReason || 'Rescue Deal'}
                        </span>
                        <h3 className="font-display font-bold text-sm text-[#143627] mt-1 truncate">
                          {item.name}
                        </h3>
                        <div className="flex items-baseline gap-2 mt-1">
                          <span className="text-base font-extrabold text-[#1B4332]">
                            ${Number(item.price).toFixed(2)}
                          </span>
                          <span className="text-xs line-through text-[#6B8074]">
                            ${Number(item.marketPrice || item.price * 1.4).toFixed(2)}
                          </span>
                          <span className="text-[11px] text-[#526B5D]">/ {item.unit}</span>
                        </div>
                        <p className="text-[11px] text-[#526B5D] mt-0.5">
                          {item.stock} left • Expires{' '}
                          {item.rescueExpiresAt
                            ? new Date(item.rescueExpiresAt).toLocaleDateString()
                            : 'Soon'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={item.stock < 1}
                      onClick={() => addToCart(item, 1)}
                      className="w-full py-2 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>{item.stock > 0 ? 'Add Rescue Deal to Cart' : 'Sold Out'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Group Buying Section */}
        {groupBuys.length > 0 && (
          <section className="pt-6">
            <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                    <Users className="w-4 h-4" />
                    <span>Community Bulk Savings</span>
                  </div>
                  <h2 className="font-display font-bold text-2xl text-[#143627] mt-0.5">
                    Group Buying Harvest Pools
                  </h2>
                  <p className="text-xs text-[#526B5D] mt-1 max-w-2xl">
                    Cancellation &amp; Refund Policy: Reservations incur zero upfront charge until the pool target succeeds. If you leave early or a pool expires/cancels before target, reserved farm stock releases automatically with no charge.
                  </p>
                </div>
                {!user && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="email"
                      value={groupEmail}
                      onChange={(e) => setGroupEmail(e.target.value)}
                      placeholder="Email to reserve/leave..."
                      className="px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs bg-[#F6FAF7] w-48"
                    />
                    <input
                      type="tel"
                      value={groupMobile}
                      onChange={(e) => setGroupMobile(e.target.value)}
                      placeholder="Mobile number..."
                      className="px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs bg-[#F6FAF7] w-40"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {groupBuys.map((gb) => {
                  const pct = Math.min(
                    100,
                    Math.round((gb.reservedQuantity / Math.max(1, gb.targetQuantity)) * 100)
                  );
                  const currentEmail = (user?.email || groupEmail).trim().toLowerCase();
                  const alreadyJoined =
                    Boolean(currentEmail) &&
                    (gb.participants || []).some((p) => p.customerEmail === currentEmail);
                  return (
                    <div
                      key={gb.id}
                      className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#1B4332] text-white text-[10px] font-bold">
                            {gb.groupDiscountPct}% GROUP DISCOUNT
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-[#DCE8E0] text-[10px] font-bold uppercase text-[#143627]">
                            {gb.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          {gb.product?.imageUrl && (
                            <img
                              src={gb.product.imageUrl}
                              alt={gb.product?.name}
                              className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#DCE8E0]"
                            />
                          )}
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-sm text-[#143627] truncate">
                              {gb.title}
                            </h3>
                            <p className="text-xs text-[#526B5D] truncate">
                              {gb.farmer?.farmName || 'Partner Farm'} •{' '}
                              <strong className="text-[#1B4332]">${Number(gb.groupPrice).toFixed(2)}</strong>{' '}
                              <span className="line-through text-[11px]">
                                ${Number(gb.regularPrice).toFixed(2)}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-semibold text-[#2D4237] mb-1">
                            <span>
                              {gb.reservedQuantity} / {gb.targetQuantity} {gb.product?.unit || 'units'} reserved
                            </span>
                            <span>{gb.participantsCount} joined</span>
                          </div>
                          <div className="h-2 rounded-full bg-white border border-[#DCE8E0] overflow-hidden">
                            <div
                              className="h-full bg-[#1B4332] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#526B5D]">
                          <span>Min qty: {gb.minOrderQuantity}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#1B4332]" />
                            Deadline {new Date(gb.joiningDeadline).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      {gb.status === 'open' ? (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="number"
                            min={gb.minOrderQuantity}
                            max={gb.remainingToTarget}
                            value={groupQtyMap[gb.id] ?? gb.minOrderQuantity}
                            onChange={(e) =>
                              setGroupQtyMap((prev) => ({ ...prev, [gb.id]: e.target.value }))
                            }
                            aria-label={`Quantity for ${gb.title}`}
                            className="w-16 px-2.5 py-2 rounded-xl border border-[#DCE8E0] bg-white text-xs font-bold text-[#143627]"
                          />
                          <button
                            type="button"
                            disabled={groupBusyId === gb.id}
                            onClick={() => handleJoinGroupBuy(gb)}
                            className="flex-1 py-2 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {groupBusyId === gb.id ? 'Reserving...' : 'Join Group Buy'}
                          </button>
                          {alreadyJoined && (
                            <button
                              type="button"
                              disabled={groupBusyId === gb.id}
                              onClick={() => handleLeaveGroupBuy(gb)}
                              className="px-2.5 py-2 rounded-xl border border-red-200 bg-white text-red-700 text-[11px] font-bold hover:bg-red-50 cursor-pointer"
                            >
                              Leave
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs font-semibold text-[#1B4332] bg-[#EDF5F0] rounded-xl px-3 py-2 text-center">
                          {gb.status === 'achieved'
                            ? 'Target Achieved • Orders Created!'
                            : `Pool ${gb.status}`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Upcoming Harvest Products & Pre-Booking */}
        {upcomingHarvests.length > 0 && (
          <section className="pt-8">
            <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                    <CalendarClock className="w-4 h-4" />
                    <span>Upcoming Harvest Calendar</span>
                  </div>
                  <h2 className="font-display font-bold text-2xl text-[#143627] mt-0.5">
                    Reserve Upcoming Farm Harvests
                  </h2>
                </div>
                <p className="text-xs text-[#526B5D]">
                  Pre-book fresh crops straight from the harvest schedule before pick day.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {upcomingHarvests.map((h) => (
                  <div
                    key={h.id}
                    className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EDF5F0] text-[#1B4332] text-[11px] font-bold capitalize">
                          {h.status}
                        </span>
                        <span className="text-xs font-bold text-[#1B4332]">
                          ${Number(h.unitPrice || 3.5).toFixed(2)} / kg
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base text-[#143627]">
                        {h.cropName}
                      </h3>
                      <p className="text-xs text-[#526B5D] mt-0.5">
                        {h.farmer ? `${h.farmer.farmName} • ${h.farmer.location}` : h.plotName}
                      </p>
                      <p className="text-xs text-[#2D4237] mt-2">
                        Expected Harvest:{' '}
                        <strong>{new Date(h.harvestDate).toLocaleDateString()}</strong>
                      </p>
                      <p className="text-[11px] text-[#526B5D]">
                        {h.availablePreBookKg} kg available to pre-book
                      </p>
                    </div>

                    {h.preBookingEnabled && h.availablePreBookKg >= 2 ? (
                      <button
                        type="button"
                        disabled={prebookBusyId === h.id}
                        onClick={() => handlePrebook(h)}
                        className="w-full py-2 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs font-bold cursor-pointer"
                      >
                        {prebookBusyId === h.id ? 'Reserving...' : 'Pre-Book 2 kg'}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#6B8074]">
                        Pre-booking closed / full
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <FooterSection onSelectCategory={(slug) => setCategory(slug)} />

      <ProductModal
        product={quickViewProduct}
        cartQuantity={quickViewProduct ? cartMap[quickViewProduct.id] || 0 : 0}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(p) => addToCart(p, 1)}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cart}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeFromCart}
        onClearCart={clearCart}
        onOrderSuccess={fetchMarketplace}
        user={user}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-[#143627] text-white text-sm font-medium shadow-xl border border-white/15"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
