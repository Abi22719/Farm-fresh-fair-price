import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  PlusCircle,
  Loader2,
  CheckCircle2,
  Clock,
  Sparkles,
  Leaf,
  UploadCloud,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../api/client';

export function FarmerGroupBuysView({ products = [], onRefresh, onNotify }) {
  const [groupBuys, setGroupBuys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    productId: products[0]?.id || '',
    title: '',
    targetQuantity: '25',
    minOrderQuantity: '2',
    groupDiscountPct: '18',
    joiningDeadline: new Date(Date.now() + 72 * 3600 * 1000).toISOString().slice(0, 16),
  });

  useEffect(() => {
    if (!form.productId && products.length > 0) {
      setForm((prev) => ({ ...prev, productId: products[0].id }));
    }
  }, [products, form.productId]);

  const loadGroupBuys = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getGroupBuys(true);
      setGroupBuys(res.groupBuys || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCancelPool = async (gbId) => {
    setError('');
    try {
      const res = await api.cancelGroupBuy(gbId, 'Pool closed by farm manager.');
      onNotify?.(res.message || 'Harvest Pool cancelled and stock released.');
      await loadGroupBuys();
      onRefresh?.();
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadGroupBuys();
  }, [loadGroupBuys]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.productId) {
      setError('Select one of your available products first.');
      return;
    }
    setCreating(true);
    setError('');
    try {
      const res = await api.createGroupBuy({
        productId: form.productId,
        title: form.title.trim() || undefined,
        targetQuantity: Number(form.targetQuantity),
        minOrderQuantity: Number(form.minOrderQuantity),
        groupDiscountPct: Number(form.groupDiscountPct),
        joiningDeadline: form.joiningDeadline,
      });
      onNotify?.(res.message || 'Group Buy campaign launched!');
      setForm((prev) => ({ ...prev, title: '' }));
      await loadGroupBuys();
      onRefresh?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Launch Group Buying Campaign */}
      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6">
        <div className="flex items-center gap-2.5 mb-1">
          <Users className="w-5 h-5 text-[#1B4332]" />
          <h2 className="font-display font-bold text-lg text-[#143627]">
            Launch Group Buying Deal
          </h2>
        </div>
        <p className="text-xs text-[#526B5D] mb-5">
          Pool customer demand for bulk harvest orders. Stock is reserved safely and orders auto-create once the target quantity is reached.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">Product *</label>
            <select
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] bg-white text-sm"
            >
              {products.length === 0 && <option value="">No products yet</option>}
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.stock} {p.unit} avail • ${Number(p.price).toFixed(2)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">
              Campaign Title (Optional)
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Weekend Neighborhood Harvest Crate"
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">
              Target Quantity *
            </label>
            <input
              type="number"
              min="2"
              value={form.targetQuantity}
              onChange={(e) => setForm({ ...form, targetQuantity: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">
              Min Order Per Customer *
            </label>
            <input
              type="number"
              min="1"
              value={form.minOrderQuantity}
              onChange={(e) => setForm({ ...form, minOrderQuantity: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">
              Group Discount (%) *
            </label>
            <input
              type="number"
              min="5"
              max="60"
              value={form.groupDiscountPct}
              onChange={(e) => setForm({ ...form, groupDiscountPct: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2D4237] mb-1">
              Joining Deadline *
            </label>
            <input
              type="datetime-local"
              value={form.joiningDeadline}
              onChange={(e) => setForm({ ...form, joiningDeadline: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8E0] text-sm"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={creating || products.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
              <span>Launch Group Buy</span>
            </button>
          </div>
        </form>
      </div>

      {/* Active & Past Group Buys */}
      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6">
        <h3 className="font-display font-bold text-base text-[#143627] mb-4">
          Platform Group Buying Campaigns
        </h3>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#526B5D]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading campaigns...</span>
          </div>
        ) : groupBuys.length === 0 ? (
          <p className="text-sm text-[#526B5D]">No group buying campaigns launched yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groupBuys.map((gb) => {
              const pct = Math.min(100, Math.round((gb.reservedQuantity / gb.targetQuantity) * 100));
              return (
                <div
                  key={gb.id}
                  className="p-4 rounded-2xl border border-[#DCE8E0] bg-[#F6FAF7] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-[#143627]">{gb.title}</p>
                      <p className="text-xs text-[#526B5D]">
                        {gb.product?.name} • {gb.groupDiscountPct}% Off (${Number(gb.groupPrice).toFixed(2)} vs ${Number(gb.regularPrice).toFixed(2)})
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        gb.status === 'achieved'
                          ? 'bg-[#EDF5F0] text-[#1B4332] border border-[#C7DFD0]'
                          : gb.status === 'open'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {gb.status}
                    </span>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[#2D4237] mb-1">
                      <span>
                        Reserved: {gb.reservedQuantity} / {gb.targetQuantity} {gb.product?.unit}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white border border-[#DCE8E0] overflow-hidden">
                      <div className="h-full bg-[#1B4332] transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526B5D]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#1B4332]" />
                      {gb.participantsCount} participants (min {gb.minOrderQuantity})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#1B4332]" />
                      Ends {new Date(gb.joiningDeadline).toLocaleDateString()}
                    </span>
                  </div>
                  {gb.status === 'open' && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleCancelPool(gb.id)}
                        className="px-3 py-1.5 rounded-lg border border-red-200 bg-white text-red-700 text-[11px] font-semibold hover:bg-red-50 cursor-pointer"
                      >
                        Cancel Pool &amp; Release Stock
                      </button>
                    </div>
                  )}
                  {(gb.status === 'cancelled' || gb.status === 'expired') && gb.cancellationReason && (
                    <p className="text-[11px] text-[#526B5D] bg-white px-2.5 py-1.5 rounded-lg border border-[#DCE8E0]">
                      {gb.cancellationReason}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function PlantDiseaseDetectionView() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setError('');
    setResult(null);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP leaf photograph.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Image must be under 6 MB.');
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Choose a crop leaf image first.');
      return;
    }
    setAnalyzing(true);
    setError('');
    try {
      const res = await api.analyzeLeafDisease(selectedFile);
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white rounded-2xl border border-[#DCE8E0] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EDF5F0] text-[#1B4332] text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Python FastAPI Computer Vision Screening
            </div>
            <h2 className="font-display font-bold text-xl text-[#143627]">
              Crop-Leaf Plant Health & Disease Screening
            </h2>
            <p className="text-xs text-[#526B5D] mt-1">
              Upload a clear close-up photograph of a crop leaf to screen for visible yellowing (chlorosis), necrotic spots, or powdery lesions.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>
            <strong>Important AI Limitation:</strong> Automated visual screening only estimates color and spot patterns from a single photograph. It does not replace laboratory or agronomist testing — always confirm with a qualified agricultural specialist before applying chemical or biological treatments.
          </span>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="space-y-3">
            <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-[#C7DFD0] bg-[#F6FAF7] hover:border-[#1B4332] cursor-pointer text-center transition-colors">
              <UploadCloud className="w-8 h-8 text-[#1B4332] mb-2" />
              <span className="text-sm font-bold text-[#143627]">
                {selectedFile ? selectedFile.name : 'Select Crop-Leaf Image (JPG / PNG / WebP)'}
              </span>
              <span className="text-[11px] text-[#526B5D] mt-1">Max 6 MB • Daylight photo works best</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {previewUrl && (
              <div className="rounded-2xl overflow-hidden border border-[#DCE8E0] bg-white">
                <img src={previewUrl} alt="Selected leaf preview" className="w-full h-56 object-cover" />
              </div>
            )}

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!selectedFile || analyzing}
              className="w-full py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Leaf className="w-4 h-4" />}
              <span>{analyzing ? 'Analyzing Leaf Tissue...' : 'Analyze Leaf Health'}</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[#DCE8E0] bg-[#F6FAF7] p-5 min-h-[260px]">
            {!result ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10 text-[#526B5D]">
                <Leaf className="w-8 h-8 text-[#749984] mb-2" />
                <p className="text-sm font-semibold text-[#143627]">No analysis yet</p>
                <p className="text-xs mt-1 max-w-xs">
                  Upload a leaf image and click &ldquo;Analyze Leaf Health&rdquo; to inspect chlorophyll coverage, spots, and preventive care tips.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#526B5D]">
                      Possible Condition (Preliminary Screen)
                    </p>
                    <h3 className="font-display font-bold text-lg text-[#143627]">
                      {result.possibleCondition}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#1B4332] text-white text-xs font-bold shrink-0">
                    {Math.round(Number(result.confidenceScore || 0) * 100)}% confidence
                  </span>
                </div>

                {result.visualIndicators && (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-white border border-[#DCE8E0]">
                      <span className="text-[#526B5D] block">Healthy Green Area</span>
                      <strong className="text-[#143627]">{result.visualIndicators.healthyGreenPct}%</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-[#DCE8E0]">
                      <span className="text-[#526B5D] block">Chlorosis / Yellowing</span>
                      <strong className="text-[#143627]">{result.visualIndicators.yellowChlorosisPct}%</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-[#DCE8E0]">
                      <span className="text-[#526B5D] block">Necrotic / Dark Spots</span>
                      <strong className="text-[#143627]">{result.visualIndicators.brownLesionPct}%</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-[#DCE8E0]">
                      <span className="text-[#526B5D] block">Texture Spot Index</span>
                      <strong className="text-[#143627]">{result.visualIndicators.textureSpotIndex}%</strong>
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-xs font-bold text-[#143627] mb-1.5">General Preventive Information</p>
                  <ul className="space-y-1.5 text-xs text-[#2D4237]">
                    {(result.preventiveInformation || []).map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1B4332] shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5 leading-relaxed">
                  {result.disclaimer}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
