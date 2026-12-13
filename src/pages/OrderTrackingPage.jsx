import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Search,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  Phone,
  ShieldCheck,
  Loader2,
  UserCheck,
  Package,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import Navbar from '../components/Navbar';
import FooterSection from '../components/FooterSection';
import BackButton from '../components/BackButton';

const TRACKING_STAGES = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'accepted', label: 'Farmer Accepted' },
  { key: 'preparing', label: 'Preparing Products' },
  { key: 'ready_for_pickup', label: 'Ready for Pickup' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'completed', label: 'Delivered' },
];

export default function OrderTrackingPage() {
  const { orderCode: paramCode } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { cartCount, setCartOpen } = useShop();

  const [lookupInput, setLookupInput] = useState(paramCode || '');
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(Boolean(paramCode));
  const [error, setError] = useState('');

  const [updateForm, setUpdateForm] = useState({
    status: 'out_for_delivery',
    partnerName: '',
    partnerPhone: '',
    vehicleType: 'Refrigerated Farm Van',
    estimatedDeliveryAt: '',
  });
  const [updating, setUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const loadTracking = useCallback(async (code) => {
    if (!code) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getOrderTracking(code.trim().toUpperCase());
      setTracking(res.tracking);
      setUpdateForm({
        status: res.tracking.status || 'out_for_delivery',
        partnerName: res.tracking.deliveryPartner?.name || '',
        partnerPhone: res.tracking.deliveryPartner?.phone || '',
        vehicleType: res.tracking.deliveryPartner?.vehicleType || 'Refrigerated Farm Van',
        estimatedDeliveryAt: res.tracking.estimatedDeliveryAt
          ? new Date(res.tracking.estimatedDeliveryAt).toISOString().slice(0, 16)
          : '',
      });
    } catch (err) {
      setTracking(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paramCode) {
      setLookupInput(paramCode);
      loadTracking(paramCode);
    }
  }, [paramCode, loadTracking]);

  // Initialize / refresh Leaflet map when tracking data loads
  useEffect(() => {
    if (!tracking || !mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const coords = tracking.mapData?.farmHubCoords || { lat: 11.0168, lng: 76.9558, label: 'Farm Hub' };
    const map = L.map(mapContainerRef.current, {
      center: [coords.lat, coords.lng],
      zoom: 9,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const farmMarker = L.circleMarker([coords.lat, coords.lng], {
      radius: 9,
      color: '#1B4332',
      fillColor: '#2D6A4F',
      fillOpacity: 0.9,
      weight: 3,
    }).addTo(map);
    farmMarker.bindPopup(
      `<strong>${tracking.farmerDetails?.farmName || 'Source Farm Hub'}</strong><br/>${
        coords.label || tracking.farmerDetails?.location || ''
      }`
    );

    mapInstanceRef.current = map;
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [tracking]);

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    navigate(`/track-order/${encodeURIComponent(lookupInput.trim().toUpperCase())}`);
  };

  const handleAuthorizedUpdate = async (e) => {
    e.preventDefault();
    if (!tracking) return;
    setUpdating(true);
    setUpdateMessage('');
    setError('');
    try {
      await api.updateOrderDelivery(tracking.orderCode, {
        status: updateForm.status,
        partnerName: updateForm.partnerName,
        partnerPhone: updateForm.partnerPhone,
        vehicleType: updateForm.vehicleType,
        estimatedDeliveryAt: updateForm.estimatedDeliveryAt || undefined,
      });
      setUpdateMessage('Delivery progress updated successfully.');
      await loadTracking(tracking.orderCode);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const currentStageIndex = tracking
    ? TRACKING_STAGES.findIndex((s) => s.key === tracking.status)
    : -1;

  const canManageDelivery = user && (user.role === 'farmer' || user.role === 'admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAF7]">
      <Navbar
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        user={user}
        onLogout={logout}
        activeSection="track-order"
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-start">
          <BackButton />
        </div>
        {/* Search Header */}
        <section className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                Live Farm Dispatch & Logistics
              </span>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#143627] mt-1">
                Track Your Farm-Fresh Order
              </h1>
              <p className="text-xs sm:text-sm text-[#526B5D] mt-1">
                Enter your unique Order ID (e.g. ORD-XXXXXX) to view harvest prep stages, farmer dispatch info, and farm hub locations.
              </p>
            </div>

            <form onSubmit={handleLookupSubmit} className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] flex-1 sm:w-64">
                <Search className="w-4 h-4 text-[#2D6A4F]" />
                <input
                  type="text"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="Enter Order ID (e.g. ORD-...)"
                  className="w-full bg-transparent text-sm text-[#143627] focus:outline-none uppercase"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold cursor-pointer"
              >
                Track
              </button>
            </form>
          </div>
        </section>

        {loading && (
          <div className="bg-white rounded-2xl border border-[#D9E5DD] p-12 flex items-center justify-center gap-3 text-[#1B4332]">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-sm font-medium">Loading tracking details from MongoDB...</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {tracking && !loading && (
          <div className="space-y-6">
            {/* Order Status Timeline */}
            <section className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-7 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8F0EB] pb-4">
                <div>
                  <span className="text-xs font-bold text-[#2D6A4F] uppercase tracking-wider">
                    Order ID: {tracking.orderCode}
                  </span>
                  <h2 className="font-display font-bold text-xl text-[#143627] mt-0.5 capitalize">
                    Current Stage: {tracking.status.replace(/_/g, ' ')}
                  </h2>
                </div>
                <div className="text-right text-xs text-[#526B5D] space-y-0.5">
                  <p>
                    Estimated Delivery:{' '}
                    <strong className="text-[#143627]">
                      {tracking.estimatedDeliveryAt
                        ? new Date(tracking.estimatedDeliveryAt).toLocaleString()
                        : 'Pending farmer scheduling'}
                    </strong>
                  </p>
                  <p>
                    Payment: <strong className="uppercase">{tracking.paymentMethod}</strong> (
                    {tracking.paymentStatus})
                    {tracking.transactionId ? ` • Tx ${tracking.transactionId}` : ''}
                  </p>
                </div>
              </div>

              {tracking.status === 'rejected' || tracking.status === 'cancelled' ? (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800 font-semibold">
                  Order status: {tracking.status.toUpperCase()} — Refund Status:{' '}
                  {tracking.refundStatus || 'N/A'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const reached = idx <= currentStageIndex;
                    const active = idx === currentStageIndex;
                    return (
                      <div
                        key={stage.key}
                        className={`p-3.5 rounded-2xl border text-center transition-all ${
                          active
                            ? 'bg-[#1B4332] text-white border-[#1B4332] shadow-sm'
                            : reached
                              ? 'bg-[#EDF5F0] text-[#143627] border-[#B7E4C7]'
                              : 'bg-[#F6FAF7] text-[#6B8074] border-[#DCE8E0]'
                        }`}
                      >
                        <div className="flex justify-center mb-1.5">
                          {reached ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            <Clock className="w-5 h-5 opacity-60" />
                          )}
                        </div>
                        <p className="text-xs font-bold">{stage.label}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Details + Leaflet Map */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left column: Address, Farmer, Partner, Items */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-2xl border border-[#D9E5DD] p-5 shadow-xs space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                    <MapPin className="w-4 h-4" />
                    <span>Delivery & Origin Details</span>
                  </div>
                  <div className="text-xs space-y-2 text-[#2D4237]">
                    <p>
                      <strong className="text-[#143627]">Customer:</strong> {tracking.customerName}
                    </p>
                    <p>
                      <strong className="text-[#143627]">Delivery Address:</strong>{' '}
                      {tracking.deliveryAddress}
                    </p>
                    {tracking.farmerDetails && (
                      <div className="pt-2 border-t border-[#E8F0EB]">
                        <p>
                          <strong className="text-[#143627]">Source Farm:</strong>{' '}
                          {tracking.farmerDetails.farmName} ({tracking.farmerDetails.location})
                        </p>
                        {tracking.farmerDetails.name && (
                          <p>
                            <strong className="text-[#143627]">Grower:</strong>{' '}
                            {tracking.farmerDetails.name}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Delivery Partner Details */}
                <div className="bg-white rounded-2xl border border-[#D9E5DD] p-5 shadow-xs space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                    <Truck className="w-4 h-4" />
                    <span>Delivery Partner</span>
                  </div>
                  {tracking.deliveryPartner?.name ? (
                    <div className="text-xs space-y-1.5 text-[#2D4237]">
                      <p className="inline-flex items-center gap-1.5 font-bold text-[#143627]">
                        <UserCheck className="w-4 h-4 text-[#1B4332]" />
                        <span>{tracking.deliveryPartner.name}</span>
                      </p>
                      {tracking.deliveryPartner.phone && (
                        <p className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-[#1B4332]" />
                          <span>{tracking.deliveryPartner.phone}</span>
                        </p>
                      )}
                      {tracking.deliveryPartner.vehicleType && (
                        <p>Vehicle: {tracking.deliveryPartner.vehicleType}</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#526B5D]">
                      Awaiting local farm carrier assignment once harvest packing begins.
                    </p>
                  )}
                </div>

                {/* Items */}
                <div className="bg-white rounded-2xl border border-[#D9E5DD] p-5 shadow-xs space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                    <Package className="w-4 h-4" />
                    <span>Order Items (${Number(tracking.totalAmount).toFixed(2)})</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    {(tracking.items || []).map((item, idx) => (
                      <div key={idx} className="flex justify-between text-[#2D4237]">
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <strong className="text-[#143627]">${Number(item.lineTotal).toFixed(2)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right column: Leaflet Map + Authorized Delivery Update */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-2xl border border-[#D9E5DD] p-5 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Farm Region & Dispatch Hub Map (Leaflet.js)</span>
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EDF5F0] text-[#1B4332]">
                      {tracking.mapData?.liveLocationConfigured
                        ? 'Live GPS Active'
                        : 'Regional Hub Approximation'}
                    </span>
                  </div>

                  <div
                    ref={mapContainerRef}
                    className="w-full h-72 rounded-2xl border border-[#DCE8E0] overflow-hidden z-0"
                  />

                  <p className="text-[11px] text-[#526B5D]">
                    {tracking.mapData?.note ||
                      'Displaying agricultural hub coordinates for farm origin.'}
                  </p>
                </div>

                {canManageDelivery && (
                  <form
                    onSubmit={handleAuthorizedUpdate}
                    className="bg-white rounded-2xl border border-[#D9E5DD] p-5 shadow-xs space-y-3"
                  >
                    <h3 className="font-display font-bold text-sm text-[#143627]">
                      Authorized Delivery & Dispatch Update ({user.role})
                    </h3>

                    {updateMessage && (
                      <p className="text-xs font-semibold text-[#1B4332] bg-[#EDF5F0] px-3 py-2 rounded-xl">
                        {updateMessage}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#2D4237] mb-1">
                          Delivery Stage
                        </label>
                        <select
                          value={updateForm.status}
                          onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs bg-white"
                        >
                          {TRACKING_STAGES.map((st) => (
                            <option key={st.key} value={st.key}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#2D4237] mb-1">
                          Delivery Partner Name
                        </label>
                        <input
                          type="text"
                          value={updateForm.partnerName}
                          onChange={(e) => setUpdateForm({ ...updateForm, partnerName: e.target.value })}
                          placeholder="e.g. Karthik Logistics"
                          className="w-full px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#2D4237] mb-1">
                          Partner Contact Phone
                        </label>
                        <input
                          type="text"
                          value={updateForm.partnerPhone}
                          onChange={(e) => setUpdateForm({ ...updateForm, partnerPhone: e.target.value })}
                          placeholder="+91 98..."
                          className="w-full px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#2D4237] mb-1">
                          Estimated Delivery Window
                        </label>
                        <input
                          type="datetime-local"
                          value={updateForm.estimatedDeliveryAt}
                          onChange={(e) =>
                            setUpdateForm({ ...updateForm, estimatedDeliveryAt: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#DCE8E0] text-xs"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={updating}
                      className="px-4 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-bold cursor-pointer"
                    >
                      {updating ? 'Saving Update...' : 'Save Delivery Update'}
                    </button>
                  </form>
                )}

                {user?.role === 'customer' && (
                  <div className="text-right">
                    <Link
                      to="/complaints"
                      className="text-xs font-bold text-[#1B4332] hover:underline"
                    >
                      Need help with this delivery? Submit a Support Complaint &rarr;
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <FooterSection onSelectCategory={() => {}} />
    </div>
  );
}
