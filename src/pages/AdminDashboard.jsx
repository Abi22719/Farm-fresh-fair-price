import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Package,
  ClipboardCheck,
  ShoppingBag,
  Wallet,
  TrendingUp,
  MessageSquareWarning,
  FileBarChart2,
  Bell,
  Settings,
  LogOut,
  Sprout,
  Menu,
  X,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
  Download,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BackButton from '../components/BackButton';

const ADMIN_NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'farmers', label: 'Farmers', icon: UserCheck },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'approvals', label: 'Product Approvals', icon: ClipboardCheck },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'payments', label: 'Payments', icon: Wallet },
  { id: 'rescue-pools', label: 'Rescue & Pools', icon: Sprout },
  { id: 'price-monitoring', label: 'Price Monitoring', icon: TrendingUp },
  { id: 'complaints', label: 'Complaints', icon: MessageSquareWarning },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromUrl = searchParams.get('tab');
  const activeTab = ADMIN_NAV.some((n) => n.id === tabFromUrl) ? tabFromUrl : 'overview';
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
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState('');

  // Reports state
  const [reportFilter, setReportFilter] = useState({ startDate: '', endDate: '', category: 'all' });
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Broadcast notification state
  const [broadcast, setBroadcast] = useState({
    title: '',
    message: '',
    targetRole: 'all',
    type: 'system',
  });

  // Complaint resolution notes
  const [resolutionNotes, setResolutionNotes] = useState({});

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 3200);
  }, []);

  const loadAdmin = useCallback(async () => {
    try {
      const res = await api.getAdminDashboard();
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const loadReports = useCallback(async () => {
    setReportLoading(true);
    try {
      const res = await api.getAdminSalesReport(reportFilter);
      setReportData(res);
    } catch (err) {
      showToast(err.message);
    } finally {
      setReportLoading(false);
    }
  }, [reportFilter, showToast]);

  useEffect(() => {
    if (activeTab === 'reports' && !reportData) {
      loadReports();
    }
  }, [activeTab, reportData, loadReports]);

  const handleToggleVerifyFarmer = async (profileId) => {
    setBusyId(profileId);
    try {
      const res = await api.toggleVerifyFarmer(profileId);
      showToast(`Farmer verification status updated to ${res.verificationStatus}.`);
      await loadAdmin();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleProductApproval = async (productId, approvalStatus) => {
    setBusyId(productId);
    try {
      await api.approveRejectProduct(
        productId,
        approvalStatus,
        approvalStatus === 'approved' ? 'Verified marketplace standard.' : 'Rejected during catalog review.'
      );
      showToast(`Product marked as ${approvalStatus}.`);
      await loadAdmin();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleCustomerStatus = async (customerId, nextStatus) => {
    setBusyId(customerId);
    try {
      await api.updateCustomerStatus(customerId, nextStatus);
      showToast(`Customer account marked ${nextStatus}.`);
      await loadAdmin();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleOrderDeliveryAdvance = async (orderCode, nextStatus) => {
    setBusyId(orderCode);
    try {
      await api.updateOrderDelivery(orderCode, {
        status: nextStatus,
        partnerName: nextStatus === 'out_for_delivery' ? 'GreenFleet Express Partner' : undefined,
        partnerPhone: nextStatus === 'out_for_delivery' ? '+91 98000 11223' : undefined,
      });
      showToast(`Order ${orderCode} moved to ${nextStatus.replaceAll('_', ' ')}.`);
      await loadAdmin();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveComplaint = async (complaintId, status) => {
    setBusyId(complaintId);
    try {
      await api.resolveAdminComplaint(
        complaintId,
        status,
        resolutionNotes[complaintId] || `Updated by Admin to ${status}.`
      );
      showToast(`Complaint updated to ${status}.`);
      await loadAdmin();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminCancelPool = async (gbId) => {
    setBusyId(gbId);
    try {
      const res = await api.cancelGroupBuy(gbId, 'Closed by platform administrator.');
      showToast(res.message || 'Harvest Pool cancelled and stock released.');
      await loadAdmin();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcast.title.trim() || !broadcast.message.trim()) {
      showToast('Enter both title and message.');
      return;
    }
    setBusyId('broadcast');
    try {
      const res = await api.broadcastAdminNotification(broadcast);
      showToast(res.message);
      setBroadcast({ title: '', message: '', targetRole: 'all', type: 'system' });
      await loadAdmin();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    if (!reportData?.rows?.length) return;
    const header = 'OrderCode,Date,Customer,Items,TotalAmount,FarmerPayout,PaymentStatus,OrderStatus';
    const lines = reportData.rows.map((r) =>
      [
        r.orderCode,
        new Date(r.date).toISOString().slice(0, 10),
        `"${String(r.customerName || '').replace(/"/g, '""')}"`,
        r.itemsCount,
        Number(r.totalAmount).toFixed(2),
        Number(r.farmerPayout).toFixed(2),
        r.paymentStatus,
        r.status,
      ].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `farm-fresh-sales-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const activeNav = ADMIN_NAV.find((n) => n.id === activeTab) || ADMIN_NAV[0];

  return (
    <div className="min-h-screen bg-[#F6FAF7] flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Left Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#143627] text-white flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#2D6A4F] text-[#D8F3DC] flex items-center justify-center">
              <Sprout className="w-5 h-5" />
            </span>
            <div className="leading-tight">
              <span className="block font-display font-bold text-sm">Farm Fresh</span>
              <span className="block text-[10px] uppercase tracking-[0.16em] text-[#95D5B2]">
                Admin Control
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#143627] font-bold shadow-xs'
                    : 'text-[#D8F3DC] hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'farmers' && (data?.counts?.pendingVerifications || 0) > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#143627] text-[10px] font-bold">
                    {data.counts.pendingVerifications}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-200 hover:bg-red-500/20 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#DCE8E0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="lg:hidden p-2 rounded-xl border border-[#DCE8E0] text-[#143627]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-lg text-[#143627]">{activeNav.label}</h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDF5F0] border border-[#C7DFD0] text-xs font-bold text-[#1B4332]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin: {user?.name}
            </span>
            <Link
              to="/"
              className="px-3 py-1.5 rounded-xl border border-[#DCE8E0] text-xs font-semibold text-[#1B4332] hover:bg-[#F6FAF7]"
            >
              Storefront
            </Link>
          </div>
        </header>

        {toast && (
          <div className="mx-4 sm:mx-8 mt-4 px-4 py-3 rounded-xl bg-[#143627] text-white text-xs font-semibold shadow">
            {toast}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          <div className="flex items-center justify-start">
            <BackButton fallbackPath="/" />
          </div>
          {loading ? (
            <div className="py-24 flex items-center justify-center gap-2 text-[#1B4332]">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-sm font-medium">Loading platform analytics from MongoDB...</span>
            </div>
          ) : error ? (
            <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* 6 Required Dashboard Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                    {[
                      { label: 'Total Farmers', value: data.counts.totalFarmers },
                      { label: 'Total Customers', value: data.counts.totalCustomers },
                      { label: 'Total Products', value: data.counts.totalProducts },
                      { label: 'Total Orders', value: data.counts.totalOrders },
                      { label: 'Total Revenue', value: `$${data.counts.totalRevenue.toFixed(2)}` },
                      { label: 'Pending Verifications', value: data.counts.pendingVerifications },
                    ].map((card) => (
                      <div key={card.label} className="bg-white rounded-xl border border-[#D9E5DD] p-4 shadow-xs">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#526B5D]">
                          {card.label}
                        </p>
                        <p className="font-display font-bold text-2xl text-[#143627] mt-1 tabular-nums">
                          {card.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Category Analytics */}
                  <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs">
                    <h2 className="font-display font-bold text-lg text-[#143627] mb-4">
                      Product Category Analytics
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {(data.categoryAnalytics || []).map((cat) => (
                        <div
                          key={cat.category}
                          className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] space-y-1"
                        >
                          <p className="font-bold text-sm text-[#143627]">{cat.category}</p>
                          <p className="text-xs text-[#526B5D]">{cat.products} listings</p>
                          <p className="text-xs text-[#526B5D]">{cat.unitsSold} units sold</p>
                          <p className="text-sm font-bold text-[#1B4332]">
                            ${Number(cat.estimatedRevenue).toFixed(2)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Unusual Price Watch + Open Complaints */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs">
                      <h3 className="font-display font-bold text-base text-[#143627] mb-3">
                        Price Monitoring Alerts ({data.unusualPrices?.length || 0})
                      </h3>
                      {(data.unusualPrices || []).length === 0 ? (
                        <p className="text-xs text-[#526B5D]">All listings sit within healthy market corridors.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {data.unusualPrices.slice(0, 5).map((p) => (
                            <div
                              key={p.id}
                              className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs"
                            >
                              <span>
                                <strong>{p.name}</strong> ({p.farmName}) — ${p.price.toFixed(2)} vs Ref ${p.referencePrice.toFixed(2)}
                              </span>
                              <span className="font-bold text-amber-900">
                                {p.deviationPct > 0 ? `+${p.deviationPct}%` : `${p.deviationPct}%`}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs">
                      <h3 className="font-display font-bold text-base text-[#143627] mb-3">
                        Recent Support Complaints ({data.complaints?.length || 0})
                      </h3>
                      {(data.complaints || []).length === 0 ? (
                        <p className="text-xs text-[#526B5D]">No customer or farmer complaints submitted.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {data.complaints.slice(0, 4).map((c) => (
                            <div
                              key={c.id}
                              className="p-3 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] flex items-center justify-between text-xs"
                            >
                              <span>
                                <strong>{c.referenceId}</strong> • {c.category} ({c.userName})
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white border border-[#DCE8E0] uppercase text-[10px] font-bold">
                                {c.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* FARMERS */}
              {activeTab === 'farmers' && (
                <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs overflow-x-auto">
                  <h2 className="font-display font-bold text-lg text-[#143627] mb-4">
                    Farmer Verification &amp; Accounts
                  </h2>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F8F5] border-y border-[#D9E5DD] text-[#4E6558] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold">Farm &amp; Grower</th>
                        <th className="py-3 px-4 font-semibold">Location</th>
                        <th className="py-3 px-4 font-semibold">Contact</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8F0EB]">
                      {data.farmerQueue.map((f) => (
                        <tr key={f.id} className="hover:bg-[#F7FAF8]">
                          <td className="py-3 px-4">
                            <p className="font-bold text-[#143627]">{f.farmName}</p>
                            <p className="text-[#526B5D]">{f.ownerName} • {f.farmingExperience} yrs</p>
                          </td>
                          <td className="py-3 px-4">{f.farmLocation}</td>
                          <td className="py-3 px-4">
                            <p>{f.email}</p>
                            <p className="text-[#526B5D]">{f.mobileNumber}</p>
                          </td>
                          <td className="py-3 px-4 capitalize font-bold">
                            {f.verificationStatus === 'verified' ? (
                              <span className="text-[#1B4332]">Verified</span>
                            ) : (
                              <span className="text-amber-700">Pending</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              disabled={busyId === f.id}
                              onClick={() => handleToggleVerifyFarmer(f.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#1B4332] hover:bg-[#143627] text-white font-semibold cursor-pointer"
                            >
                              {f.verificationStatus === 'verified' ? 'Revoke' : 'Verify Farm'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* CUSTOMERS */}
              {activeTab === 'customers' && (
                <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs overflow-x-auto">
                  <h2 className="font-display font-bold text-lg text-[#143627] mb-4">
                    Customer Accounts ({data.customers?.length || 0})
                  </h2>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F8F5] border-y border-[#D9E5DD] text-[#4E6558] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold">Customer</th>
                        <th className="py-3 px-4 font-semibold">Mobile / Address</th>
                        <th className="py-3 px-4 font-semibold text-right">Orders</th>
                        <th className="py-3 px-4 font-semibold">Account Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8F0EB]">
                      {(data.customers || []).map((c) => (
                        <tr key={c.id} className="hover:bg-[#F7FAF8]">
                          <td className="py-3 px-4">
                            <p className="font-bold text-[#143627]">{c.name}</p>
                            <p className="text-[#526B5D]">{c.email}</p>
                          </td>
                          <td className="py-3 px-4">
                            <p>{c.mobileNumber}</p>
                            <p className="text-[#526B5D] truncate max-w-xs">{c.address}</p>
                          </td>
                          <td className="py-3 px-4 font-bold text-right tabular-nums">{c.ordersCount}</td>
                          <td className="py-3 px-4 capitalize font-bold">
                            {c.status === 'suspended' ? (
                              <span className="text-red-700">Suspended</span>
                            ) : (
                              <span className="text-[#1B4332]">Active</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() =>
                                handleCustomerStatus(c.id, c.status === 'suspended' ? 'active' : 'suspended')
                              }
                              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                                c.status === 'suspended'
                                  ? 'bg-[#1B4332] text-white'
                                  : 'border border-red-200 text-red-700 hover:bg-red-50'
                              }`}
                            >
                              {c.status === 'suspended' ? 'Activate' : 'Suspend'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* PRODUCTS & PRODUCT APPROVALS */}
              {(activeTab === 'products' || activeTab === 'approvals') && (
                <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs overflow-x-auto">
                  <h2 className="font-display font-bold text-lg text-[#143627] mb-4">
                    {activeTab === 'approvals' ? 'Product Approval Queue' : 'All Marketplace Products'}
                  </h2>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F8F5] border-y border-[#D9E5DD] text-[#4E6558] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold">Product</th>
                        <th className="py-3 px-4 font-semibold">Farm</th>
                        <th className="py-3 px-4 font-semibold text-right">Price</th>
                        <th className="py-3 px-4 font-semibold text-right">Stock</th>
                        <th className="py-3 px-4 font-semibold">Approval Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8F0EB]">
                      {(data.products || []).map((p) => (
                        <tr key={p.id} className="hover:bg-[#F7FAF8]">
                          <td className="py-3 px-4 font-bold text-[#143627]">
                            {p.name}
                            <span className="block text-[11px] font-normal text-[#526B5D]">
                              {p.categoryName} {p.isRescue ? '• Food Rescue' : ''}
                            </span>
                          </td>
                          <td className="py-3 px-4">{p.farmName}</td>
                          <td className="py-3 px-4 text-right font-semibold tabular-nums">
                            ${p.price.toFixed(2)} <span className="text-[#526B5D] font-normal">/ {p.unit}</span>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">{p.stock}</td>
                          <td className="py-3 px-4 capitalize font-bold">
                            {p.approvalStatus.replaceAll('_', ' ')}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => handleProductApproval(p.id, 'approved')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1B4332] text-white font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => handleProductApproval(p.id, 'rejected')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-red-700 font-semibold hover:bg-red-50 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ORDERS */}
              {activeTab === 'orders' && (
                <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs overflow-x-auto">
                  <h2 className="font-display font-bold text-lg text-[#143627] mb-4">
                    Platform-Wide Order Monitoring &amp; Dispatch
                  </h2>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F8F5] border-y border-[#D9E5DD] text-[#4E6558] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold">Order ID</th>
                        <th className="py-3 px-4 font-semibold">Customer</th>
                        <th className="py-3 px-4 font-semibold text-right">Amount</th>
                        <th className="py-3 px-4 font-semibold">Stage</th>
                        <th className="py-3 px-4 font-semibold text-right">Delivery Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8F0EB]">
                      {(data.orders || []).map((o) => (
                        <tr key={o.id} className="hover:bg-[#F7FAF8]">
                          <td className="py-3 px-4 font-bold text-[#143627]">
                            <Link to={`/track-order/${o.orderCode}`} className="hover:underline">
                              {o.orderCode}
                            </Link>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold">{o.customerName}</p>
                            <p className="text-[#526B5D] truncate max-w-xs">{o.deliveryAddress}</p>
                          </td>
                          <td className="py-3 px-4 text-right font-bold tabular-nums">${Number(o.totalAmount).toFixed(2)}</td>
                          <td className="py-3 px-4 capitalize font-bold">
                            {o.status.replaceAll('_', ' ')}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex flex-wrap gap-1.5 justify-end">
                              {['accepted', 'preparing', 'ready_for_pickup'].includes(o.status) && (
                                <button
                                  type="button"
                                  disabled={busyId === o.orderCode}
                                  onClick={() => handleOrderDeliveryAdvance(o.orderCode, 'out_for_delivery')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1B4332] text-white font-semibold cursor-pointer"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                  Dispatch
                                </button>
                              )}
                              {o.status === 'out_for_delivery' && (
                                <button
                                  type="button"
                                  disabled={busyId === o.orderCode}
                                  onClick={() => handleOrderDeliveryAdvance(o.orderCode, 'completed')}
                                  className="px-2.5 py-1 rounded-lg bg-[#2D6A4F] text-white font-semibold cursor-pointer"
                                >
                                  Mark Delivered
                                </button>
                              )}
                              <Link
                                to={`/track-order/${o.orderCode}`}
                                className="px-2.5 py-1 rounded-lg border border-[#D9E5DD] font-semibold text-[#1B4332] hover:bg-[#EDF5F0]"
                              >
                                Map
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* PAYMENTS */}
              {activeTab === 'payments' && (
                <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs overflow-x-auto">
                  <h2 className="font-display font-bold text-lg text-[#143627] mb-4">
                    Platform Payment Transactions
                  </h2>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F8F5] border-y border-[#D9E5DD] text-[#4E6558] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold">Transaction / Intent</th>
                        <th className="py-3 px-4 font-semibold">Order</th>
                        <th className="py-3 px-4 font-semibold">Method &amp; Mode</th>
                        <th className="py-3 px-4 font-semibold text-right">Amount</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold">Refund</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8F0EB]">
                      {(data.payments || []).map((p) => (
                        <tr key={p.id} className="hover:bg-[#F7FAF8]">
                          <td className="py-3 px-4 font-mono font-semibold">
                            {p.transactionId || p.intentCode}
                          </td>
                          <td className="py-3 px-4">{p.orderCode || '—'}</td>
                          <td className="py-3 px-4 uppercase">
                            {p.paymentMethod} ({p.mode})
                          </td>
                          <td className="py-3 px-4 text-right font-bold tabular-nums">${Number(p.amount).toFixed(2)}</td>
                          <td className="py-3 px-4 capitalize font-bold">{p.status}</td>
                          <td className="py-3 px-4 capitalize">{p.refundStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* RESCUE & HARVEST POOLS MONITORING */}
              {activeTab === 'rescue-pools' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs overflow-x-auto">
                    <h2 className="font-display font-bold text-lg text-[#143627] mb-1">
                      Smart Food Rescue Monitoring ({data.rescueProducts?.length || 0})
                    </h2>
                    <p className="text-xs text-[#526B5D] mb-4">
                      Inspect rescue discount levels, safety verification, and approve or withdraw surplus listings.
                    </p>
                    {(data.rescueProducts || []).length === 0 ? (
                      <p className="text-xs text-[#526B5D]">No active Smart Food Rescue listings.</p>
                    ) : (
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#F4F8F5] border-y border-[#D9E5DD] text-[#4E6558] uppercase tracking-wider">
                            <th className="py-3 px-4 font-semibold">Produce</th>
                            <th className="py-3 px-4 font-semibold">Farm</th>
                            <th className="py-3 px-4 font-semibold text-right">Price</th>
                            <th className="py-3 px-4 font-semibold text-right">Stock</th>
                            <th className="py-3 px-4 font-semibold">Safety / Approval</th>
                            <th className="py-3 px-4 font-semibold text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8F0EB]">
                          {data.rescueProducts.map((p) => (
                            <tr key={p.id} className="hover:bg-[#F7FAF8]">
                              <td className="py-3 px-4 font-bold text-[#143627]">{p.name}</td>
                              <td className="py-3 px-4">{p.farmName}</td>
                              <td className="py-3 px-4 text-right tabular-nums">${p.price.toFixed(2)}</td>
                              <td className="py-3 px-4 text-right tabular-nums">{p.stock}</td>
                              <td className="py-3 px-4 capitalize">{p.approvalStatus.replaceAll('_', ' ')}</td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  disabled={busyId === p.id}
                                  onClick={() =>
                                    handleProductApproval(
                                      p.id,
                                      p.approvalStatus === 'approved' ? 'rejected' : 'approved'
                                    )
                                  }
                                  className="px-3 py-1.5 rounded-lg border border-[#D9E5DD] text-xs font-semibold text-[#143627] hover:bg-[#EDF5F0] cursor-pointer"
                                >
                                  {p.approvalStatus === 'approved' ? 'Withdraw' : 'Re-approve'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs overflow-x-auto">
                    <h2 className="font-display font-bold text-lg text-[#143627] mb-1">
                      Harvest Pool (Group Buying) Monitoring ({data.groupBuys?.length || 0})
                    </h2>
                    <p className="text-xs text-[#526B5D] mb-4">
                      Monitor open, achieved, expired, and cancelled community harvest pools across all farms.
                    </p>
                    {(data.groupBuys || []).length === 0 ? (
                      <p className="text-xs text-[#526B5D]">No Harvest Pools created yet.</p>
                    ) : (
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#F4F8F5] border-y border-[#D9E5DD] text-[#4E6558] uppercase tracking-wider">
                            <th className="py-3 px-4 font-semibold">Harvest Pool</th>
                            <th className="py-3 px-4 font-semibold text-right">Progress</th>
                            <th className="py-3 px-4 font-semibold text-right">Participants</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Control</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8F0EB]">
                          {data.groupBuys.map((gb) => (
                            <tr key={gb.id} className="hover:bg-[#F7FAF8]">
                              <td className="py-3 px-4 font-bold text-[#143627]">{gb.title}</td>
                              <td className="py-3 px-4 text-right tabular-nums">
                                {gb.reservedQuantity} / {gb.targetQuantity}
                              </td>
                              <td className="py-3 px-4 text-right tabular-nums">{gb.participantsCount}</td>
                              <td className="py-3 px-4 uppercase font-bold">{gb.status}</td>
                              <td className="py-3 px-4 text-right">
                                {gb.status === 'open' ? (
                                  <button
                                    type="button"
                                    disabled={busyId === gb.id}
                                    onClick={() => handleAdminCancelPool(gb.id)}
                                    className="px-3 py-1 rounded-lg border border-red-200 text-red-700 font-semibold hover:bg-red-50 cursor-pointer"
                                  >
                                    Cancel Pool
                                  </button>
                                ) : (
                                  <span className="text-[#526B5D]">Closed</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* PRICE MONITORING */}
              {activeTab === 'price-monitoring' && (
                <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                    <h2 className="font-display font-bold text-lg text-[#143627]">
                      Unusual Price Deviation Monitoring
                    </h2>
                  </div>
                  <p className="text-xs text-[#526B5D]">
                    Flags produce priced more than +25% above regional reference benchmarks or unusually below normal farm rates (excluding Rescue Deals).
                  </p>
                  <div className="space-y-2.5">
                    {(data.unusualPrices || []).length === 0 ? (
                      <p className="text-xs text-[#1B4332] font-semibold">
                        No unusual price spikes or anomalies detected across active farm listings.
                      </p>
                    ) : (
                      data.unusualPrices.map((p) => (
                        <div
                          key={p.id}
                          className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-[#143627]">
                              {p.name} ({p.farmName})
                            </p>
                            <p className="text-[#526B5D]">
                              Listed: ${p.price.toFixed(2)} • Benchmark: ${p.referencePrice.toFixed(2)} ({p.deviationPct > 0 ? `+${p.deviationPct}%` : `${p.deviationPct}%`})
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleProductApproval(p.id, 'rejected')}
                            className="px-3 py-1.5 rounded-lg bg-red-700 text-white font-bold cursor-pointer"
                          >
                            Suspend Listing
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* COMPLAINTS */}
              {activeTab === 'complaints' && (
                <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs space-y-4">
                  <h2 className="font-display font-bold text-lg text-[#143627]">
                    Complaint Resolution Queue
                  </h2>
                  {(data.complaints || []).length === 0 ? (
                    <p className="text-xs text-[#526B5D]">No complaints in queue.</p>
                  ) : (
                    <div className="space-y-4">
                      {data.complaints.map((c) => (
                        <div
                          key={c.id}
                          className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div>
                              <span className="font-mono font-bold text-[#1B4332]">{c.referenceId}</span> •{' '}
                              <strong>{c.category}</strong> • by {c.userName} ({c.userRole})
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#DCE8E0] font-bold uppercase text-[10px]">
                              {c.status.replaceAll('_', ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-[#2D4237]">{c.description}</p>
                          {c.supportingImageUrl && (
                            <img
                              src={c.supportingImageUrl}
                              alt="Evidence"
                              className="w-24 h-16 object-cover rounded-lg border border-[#DCE8E0]"
                            />
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={resolutionNotes[c.id] ?? c.adminResolutionNote ?? ''}
                              onChange={(e) =>
                                setResolutionNotes((prev) => ({ ...prev, [c.id]: e.target.value }))
                              }
                              placeholder="Enter resolution notes for user..."
                              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-white border border-[#DCE8E0] text-xs"
                            />
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() => handleResolveComplaint(c.id, 'in_review')}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer"
                            >
                              In Review
                            </button>
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() => handleResolveComplaint(c.id, 'resolved')}
                              className="px-3 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-bold cursor-pointer"
                            >
                              Resolve
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* REPORTS */}
              {activeTab === 'reports' && (
                <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display font-bold text-lg text-[#143627]">
                      Sales &amp; Payout Reports
                    </h2>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      disabled={!reportData?.rows?.length}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download CSV Report</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-3 items-end">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#526B5D] mb-1">From Date</label>
                      <input
                        type="date"
                        value={reportFilter.startDate}
                        onChange={(e) => setReportFilter({ ...reportFilter, startDate: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#526B5D] mb-1">To Date</label>
                      <input
                        type="date"
                        value={reportFilter.endDate}
                        onChange={(e) => setReportFilter({ ...reportFilter, endDate: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#526B5D] mb-1">Category</label>
                      <select
                        value={reportFilter.category}
                        onChange={(e) => setReportFilter({ ...reportFilter, category: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs bg-white"
                      >
                        <option value="all">All Categories</option>
                        <option value="vegetables">Vegetables</option>
                        <option value="fruits">Fruits</option>
                        <option value="grains">Grains</option>
                        <option value="pulses">Pulses</option>
                        <option value="dairy">Dairy</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={loadReports}
                      className="px-4 py-2 rounded-xl bg-[#EDF5F0] border border-[#C7DFD0] text-[#1B4332] text-xs font-bold cursor-pointer"
                    >
                      {reportLoading ? 'Generating...' : 'Generate Report'}
                    </button>
                  </div>

                  {data.payoutReport && (
                    <div className="p-4 rounded-xl bg-[#FAF8F2] border border-[#E6DFCE] space-y-2 text-xs">
                      <p className="font-bold text-[#143627]">
                        Verified Transaction Payout Report ({data.payoutReport.verifiedOrderCount} Verified Orders)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <div>
                          <span className="text-[#526B5D] block">Purchase Total</span>
                          <strong className="text-sm text-[#143627] tabular-nums">
                            ${data.payoutReport.customerPurchaseTotal.toFixed(2)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#526B5D] block">Verified Farmer Payout</span>
                          <strong className="text-sm text-[#1B4332] tabular-nums">
                            ${data.payoutReport.farmerPayoutTotal.toFixed(2)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#526B5D] block">Platform Commission</span>
                          <strong className="text-sm text-[#143627] tabular-nums">
                            ${data.payoutReport.platformCommissionTotal.toFixed(2)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#526B5D] block">Payment Fees</span>
                          <strong className="text-sm text-[#143627] tabular-nums">
                            ${data.payoutReport.paymentProcessingTotal.toFixed(2)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#526B5D] block">Cold-Chain Handling</span>
                          <strong className="text-sm text-[#143627] tabular-nums">
                            ${data.payoutReport.handlingDeductionsTotal.toFixed(2)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {reportData && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                          <p className="text-[11px] text-[#526B5D]">Orders</p>
                          <strong className="text-lg text-[#143627]">{reportData.summary.ordersCount}</strong>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                          <p className="text-[11px] text-[#526B5D]">Total Sales</p>
                          <strong className="text-lg text-[#143627]">${reportData.summary.totalSales.toFixed(2)}</strong>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                          <p className="text-[11px] text-[#526B5D]">Farmer Payouts</p>
                          <strong className="text-lg text-[#1B4332]">${reportData.summary.totalFarmerPayout.toFixed(2)}</strong>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                          <p className="text-[11px] text-[#526B5D]">Platform Logistics Share</p>
                          <strong className="text-lg text-[#143627]">${reportData.summary.platformLogisticsShare.toFixed(2)}</strong>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* NOTIFICATIONS */}
              {activeTab === 'notifications' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleBroadcast}
                    className="lg:col-span-5 bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs space-y-4 h-fit"
                  >
                    <h2 className="font-display font-bold text-lg text-[#143627]">
                      Broadcast Platform Notification
                    </h2>
                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Audience
                      </label>
                      <select
                        value={broadcast.targetRole}
                        onChange={(e) => setBroadcast({ ...broadcast, targetRole: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs bg-white"
                      >
                        <option value="all">All Users</option>
                        <option value="customer">Customers Only</option>
                        <option value="farmer">Farmers Only</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">Title</label>
                      <input
                        type="text"
                        value={broadcast.title}
                        onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })}
                        placeholder="e.g. Weekend Organic Harvest Festival"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">Message</label>
                      <textarea
                        rows={3}
                        value={broadcast.message}
                        onChange={(e) => setBroadcast({ ...broadcast, message: e.target.value })}
                        placeholder="Enter announcement text..."
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busyId === 'broadcast'}
                      className="w-full py-2.5 rounded-xl bg-[#1B4332] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Broadcast</span>
                    </button>
                  </form>

                  <div className="lg:col-span-7 bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs space-y-3">
                    <h3 className="font-display font-bold text-base text-[#143627]">
                      Recent Platform Notifications
                    </h3>
                    {(data.notifications || []).map((n) => (
                      <div key={n.id} className="p-3 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] text-xs">
                        <div className="flex justify-between font-bold text-[#143627]">
                          <span>{n.title}</span>
                          <span className="uppercase text-[10px] text-[#526B5D]">{n.targetRole}</span>
                        </div>
                        <p className="text-[#2D4237] mt-1">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SETTINGS */}
              {activeTab === 'settings' && (
                <div className="bg-white rounded-xl border border-[#D9E5DD] p-6 shadow-xs max-w-2xl space-y-4">
                  <h2 className="font-display font-bold text-lg text-[#143627]">
                    Platform Configuration Overview
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-4 rounded-xl bg-[#F6FAF7] border border-[#D9E5DD]">
                      <span className="text-[#526B5D] block">Verified Payout Deduction Rules</span>
                      <strong className="text-sm text-[#1B4332]">
                        Comm {data.settings.defaultCommissionPct}% • Handling {data.settings.defaultHandlingPct}% • Online Fee {data.settings.defaultPaymentFeePct}%
                      </strong>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                      <span className="text-[#526B5D] block">Free Delivery Threshold</span>
                      <strong className="text-base text-[#143627]">
                        ${data.settings.freeDeliveryThreshold} (Standard ${data.settings.standardDeliveryFee})
                      </strong>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                      <span className="text-[#526B5D] block">Payment Gateway Secret</span>
                      <strong className="text-base text-[#143627]">
                        {data.settings.paymentGatewayConfigured ? 'Configured (Live/Gateway Ready)' : 'Test Payment Mode Active'}
                      </strong>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                      <span className="text-[#526B5D] block">Cloudinary Media Storage</span>
                      <strong className="text-base text-[#143627]">
                        {data.settings.cloudinaryConfigured ? 'Connected' : 'Local / Fallback Presets'}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
