import { useState } from 'react';
import {
  Trash2,
  Plus,
  Pencil,
  Search,
  Recycle,
  AlertTriangle,
  Loader2,
  X,
} from 'lucide-react';
import { api } from '../../api/client';

function StockBadge({ product }) {
  if (product.availabilityStatus === 'paused' || product.availabilityStatus === 'draft') {
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-[11px] font-bold capitalize">
        {product.availabilityStatus}
      </span>
    );
  }
  if (product.stock <= 0 || product.availabilityStatus === 'out_of_stock') {
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold">
        Out of Stock
      </span>
    );
  }
  if (product.stock <= product.lowStockThreshold) {
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
        Low Stock ({product.stock})
      </span>
    );
  }
  return (
    <span className="px-2.5 py-0.5 rounded-full bg-[#EDF5F0] text-[#1B4332] border border-[#B7E4C7] text-[11px] font-bold">
      In Stock ({product.stock})
    </span>
  );
}

export function MyProductsView({
  products,
  searchTerm: topSearchTerm,
  onOpenQuickAdd,
  onEditProduct,
  onRefresh,
  onNotify,
}) {
  const [localSearch, setLocalSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const combinedSearch = (localSearch || topSearchTerm || '').trim().toLowerCase();

  const filtered = products.filter((p) => {
    if (categoryFilter !== 'all' && p.categorySlug !== categoryFilter) return false;
    if (availabilityFilter === 'available' && (p.availabilityStatus !== 'available' || p.stock <= 0)) {
      return false;
    }
    if (availabilityFilter === 'low_stock' && (p.stock <= 0 || p.stock > p.lowStockThreshold)) {
      return false;
    }
    if (availabilityFilter === 'out_of_stock' && p.stock > 0 && p.availabilityStatus !== 'out_of_stock') {
      return false;
    }
    if (availabilityFilter === 'paused' && !['paused', 'draft'].includes(p.availabilityStatus)) {
      return false;
    }
    if (combinedSearch) {
      return (
        p.name.toLowerCase().includes(combinedSearch) ||
        p.categoryName.toLowerCase().includes(combinedSearch) ||
        (p.origin || '').toLowerCase().includes(combinedSearch) ||
        (p.farmingMethod || '').toLowerCase().includes(combinedSearch)
      );
    }
    return true;
  });

  const handleToggleRescue = async (product) => {
    setBusyId(product.id);
    try {
      await api.updateFarmerProduct(product.id, {
        isRescue: !product.isRescue,
        rescueDiscountPct: !product.isRescue ? 45 : 0,
      });
      onNotify(
        !product.isRescue
          ? `${product.name} added to Smart Food Rescue.`
          : `${product.name} removed from Food Rescue.`
      );
      onRefresh();
    } catch (err) {
      onNotify(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteFarmerProduct(deleteTarget.id);
      onNotify(`Deleted "${deleteTarget.name}" from MongoDB.`);
      setDeleteTarget(null);
      onRefresh();
    } catch (err) {
      onNotify(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-[#143627]">
            My Farm Products ({filtered.length})
          </h2>
          <p className="text-xs text-[#526B5D]">
            Add, edit, filter, or delete products belonging exclusively to your farm.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenQuickAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs sm:text-sm font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Search, Category & Availability Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#E5EFE8]">
        <div className="lg:col-span-2 flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#DCE8E0]">
          <Search className="w-4 h-4 text-[#5B7265] shrink-0" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search by product name, location, or method..."
            className="w-full text-xs sm:text-sm text-[#143627] focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter products by category"
          className="px-3 py-2 rounded-xl bg-white border border-[#DCE8E0] text-xs sm:text-sm font-semibold text-[#143627]"
        >
          <option value="all">All Categories</option>
          <option value="vegetables">Vegetables</option>
          <option value="fruits">Fruits</option>
          <option value="grains">Grains</option>
          <option value="pulses">Pulses</option>
          <option value="dairy">Dairy</option>
        </select>

        <select
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value)}
          aria-label="Filter products by availability"
          className="px-3 py-2 rounded-xl bg-white border border-[#DCE8E0] text-xs sm:text-sm font-semibold text-[#143627]"
        >
          <option value="all">All Availability</option>
          <option value="available">Available</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
          <option value="paused">Paused / Draft</option>
        </select>
      </div>

      {/* Product Listing Table */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center bg-[#F6FAF7] rounded-xl border border-[#E5EFE8] space-y-3">
          <p className="text-sm font-semibold text-[#143627]">
            No products match your search or filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setLocalSearch('');
              setCategoryFilter('all');
              setAvailabilityFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-white border border-[#DCE8E0] text-xs font-bold text-[#1B4332] cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E5EFE8] text-[11px] uppercase tracking-wider text-[#526B5D]">
                <th className="py-3 pr-4">Product</th>
                <th className="py-3 pr-4">Category &amp; Method</th>
                <th className="py-3 pr-4">Price / Unit</th>
                <th className="py-3 pr-4">Harvest &amp; Freshness</th>
                <th className="py-3 pr-4">Stock Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF5F1]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#F6FAF7]/70">
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-3">
                      <div className="relative shrink-0">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-12 h-12 rounded-xl object-cover border border-[#DCE8E0]"
                        />
                        {p.images?.length > 1 && (
                          <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-[#1B4332] text-white text-[9px] font-bold">
                            +{p.images.length - 1}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-[#143627] truncate max-w-[200px]">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-[#5B7265]">{p.origin}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className="block text-xs font-bold text-[#2D6A4F]">
                      {p.categoryName}
                    </span>
                    <span className="block text-[11px] text-[#5B7265]">
                      {p.farmingMethod}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4 whitespace-nowrap">
                    <span className="font-bold text-[#1B4332]">${p.price.toFixed(2)}</span>
                    <span className="block text-[11px] text-[#5B7265]">/ {p.unit}</span>
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className="block text-xs font-semibold text-[#143627]">
                      {p.harvestDate ? new Date(p.harvestDate).toLocaleDateString() : 'Today'}
                    </span>
                    <span className="block text-[11px] text-[#5B7265] truncate max-w-[180px]">
                      {p.freshnessInfo}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4">
                    <div className="flex flex-col items-start gap-1">
                      <StockBadge product={p} />
                      {p.isRescue && (
                        <span className="px-2 py-0.5 rounded-full bg-[#1B4332] text-[#D8F3DC] text-[10px] font-bold">
                          Rescue -{p.rescueDiscountPct}%
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEditProduct(p)}
                        title="Edit product"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE8E0] text-xs font-semibold text-[#1B4332] hover:bg-[#EDF5F0] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleToggleRescue(p)}
                        title="Toggle Smart Food Rescue"
                        className={`p-1.5 rounded-lg border border-[#DCE8E0] cursor-pointer ${
                          p.isRescue
                            ? 'bg-[#1B4332] text-white'
                            : 'text-[#2D6A4F] hover:bg-[#EDF5F0]'
                        }`}
                      >
                        <Recycle className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        title="Delete product"
                        className="p-1.5 rounded-lg border border-[#DCE8E0] text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B2218]/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm product deletion"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#DCE8E0] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-xl hover:bg-[#F6FAF7] text-[#526B5D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h3 className="font-display font-bold text-lg text-[#143627]">
                Delete Product Listing?
              </h3>
              <p className="text-sm text-[#4B6356] mt-1">
                Are you sure you want to permanently remove{' '}
                <strong className="text-[#143627]">{deleteTarget.name}</strong> from your
                store and MongoDB catalog? This cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-[#DCE8E0] text-xs sm:text-sm font-semibold text-[#4B6356] hover:bg-[#F6FAF7] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function InventoryView({
  products,
  stockHistory = [],
  onQuickRestock,
  onRefresh,
  onNotify,
}) {
  const [editing, setEditing] = useState({});

  const saveStock = async (product) => {
    const val = Math.max(0, Math.floor(Number(editing[product.id] ?? product.stock)));
    try {
      await api.updateFarmerProduct(product.id, {
        stock: val,
        stockReason: 'Manual inventory adjustment',
      });
      onNotify(`Updated stock for ${product.name} to ${val}.`);
      onRefresh();
    } catch (err) {
      onNotify(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display font-bold text-xl text-[#143627]">
            Farm Inventory Management
          </h2>
          <p className="text-xs text-[#526B5D]">
            Track available stock, reserved order stock, sold quantities, and low-stock alerts in MongoDB.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((p) => {
            const isLow = p.stock > 0 && p.stock <= p.lowStockThreshold;
            const isOut = p.stock <= 0;
            const pct = Math.min(
              100,
              Math.round((p.stock / Math.max(p.lowStockThreshold * 3, 30)) * 100)
            );
            return (
              <div
                key={p.id}
                className={`p-4 rounded-2xl border space-y-3 ${
                  isOut
                    ? 'bg-red-50/40 border-red-200'
                    : isLow
                      ? 'bg-amber-50/40 border-amber-200'
                      : 'bg-[#F6FAF7] border-[#DCE8E0]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-12 h-12 rounded-xl object-cover border border-[#DCE8E0] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#143627] truncate">{p.name}</p>
                      <p className="text-xs text-[#526B5D]">
                        {p.unit} • Alert below {p.lowStockThreshold}
                      </p>
                    </div>
                  </div>
                  <StockBadge product={p} />
                </div>

                {/* Available / Reserved / Sold Counters */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-white rounded-xl p-2 border border-[#E5EFE8]">
                  <div>
                    <span className="block text-[10px] text-[#5B7265] uppercase font-semibold">
                      Available
                    </span>
                    <strong className="text-sm text-[#1B4332]">{p.stock}</strong>
                  </div>
                  <div className="border-x border-[#E5EFE8]">
                    <span className="block text-[10px] text-[#5B7265] uppercase font-semibold">
                      Reserved
                    </span>
                    <strong className="text-sm text-amber-700">{p.reservedStock || 0}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#5B7265] uppercase font-semibold">
                      Sold
                    </span>
                    <strong className="text-sm text-[#143627]">{p.soldCount || 0}</strong>
                  </div>
                </div>

                <div className="h-2 rounded-full bg-[#DCE8E0] overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full ${
                      isOut ? 'bg-red-500' : isLow ? 'bg-amber-500' : 'bg-[#1B4332]'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      value={editing[p.id] ?? p.stock}
                      onChange={(e) => setEditing({ ...editing, [p.id]: e.target.value })}
                      className="w-20 px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE8E0] text-sm font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => saveStock(p)}
                      className="px-3 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-bold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onQuickRestock(p.id, p.stock + 25)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#DCE8E0] hover:border-[#1B4332] text-xs font-semibold text-[#1B4332] cursor-pointer"
                  >
                    +25 Restock
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stock Update History */}
      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6">
        <h3 className="font-display font-bold text-lg text-[#143627] mb-4">
          Stock Update History
        </h3>
        {stockHistory.length === 0 ? (
          <p className="text-sm text-[#526B5D] py-6 text-center">
            No stock adjustments logged yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E5EFE8] text-[11px] uppercase tracking-wider text-[#526B5D]">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Product</th>
                  <th className="py-2.5 pr-4">Previous</th>
                  <th className="py-2.5 pr-4">Change</th>
                  <th className="py-2.5 pr-4">New Stock</th>
                  <th className="py-2.5">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF5F1]">
                {stockHistory.map((sh) => (
                  <tr key={sh.id}>
                    <td className="py-2.5 pr-4 text-xs text-[#526B5D] whitespace-nowrap">
                      {new Date(sh.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-[#143627]">
                      {sh.productName}
                    </td>
                    <td className="py-2.5 pr-4">{sh.previousStock}</td>
                    <td
                      className={`py-2.5 pr-4 font-bold ${
                        sh.change >= 0 ? 'text-[#1B4332]' : 'text-amber-700'
                      }`}
                    >
                      {sh.change >= 0 ? `+${sh.change}` : sh.change}
                    </td>
                    <td className="py-2.5 pr-4 font-bold">{sh.newStock}</td>
                    <td className="py-2.5 text-xs text-[#4B6356]">
                      {sh.reason}
                      {sh.orderCode ? ` (${sh.orderCode})` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

