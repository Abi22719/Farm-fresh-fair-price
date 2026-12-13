import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Boxes,
  ShoppingBag,
  BarChart3,
  CalendarDays,
  Wallet,
  Star,
  Bell,
  UserCircle,
  LogOut,
  Sprout,
  Search,
  Plus,
  Menu,
  X,
  Store,
  Loader2,
  BadgeCheck,
  Users,
  Leaf,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BackButton from '../components/BackButton';
import FarmerOverviewTab from '../components/farmer/FarmerOverviewTab';
import AddProductForm from '../components/farmer/AddProductForm';
import {
  MyProductsView,
  InventoryView,
} from '../components/farmer/ProductsAndInventoryView';
import {
  OrdersView,
  EarningsView,
} from '../components/farmer/OrdersAndEarningsView';
import {
  FairPriceAnalyticsView,
  HarvestCalendarView,
} from '../components/farmer/AnalyticsAndCalendarView';
import {
  ReviewsView,
  NotificationsView,
  FarmerProfileView,
} from '../components/farmer/ReviewsNotificationsProfileView';
import {
  FarmerGroupBuysView,
  PlantDiseaseDetectionView,
} from '../components/farmer/GroupBuysAndPlantHealthView';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'my-products', label: 'My Products', icon: Package },
  { id: 'add-product', label: 'Add Product', icon: PlusCircle },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'group-buys', label: 'Group Buying', icon: Users },
  { id: 'fair-price-analytics', label: 'Fair Price Analytics', icon: BarChart3 },
  { id: 'harvest-calendar', label: 'Harvest Calendar', icon: CalendarDays },
  { id: 'plant-health', label: 'Plant Disease AI', icon: Leaf },
  { id: 'earnings', label: 'Earnings', icon: Wallet },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profile', icon: UserCircle },
];

