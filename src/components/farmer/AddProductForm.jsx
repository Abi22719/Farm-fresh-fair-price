import { useState, useEffect } from 'react';
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  UploadCloud,
  X,
  ImagePlus,
} from 'lucide-react';
import { api } from '../../api/client';

const IMAGE_PRESETS = [
  { label: 'Tomatoes', url: '/images/prod-tomatoes.jpg' },
  { label: 'Leafy Greens', url: '/images/prod-spinach.jpg' },
  { label: 'Carrots', url: '/images/prod-carrots.jpg' },
  { label: 'Apples', url: '/images/prod-apples.jpg' },
  { label: 'Strawberries', url: '/images/prod-strawberries.jpg' },
  { label: 'Grains', url: '/images/prod-grains.jpg' },
  { label: 'Pulses', url: '/images/prod-pulses.jpg' },
  { label: 'Dairy', url: '/images/prod-dairy.jpg' },
  { label: 'Rescue Crate', url: '/images/rescue-harvest.jpg' },
];

const UNIT_OPTIONS = [
  { value: 'kg', label: 'per kg', defaultUnit: '1 kg' },
  { value: '500g', label: 'per 500 g', defaultUnit: '500 g' },
  { value: 'piece', label: 'per piece', defaultUnit: 'per piece' },
  { value: 'bunch', label: 'per bunch', defaultUnit: '1 bunch' },
  { value: 'liter', label: 'per liter', defaultUnit: '1 liter' },
  { value: 'crate', label: 'per crate', defaultUnit: '1 crate' },
  { value: 'pack', label: 'per pack', defaultUnit: '1 pack' },
  { value: 'other', label: 'Other custom unit', defaultUnit: '' },
];

const FARMING_METHODS = [
  'Organic',
  'Regenerative',
  'Natural / Zero-Pesticide',
  'IPM Certified',
  'Pasture-Raised / Grass-Fed',
  'Traditional Heritage',
];

function toDateInputValue(val) {
  if (!val) return new Date().toISOString().slice(0, 10);
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return new Date().toISOString().slice(0, 10);
  return dt.toISOString().slice(0, 10);
}

