import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Users, Clock, ArrowRight, Bell, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import CategorySection from '../components/CategorySection';
import FeaturedProducts from '../components/FeaturedProducts';
import HowItWorksSection from '../components/HowItWorksSection';
import FairPriceSection from '../components/FairPriceSection';
import FeaturedFarmersSection from '../components/FeaturedFarmersSection';
import FoodRescueSection from '../components/FoodRescueSection';
import TestimonialsSection from '../components/TestimonialsSection';
import FarmerCtaSection from '../components/FarmerCtaSection';
import FooterSection from '../components/FooterSection';
import ProductModal from '../components/ProductModal';
import CartDrawer from '../components/CartDrawer';

export default function HomePage() {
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
    isWishlisted,
    toggleWishlist,
    toast,
    showToast,
  } = useShop();

  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [rescueProducts, setRescueProducts] = useState([]);
  const [groupBuys, setGroupBuys] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [alertEmail, setAlertEmail] = useState('');
  const [alertStatus, setAlertStatus] = useState({ type: '', text: '' });
  const [alertBusy, setAlertBusy] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFarmerId, setSelectedFarmerId] = useState(null);
  const [sortBy, setSortBy] = useState('featured');

  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [activeSection, setActiveSection] = useState('home');

  const loadInitialData = useCallback(async () => {
    try {
      const [statsRes, catRes, farmerRes, rescueRes, gbRes] = await Promise.all([
        api.getStats(),
        api.getCategories(),
        api.getFarmers(),
        api.getProducts({ rescue: 'true' }),
        api.getGroupBuys().catch(() => ({ groupBuys: [] })),
      ]);
      setStats(statsRes);
      setCategories(catRes.categories);
      setFarmers(farmerRes.farmers);
      setRescueProducts(rescueRes.products);
      setGroupBuys(gbRes.groupBuys || []);
    } catch (err) {
      console.error('Failed to load marketplace data:', err);
    }
  }, []);

  const handleHarvestAlertSubmit = async (e) => {
    e.preventDefault();
    setAlertBusy(true);
    setAlertStatus({ type: '', text: '' });
    try {
      const res = await api.subscribeNewsletter(alertEmail);
      setAlertStatus({ type: 'ok', text: res.message || 'Subscribed to Harvest & Rescue alerts.' });
      setAlertEmail('');
    } catch (err) {
      setAlertStatus({ type: 'err', text: err.message });
    } finally {
      setAlertBusy(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const res = await api.getProducts({
        q: searchQuery || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        farmerId: selectedFarmerId || undefined,
        rescue: searchQuery || selectedFarmerId ? undefined : 'false',
        sort: sortBy,
      });
      setProducts(res.products);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoadingProducts(false);
    }
  }, [searchQuery, selectedCategory, selectedFarmerId, sortBy]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    const sectionIds = ['home', 'products', 'about-us', 'farmers', 'contact'];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const selectedFarmer = useMemo(
    () => farmers.find((f) => f.id === selectedFarmerId) || null,
    [farmers, selectedFarmerId]
  );

  const handleSearchSubmit = (query, category) => {
    setSearchQuery(query);
    if (category) setSelectedCategory(category);
    setSelectedFarmerId(null);
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectFarmer = (farmerId) => {
    setSelectedFarmerId(farmerId);
    setSelectedCategory('all');
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSelectedFarmerId(null);
    setSortBy('featured');
  };

  const handleLogout = async () => {
    await logout();
    showToast('Signed out');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        user={user}
        onLogout={handleLogout}
        activeSection={activeSection}
      />

      <main className="flex-1">
        <HeroSection
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          onSearchSubmit={handleSearchSubmit}
          onSelectCategory={setSelectedCategory}
          onQuickViewProduct={setQuickViewProduct}
          stats={stats}
        />

        <CategorySection
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={(slug) => {
            setSelectedCategory(slug);
            setSelectedFarmerId(null);
          }}
        />

        <FeaturedProducts
          products={products}
          loading={loadingProducts}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          selectedFarmer={selectedFarmer}
          sortBy={sortBy}
          onSelectCategory={setSelectedCategory}
          onClearSearch={() => setSearchQuery('')}
          onClearFarmer={() => setSelectedFarmerId(null)}
          onSortChange={setSortBy}
          onResetAll={handleResetFilters}
          cartMap={cartMap}
          isWishlisted={isWishlisted}
          onToggleWishlist={toggleWishlist}
          onAddToCart={(p) => addToCart(p, 1)}
          onUpdateQty={updateCartQty}
          onQuickView={setQuickViewProduct}
          onSelectFarmer={handleSelectFarmer}
        />

        <HowItWorksSection />

        <FairPriceSection verifiedLedger={stats?.verifiedLedger} />

        <FeaturedFarmersSection
          farmers={farmers}
          onFilterByFarmer={handleSelectFarmer}
        />

        <FoodRescueSection
          rescueProducts={rescueProducts}
          cartMap={cartMap}
          onAddToCart={(p) => addToCart(p, 1)}
          onUpdateQty={updateCartQty}
          onQuickView={setQuickViewProduct}
        />

        {/* Group Buying Harvest Pool Preview */}
        {groupBuys.length > 0 && (
          <section id="harvest-pools" className="py-16 bg-white border-b border-[#E5EFE8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#B6862C] mb-1.5">
                    <Users className="w-4 h-4" />
                    <span>Community Group Buying</span>
                  </span>
                  <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#143627] tracking-tight">
                    Group Buying Harvest Pools
                  </h2>
                  <p className="text-sm text-[#4B6356] mt-1">
                    Join neighbors to hit minimum harvest quantities and unlock wholesale farm-gate discounts with zero upfront charge until the pool target succeeds.
                  </p>
                </div>
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs font-semibold transition-colors"
                >
                  <span>Join Harvest Pools</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {groupBuys.slice(0, 3).map((gb) => {
                  const pct = Math.min(
                    100,
                    Math.round((gb.reservedQuantity / Math.max(1, gb.targetQuantity)) * 100)
                  );
                  return (
                    <div
                      key={gb.id}
                      className="p-5 rounded-xl bg-[#F7FAF8] border border-[#D9E5DD] flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="px-2.5 py-0.5 rounded-md bg-[#FBF7EC] border border-[#E9D9B3] text-[#8A5A00] font-bold">
                            {gb.groupDiscountPct}% Group Discount
                          </span>
                          <span className="uppercase text-[11px] font-bold text-[#1B4332]">
                            {gb.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          {gb.product?.imageUrl && (
                            <img
                              src={gb.product.imageUrl}
                              alt={gb.product.name}
                              className="w-14 h-14 rounded-lg object-cover border border-[#D9E5DD]"
                            />
                          )}
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-sm text-[#143627] truncate">
                              {gb.title}
                            </h3>
                            <p className="text-xs text-[#526B5D]">
                              {gb.farmer?.farmName} •{' '}
                              <strong className="text-[#1B4332] tabular-nums">
                                ${Number(gb.groupPrice).toFixed(2)}
                              </strong>{' '}
                              <span className="line-through text-[11px] tabular-nums">
                                ${Number(gb.regularPrice).toFixed(2)}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-semibold text-[#2D4237] mb-1">
                            <span>
                              {gb.reservedQuantity} / {gb.targetQuantity} {gb.product?.unit || 'units'}
                            </span>
                            <span>{pct}% target</span>
                          </div>
                          <div className="h-2 rounded-full bg-white border border-[#D9E5DD] overflow-hidden">
                            <div className="h-full bg-[#1B4332]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E6EFE9]">
                        <span className="inline-flex items-center gap-1 text-[#526B5D]">
                          <Clock className="w-3.5 h-3.5 text-[#1B4332]" />
                          Ends {new Date(gb.joiningDeadline).toLocaleDateString()}
                        </span>
                        <Link
                          to="/marketplace"
                          className="font-bold text-[#1B4332] hover:underline"
                        >
                          Reserve &rarr;
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Prominent Harvest Alerts Subscription */}
        <section className="py-12 bg-[#FAF8F2] border-b border-[#E6DFCE]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B6862C]">
                  <Bell className="w-4 h-4" />
                  <span>Weekly Harvest &amp; Rescue Alerts</span>
                </div>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#143627]">
                  Get Morning Harvest Drops &amp; Surplus Rescue Alerts
                </h2>
                <p className="text-xs sm:text-sm text-[#526B5D]">
                  Subscribe to receive seasonal harvest schedules, Harvest Pool openings, and expiring Smart Food Rescue alerts directly.
                </p>
              </div>

              <div className="w-full lg:w-auto lg:min-w-[360px]">
                <form onSubmit={handleHarvestAlertSubmit} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    placeholder="Enter your email address"
                    aria-label="Email address for harvest alerts"
                    className="flex-1 px-4 py-2.5 rounded-xl border border-[#D9E5DD] text-sm text-[#14241B] focus:outline-none focus:border-[#1B4332]"
                  />
                  <button
                    type="submit"
                    disabled={alertBusy}
                    className="px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {alertBusy ? 'Subscribing...' : 'Subscribe'}
                  </button>
                </form>
                {alertStatus.text && (
                  <p
                    className={`mt-2 text-xs font-semibold flex items-center gap-1.5 ${
                      alertStatus.type === 'ok' ? 'text-[#1B4332]' : 'text-red-700'
                    }`}
                  >
                    {alertStatus.type === 'ok' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>{alertStatus.text}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        <TestimonialsSection />

        <FarmerCtaSection />
      </main>

      <FooterSection onSelectCategory={setSelectedCategory} />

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
        onOrderSuccess={() => {
          fetchProducts();
          loadInitialData();
        }}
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