export default function FarmerDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromUrl = searchParams.get('tab');
  const activeTab = SIDEBAR_ITEMS.some((t) => t.id === tabFromUrl) ? tabFromUrl : 'overview';
  const setActiveTab = useCallback(
    (nextTab) => {
      if (nextTab === 'overview') {
        setSearchParams({});
      } else {
        setSearchParams({ tab: nextTab });
      }
    },
    [setSearchParams]
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 3000);
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.getFarmerDashboard();
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogout = async () => {
    await logout();
    navigate('/login/farmer', { replace: true });
  };

  const handleQuickRestock = async (productId, nextStock) => {
    try {
      await api.updateFarmerProduct(productId, { stock: nextStock });
      notify(`Restocked product to ${nextStock} units.`);
      loadDashboard();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId, nextStatus, reason = '') => {
    try {
      await api.updateFarmerOrderStatus(orderId, nextStatus, reason);
      notify(`Order updated to "${nextStatus.replaceAll('_', ' ')}".`);
      loadDashboard();
    } catch (err) {
      notify(err.message);
    }
  };

  const activeItem = SIDEBAR_ITEMS.find((i) => i.id === activeTab) || SIDEBAR_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F6FAF7] text-[#14241B] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B2218]/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#143627] text-white flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Farmer dashboard sidebar"
      >
        {/* Brand Header */}
        <div className="h-16 px-5 border-b border-white/12 flex items-center justify-between shrink-0">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#2D6A4F] flex items-center justify-center">
              <Sprout className="w-5 h-5 text-[#95D5B2]" />
            </span>
            <div className="leading-tight">
              <span className="block font-display font-bold text-sm text-white">
                Farm Fresh
              </span>
              <span className="block text-[10px] uppercase tracking-[0.16em] text-[#95D5B2] font-semibold">
                Seller Studio
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const showUnread =
              item.id === 'notifications' && (data?.unreadNotificationsCount || 0) > 0;
            const showLowStock =
              item.id === 'inventory' && (data?.lowStockAlerts?.length || 0) > 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#143627] font-bold shadow-sm'
                    : 'text-[#D8F3DC] hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#1B4332]' : 'text-[#95D5B2]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                {showUnread && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-[#1B4332] text-white' : 'bg-[#74C69D] text-[#0B2218]'
                    }`}
                  >
                    {data.unreadNotificationsCount}
                  </span>
                )}
                {showLowStock && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#0B2218] text-[10px] font-bold">
                    {data.lowStockAlerts.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Logout Footer */}
        <div className="p-3 border-t border-white/12 shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#D8F3DC] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#95D5B2]" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area (offset for fixed sidebar on lg+) */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#DCE8E0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden p-2 rounded-xl border border-[#DCE8E0] text-[#143627]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-base sm:text-lg text-[#143627] truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Search Filter */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]">
              <Search className="w-4 h-4 text-[#5B7265]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products or orders..."
                className="w-44 text-xs text-[#143627] bg-transparent focus:outline-none"
              />
            </div>

            {/* Quick Add Product Button */}
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Quick Add Product</span>
            </button>

            {/* Notifications shortcut */}
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              aria-label="Open notifications"
              className="relative p-2 rounded-xl bg-[#F6FAF7] hover:bg-[#EDF5F0] border border-[#DCE8E0] text-[#1B4332] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {(data?.unreadNotificationsCount || 0) > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#1B4332] text-white text-[10px] font-bold flex items-center justify-center">
                  {data.unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* Marketplace link */}
            <Link
              to="/"
              title="View Public Marketplace"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs font-semibold text-[#1B4332] hover:bg-[#F6FAF7]"
            >
              <Store className="w-4 h-4" />
              <span>Storefront</span>
            </Link>

            {/* Farmer Badge */}
            {data?.farmer && (
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="hidden xl:flex items-center gap-2 pl-2 pr-3 py-1 rounded-full bg-[#EDF5F0] border border-[#C7DFD0] cursor-pointer"
              >
                <img
                  src={data.farmer.avatarUrl}
                  alt={data.farmer.name}
                  className="w-6 h-6 rounded-full object-cover"
                />
                <span className="text-xs font-bold text-[#143627] max-w-[120px] truncate">
                  {data.farmer.farmName}
                </span>
                {data.farmer.verified && (
                  <BadgeCheck className="w-3.5 h-3.5 text-[#1B4332]" />
                )}
              </button>
            )}
          </div>
        </header>

        {/* Dynamic Dashboard Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-5">
          <div className="flex items-center justify-start">
            <BackButton fallbackPath="/" />
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-24 text-[#1B4332] gap-2.5">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-sm font-medium">Loading MongoDB farm dashboard...</span>
            </div>
          ) : error ? (
            <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <FarmerOverviewTab
                  data={data}
                  onNavigateTab={setActiveTab}
                  onOpenQuickAdd={() => setQuickAddOpen(true)}
                  onQuickRestock={handleQuickRestock}
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                />
              )}

              {activeTab === 'my-products' && (
                <MyProductsView
                  products={data.products}
                  searchTerm={searchTerm}
                  onOpenQuickAdd={() => setQuickAddOpen(true)}
                  onEditProduct={(prod) => setEditingProduct(prod)}
                  onRefresh={loadDashboard}
                  onNotify={notify}
                />
              )}

              {activeTab === 'add-product' && (
                <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6 sm:p-8 max-w-4xl">
                  <h2 className="font-display font-bold text-xl text-[#143627] mb-1">
                    Add New Harvest Product
                  </h2>
                  <p className="text-xs text-[#526B5D] mb-6">
                    Published items save directly to MongoDB and appear on the public marketplace.
                  </p>
                  <AddProductForm
                    defaultFarmLocation={data.farmer.location}
                    fairSharePct={data.farmer.fairSharePct}
                    onSuccess={() => {
                      notify('Product published to MongoDB!');
                      loadDashboard();
                    }}
                  />
                </div>
              )}

              {activeTab === 'inventory' && (
                <InventoryView
                  products={data.products}
                  stockHistory={data.stockHistory || []}
                  onQuickRestock={handleQuickRestock}
                  onRefresh={loadDashboard}
                  onNotify={notify}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersView
                  orders={data.recentOrders}
                  searchTerm={searchTerm}
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                />
              )}

              {activeTab === 'group-buys' && (
                <FarmerGroupBuysView
                  products={data.products}
                  onRefresh={loadDashboard}
                  onNotify={notify}
                />
              )}

              {activeTab === 'fair-price-analytics' && (
                <FairPriceAnalyticsView analytics={data.fairPriceAnalytics} />
              )}

              {activeTab === 'harvest-calendar' && (
                <HarvestCalendarView
                  harvests={data.upcomingHarvests}
                  onRefresh={loadDashboard}
                  onNotify={notify}
                />
              )}

              {activeTab === 'plant-health' && <PlantDiseaseDetectionView />}

              {activeTab === 'earnings' && (
                <EarningsView
                  overview={data.overview}
                  orders={data.recentOrders}
                  fairSharePct={data.farmer.fairSharePct}
                />
              )}

              {activeTab === 'reviews' && (
                <ReviewsView
                  reviews={data.reviews}
                  reviewStats={data.reviewStats}
                  onRefresh={loadDashboard}
                  onNotify={notify}
                />
              )}

              {activeTab === 'notifications' && (
                <NotificationsView
                  notifications={data.notifications}
                  onRefresh={loadDashboard}
                />
              )}

              {activeTab === 'profile' && (
                <FarmerProfileView
                  profile={data.profile}
                  farmer={data.farmer}
                  onRefresh={loadDashboard}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Quick Add Product Modal */}
      {quickAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B2218]/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Add Product"
          onClick={() => setQuickAddOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-xl border border-[#D9E5DD] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E5EFE8]">
              <div>
                <h2 className="font-display font-bold text-xl text-[#143627]">
                  Quick Add Harvest Product
                </h2>
                <p className="text-xs text-[#526B5D]">
                  List fresh produce directly to customers with itemized net payout accounting.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickAddOpen(false)}
                className="p-2 rounded-xl hover:bg-[#F6FAF7] text-[#4B6356] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <AddProductForm
              defaultFarmLocation={data?.farmer?.location || ''}
              fairSharePct={data?.farmer?.fairSharePct}
              onCancel={() => setQuickAddOpen(false)}
              onSuccess={() => {
                notify('Harvest published!');
                loadDashboard();
                setQuickAddOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B2218]/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Product"
          onClick={() => setEditingProduct(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-xl border border-[#D9E5DD] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E5EFE8]">
              <div>
                <h2 className="font-display font-bold text-xl text-[#143627]">
                  Edit Product: {editingProduct.name}
                </h2>
                <p className="text-xs text-[#526B5D]">
                  Update pricing, stock, images, harvest date, freshness, or availability in MongoDB.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-2 rounded-xl hover:bg-[#F6FAF7] text-[#4B6356] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <AddProductForm
              product={editingProduct}
              defaultFarmLocation={data?.farmer?.location || ''}
              fairSharePct={data?.farmer?.fairSharePct}
              onCancel={() => setEditingProduct(null)}
              onSuccess={() => {
                notify('Product updated in MongoDB!');
                loadDashboard();
                setEditingProduct(null);
              }}
            />
          </div>
        </div>
      )}

      {/* Toast */}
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