export default function AddProductForm({
  product = null,
  defaultFarmLocation = '',
  fairSharePct = 88,
  onSuccess,
  onCancel,
}) {
  const isEditing = Boolean(product);

  const [form, setForm] = useState({
    name: product?.name || '',
    categorySlug: product?.categorySlug || 'vegetables',
    description: product?.description || '',
    price: product?.price !== undefined ? String(product.price) : '',
    marketPrice: product?.marketPrice !== undefined ? String(product.marketPrice) : '',
    unitType: product?.unitType || 'kg',
    unit: product?.unit || '1 kg',
    stock: product?.stock !== undefined ? String(product.stock) : '25',
    lowStockThreshold: product?.lowStockThreshold !== undefined ? String(product.lowStockThreshold) : '10',
    harvestDate: toDateInputValue(product?.harvestDate),
    freshnessInfo: product?.freshnessInfo || 'Best enjoyed within 4–5 days when refrigerated',
    farmLocation: product?.origin || defaultFarmLocation || '',
    farmingMethod: product?.farmingMethod || 'Organic',
    availabilityStatus: product?.availabilityStatus || 'available',
    images: product?.images?.length ? product.images : ['/images/prod-tomatoes.jpg'],
    isRescue: Boolean(product?.isRescue),
    rescueApprovedByFarmer: product?.rescueApprovedByFarmer !== false,
    safetyStatus: product?.safetyStatus || 'fresh_safe',
    rescueDiscountPct: product?.rescueDiscountPct ? String(product.rescueDiscountPct) : '45',
    rescueReason: product?.rescueReason || 'Fresh Farm Surplus',
    rescueExpiresAt: product?.rescueExpiresAt
      ? new Date(product.rescueExpiresAt).toISOString().slice(0, 16)
      : new Date(Date.now() + 48 * 3600 * 1000).toISOString().slice(0, 16),
  });

  const [uploadConfig, setUploadConfig] = useState({ cloudinaryConfigured: false });
  const [uploading, setUploading] = useState(false);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api
      .getUploadConfig()
      .then((cfg) => setUploadConfig(cfg))
      .catch(() => {});
  }, []);

  const priceNum = Number(form.price) || 0;
  const netPayout = Number((priceNum * (fairSharePct / 100)).toFixed(2));

  const validateForm = () => {
    const errs = {};
    if (!form.name || form.name.trim().length < 2) {
      errs.name = 'Product name must be at least 2 characters.';
    }
    if (!form.description || form.description.trim().length < 10) {
      errs.description = 'Description must be at least 10 characters.';
    }
    if (!Number.isFinite(Number(form.price)) || Number(form.price) <= 0) {
      errs.price = 'Enter a valid price greater than 0.';
    }
    if (!form.unit || !form.unit.trim()) {
      errs.unit = 'Specify selling unit (e.g. 1 kg, per piece, 1 bunch).';
    }
    const stockNum = Number(form.stock);
    if (form.stock === '' || !Number.isInteger(stockNum) || stockNum < 0) {
      errs.stock = 'Available stock must be a whole number (0 or greater).';
    }
    if (!form.harvestDate) {
      errs.harvestDate = 'Select harvest date.';
    }
    if (!form.freshnessInfo || form.freshnessInfo.trim().length < 4) {
      errs.freshnessInfo = 'Provide expected freshness information.';
    }
    if (!form.farmLocation || form.farmLocation.trim().length < 2) {
      errs.farmLocation = 'Enter farm location.';
    }
    if (!form.images || form.images.length === 0) {
      errs.images = 'Add at least one product image.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setError('');
    setUploading(true);
    try {
      const res = await api.uploadFarmerImages(files);
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...res.urls].slice(0, 5),
      }));
      setFieldErrors((prev) => ({ ...prev, images: undefined }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const togglePresetImage = (url) => {
    setForm((prev) => {
      const exists = prev.images.includes(url);
      if (exists) {
        const next = prev.images.filter((u) => u !== url);
        return { ...prev, images: next };
      }
      if (prev.images.length >= 5) return prev;
      return { ...prev, images: [...prev.images, url] };
    });
    setFieldErrors((prev) => ({ ...prev, images: undefined }));
  };

  const addCustomImageUrl = () => {
    const trimmed = customImageUrl.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
      setFieldErrors((prev) => ({
        ...prev,
        images: 'Enter a valid image URL starting with https:// or /images/...',
      }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      images: prev.images.includes(trimmed) ? prev.images : [...prev.images, trimmed].slice(0, 5),
    }));
    setCustomImageUrl('');
    setFieldErrors((prev) => ({ ...prev, images: undefined }));
  };

  const removeImageAt = (index) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== index),
    }));
  };

  const handleUnitTypeChange = (nextType) => {
    const match = UNIT_OPTIONS.find((u) => u.value === nextType);
    setForm((prev) => ({
      ...prev,
      unitType: nextType,
      unit: match?.defaultUnit || prev.unit,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        fullUpdate: isEditing,
        name: form.name.trim(),
        categorySlug: form.categorySlug,
        description: form.description.trim(),
        price: Number(form.price),
        marketPrice: form.marketPrice ? Number(form.marketPrice) : undefined,
        unitType: form.unitType,
        unit: form.unit.trim(),
        stock: Number(form.stock),
        lowStockThreshold: Number(form.lowStockThreshold || 10),
        harvestDate: form.harvestDate,
        freshnessInfo: form.freshnessInfo.trim(),
        farmLocation: form.farmLocation.trim(),
        farmingMethod: form.farmingMethod,
        availabilityStatus: form.availabilityStatus,
        images: form.images,
        imageUrl: form.images[0],
        isRescue: form.isRescue,
        rescueApprovedByFarmer: form.isRescue ? Boolean(form.rescueApprovedByFarmer) : true,
        safetyStatus: form.safetyStatus,
        rescueDiscountPct: form.isRescue ? Number(form.rescueDiscountPct || 40) : 0,
        rescueReason: form.isRescue ? form.rescueReason.trim() : '',
        rescueExpiresAt: form.isRescue && form.rescueExpiresAt ? form.rescueExpiresAt : null,
      };

      const res = isEditing
        ? await api.updateFarmerProduct(product.id, payload)
        : await api.createFarmerProduct(payload);

      setSuccess(res.message);
      if (onSuccess) onSuccess(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-[#EDF5F0] border border-[#B7E4C7] text-xs sm:text-sm text-[#1B4332] flex items-center gap-2 font-medium"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Name & Category */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Product Name *
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Organic Heirloom Tomatoes"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
              fieldErrors.name ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
            }`}
          />
          {fieldErrors.name && <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Product Category *
          </label>
          <select
            value={form.categorySlug}
            onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] bg-white text-sm focus:outline-none focus:border-[#1B4332]"
          >
            <option value="vegetables">Vegetables</option>
            <option value="fruits">Fruits</option>
            <option value="grains">Grains</option>
            <option value="pulses">Pulses</option>
            <option value="dairy">Dairy</option>
          </select>
        </div>
      </div>

      {/* Price, Retail Compare, Unit Type, Unit Label */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Farm Price ($) *
          </label>
          <input
            type="number"
            step="0.05"
            min="0.1"
            required
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            placeholder="3.50"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
              fieldErrors.price ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
            }`}
          />
          {fieldErrors.price && <p className="text-xs text-red-600 mt-1">{fieldErrors.price}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Retail Comparison ($)
          </label>
          <input
            type="number"
            step="0.05"
            min="0.1"
            value={form.marketPrice}
            onChange={(e) => setForm({ ...form, marketPrice: e.target.value })}
            placeholder="4.90"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Unit Basis *
          </label>
          <select
            value={form.unitType}
            onChange={(e) => handleUnitTypeChange(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] bg-white text-sm focus:outline-none focus:border-[#1B4332]"
          >
            {UNIT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Unit Label *
          </label>
          <input
            type="text"
            required
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
            placeholder="e.g. 1 kg, per bunch"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
              fieldErrors.unit ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
            }`}
          />
          {fieldErrors.unit && <p className="text-xs text-red-600 mt-1">{fieldErrors.unit}</p>}
        </div>
      </div>

      {priceNum > 0 && (() => {
        const comm = Number((priceNum * 0.06).toFixed(2));
        const payFee = Number((priceNum * 0.022 + 0.15).toFixed(2));
        const handling = Number((priceNum * 0.03).toFixed(2));
        const estimatedNet = Number(Math.max(0, priceNum - comm - payFee - handling).toFixed(2));
        return (
          <div className="px-4 py-2.5 rounded-xl bg-[#EDF5F0] border border-[#C7DFD0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#1B4332]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              Est. Net Payout (${priceNum.toFixed(2)} - ${comm.toFixed(2)} comm - ${handling.toFixed(2)} handling - ${payFee.toFixed(2)} online fee)
            </span>
            <strong className="text-sm tabular-nums">${estimatedNet.toFixed(2)} per {form.unit || 'unit'} to you</strong>
          </div>
        );
      })()}

      {/* Stock, Low Stock Threshold, Harvest Date, Availability */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Available Stock Qty *
          </label>
          <input
            type="number"
            min="0"
            required
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
              fieldErrors.stock ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
            }`}
          />
          {fieldErrors.stock && <p className="text-xs text-red-600 mt-1">{fieldErrors.stock}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Low-Stock Threshold
          </label>
          <input
            type="number"
            min="1"
            value={form.lowStockThreshold}
            onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Harvest Date *
          </label>
          <input
            type="date"
            required
            value={form.harvestDate}
            onChange={(e) => setForm({ ...form, harvestDate: e.target.value })}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
              fieldErrors.harvestDate ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
            }`}
          />
          {fieldErrors.harvestDate && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.harvestDate}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Availability Status *
          </label>
          <select
            value={form.availabilityStatus}
            onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] bg-white text-sm focus:outline-none focus:border-[#1B4332]"
          >
            <option value="available">Available</option>
            <option value="out_of_stock">Out of Stock</option>
            <option value="paused">Paused</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Farm Location, Farming Method, Expected Freshness */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Farm Location *
          </label>
          <input
            type="text"
            required
            value={form.farmLocation}
            onChange={(e) => setForm({ ...form, farmLocation: e.target.value })}
            placeholder="e.g. Nashik Valley"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
              fieldErrors.farmLocation ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
            }`}
          />
          {fieldErrors.farmLocation && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.farmLocation}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Farming Method *
          </label>
          <select
            value={form.farmingMethod}
            onChange={(e) => setForm({ ...form, farmingMethod: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E0] bg-white text-sm focus:outline-none focus:border-[#1B4332]"
          >
            {FARMING_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Expected Freshness *
          </label>
          <input
            type="text"
            required
            value={form.freshnessInfo}
            onChange={(e) => setForm({ ...form, freshnessInfo: e.target.value })}
            placeholder="e.g. 5–7 days chilled, zero wax"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
              fieldErrors.freshnessInfo ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
            }`}
          />
          {fieldErrors.freshnessInfo && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.freshnessInfo}</p>
          )}
        </div>
      </div>

      {/* Product Description */}
      <div>
        <label className="block text-xs font-semibold text-[#2D4237] mb-1">
          Product Description *
        </label>
        <textarea
          rows={3}
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Describe harvest freshness, taste profile, soil practices, and packaging..."
          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
            fieldErrors.description ? 'border-red-400' : 'border-[#DCE8E0] focus:border-[#1B4332]'
          }`}
        />
        {fieldErrors.description && (
          <p className="text-xs text-red-600 mt-1">{fieldErrors.description}</p>
        )}
      </div>

      {/* Multi-Image Upload (Cloudinary) & Preview */}
      <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#143627]">
              Product Images (Up to 5) *
            </label>
            <p className="text-[11px] text-[#526B5D]">
              {uploadConfig.cloudinaryConfigured
                ? 'Cloudinary multi-image upload is active. First image is the cover photo.'
                : 'Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY & CLOUDINARY_API_SECRET in .env to enable direct Cloudinary file uploads, or select/paste image URLs below.'}
            </p>
          </div>

          <label
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              uploadConfig.cloudinaryConfigured
                ? 'bg-[#1B4332] hover:bg-[#143627] text-white cursor-pointer'
                : 'bg-white border border-[#DCE8E0] text-[#526B5D] cursor-not-allowed opacity-75'
            }`}
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UploadCloud className="w-4 h-4" />
            )}
            <span>{uploading ? 'Uploading...' : 'Upload to Cloudinary'}</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              disabled={!uploadConfig.cloudinaryConfigured || uploading}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* Selected Images Preview Strip */}
        {form.images.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {form.images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative w-24 h-24 rounded-xl overflow-hidden border-2 border-[#1B4332] bg-white group"
              >
                <img src={url} alt={`Product preview ${idx + 1}`} className="w-full h-full object-cover" />
                {idx === 0 && (
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#1B4332]/90 text-white text-[9px] font-bold">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeImageAt(idx)}
                  aria-label="Remove image"
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-white/95 text-[#143627] hover:text-red-600 flex items-center justify-center shadow cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Farm Gallery Presets */}
        <div>
          <p className="text-[11px] font-semibold text-[#4B6356] mb-1.5">
            Select from Verified Farm Photography (multi-select):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {IMAGE_PRESETS.map((preset) => {
              const selected = form.images.includes(preset.url);
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => togglePresetImage(preset.url)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-all ${
                    selected
                      ? 'border-[#1B4332] bg-[#EDF5F0] text-[#143627]'
                      : 'border-[#DCE8E0] bg-white text-[#4B6356] hover:border-[#2D6A4F]'
                  }`}
                >
                  <img src={preset.url} alt={preset.label} className="w-5 h-5 rounded object-cover" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Image URL Input */}
        <div className="flex gap-2">
          <input
            type="text"
            value={customImageUrl}
            onChange={(e) => setCustomImageUrl(e.target.value)}
            placeholder="Or paste an image URL (https://...)"
            className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#DCE8E0] text-xs focus:outline-none focus:border-[#1B4332]"
          />
          <button
            type="button"
            onClick={addCustomImageUrl}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-[#DCE8E0] hover:border-[#1B4332] text-xs font-bold text-[#1B4332] cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            Add URL
          </button>
        </div>
        {fieldErrors.images && <p className="text-xs text-red-600">{fieldErrors.images}</p>}
      </div>

      {/* Food Safety Inspection & Smart Food Rescue Toggle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 items-center">
        <div>
          <label className="block text-xs font-semibold text-[#2D4237] mb-1">
            Food Safety Inspection Status *
          </label>
          <select
            value={form.safetyStatus}
            onChange={(e) => setForm({ ...form, safetyStatus: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#DCE8E0] bg-white text-xs font-semibold text-[#143627]"
          >
            <option value="fresh_safe">Fresh &amp; Safe for Human Consumption</option>
            <option value="inspecting">Quality Inspection Pending</option>
            <option value="spoiled_withdrawn">Spoiled / Unsafe — Withdraw Immediately</option>
          </select>
        </div>

        <div className="space-y-1.5 pt-4 sm:pt-5">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#143627] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isRescue}
              onChange={(e) => setForm({ ...form, isRescue: e.target.checked })}
              className="accent-[#1B4332] w-4 h-4"
            />
            List as Smart Food Rescue Surplus Deal
          </label>
          {form.isRescue && (
            <label className="flex items-center gap-2 text-xs font-medium text-[#2D6A4F] cursor-pointer">
              <input
                type="checkbox"
                checked={form.rescueApprovedByFarmer}
                onChange={(e) => setForm({ ...form, rescueApprovedByFarmer: e.target.checked })}
                className="accent-[#1B4332] w-4 h-4"
              />
              Approve discount &amp; confirm produce is wholesome and safe
            </label>
          )}
        </div>
      </div>

      {form.isRescue && (
        <div className="space-y-3 p-4 rounded-xl bg-[#EDF5F0] border border-[#C7DFD0]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Rescue Discount (%)
              </label>
              <input
                type="number"
                min="5"
                max="80"
                value={form.rescueDiscountPct}
                onChange={(e) => setForm({ ...form, rescueDiscountPct: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#C7DFD0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Offer Expiry Date & Time
              </label>
              <input
                type="datetime-local"
                value={form.rescueExpiresAt}
                onChange={(e) => setForm({ ...form, rescueExpiresAt: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#C7DFD0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                Surplus Reason
              </label>
              <input
                type="text"
                value={form.rescueReason}
                onChange={(e) => setForm({ ...form, rescueReason: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#C7DFD0] text-sm"
              />
            </div>
          </div>
          {priceNum > 0 && (
            <p className="text-xs text-[#1B4332] font-medium">
              Rescue Listing Preview: Discount Price{' '}
              <strong>${priceNum.toFixed(2)}</strong> vs Normal Reference{' '}
              <strong>
                $
                {(form.marketPrice && Number(form.marketPrice) > priceNum
                  ? Number(form.marketPrice)
                  : priceNum / Math.max(0.2, 1 - Number(form.rescueDiscountPct || 40) / 100)
                ).toFixed(2)}
              </strong>{' '}
              ({Number(form.rescueDiscountPct || 0)}% off) — listed under <strong>Rescue Fresh Food</strong>.
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-[#DCE8E0] text-sm font-semibold text-[#4B6356] hover:bg-[#F6FAF7] cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{isEditing ? 'Save Product Changes' : 'Publish Harvest Product'}</span>
        </button>
      </div>
    </form>
  );
}
