import { useState, useEffect, useRef } from 'react';
import {
  Search,
  ArrowRight,
  Leaf,
  Clock,
  TrendingUp,
  Recycle,
  X,
} from 'lucide-react';
import { api } from '../api/client';

const POPULAR_SEARCHES = [
  'Heirloom Tomatoes',
  'Honeycrisp Apples',
  'A2 Milk',
  'Basmati',
  'Red Lentils',
];

export default function HeroSection({
  searchQuery,
  selectedCategory,
  onSearchSubmit,
  onSelectCategory,
  onQuickViewProduct,
  stats,
}) {
  const [inputValue, setInputValue] = useState(searchQuery || '');
  const [categoryPick, setCategoryPick] = useState(selectedCategory || 'all');
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searching, setSearching] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    setInputValue(searchQuery || '');
  }, [searchQuery]);

  useEffect(() => {
    setCategoryPick(selectedCategory || 'all');
  }, [selectedCategory]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = inputValue.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.getProducts({
          q: trimmed,
          category: categoryPick !== 'all' ? categoryPick : undefined,
        });
        if (!cancelled) {
          setSuggestions(res.products.slice(0, 5));
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [inputValue, categoryPick]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowDropdown(false);
    onSearchSubmit(inputValue.trim(), categoryPick);
  };

  const handleTagClick = (term) => {
    setInputValue(term);
    setShowDropdown(false);
    onSearchSubmit(term, 'all');
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#0B2218] text-white"
    >
      {/* Background photograph */}
      <div className="absolute inset-0">
        <img
          src="/images/hero-farm.jpg"
          alt="Sun-drenched organic farm fields with woven harvest crates of fresh vegetables"
          className="w-full h-full object-cover object-center scale-[1.02]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(100deg, rgba(10, 32, 22, 0.94) 0%, rgba(16, 48, 34, 0.84) 52%, rgba(16, 48, 34, 0.56) 100%)',
          }}
        />
      </div>

      {/* Main Content */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="max-w-3xl">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-[#B7E4C7] text-xs font-semibold tracking-wide uppercase mb-6">
            <Leaf className="w-3.5 h-3.5 text-[#74C69D]" />
            <span>Direct Farm-to-Table • Zero Middlemen</span>
          </div>

          {/* Required Main Heading */}
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-white leading-[1.08] mb-5">
            Fresh From Farm,{' '}
            <span className="font-serif-accent italic font-semibold text-[#95D5B2]">
              Fair For Everyone
            </span>
          </h1>

          {/* Subtitle explaining direct farmer-to-customer purchasing */}
          <p className="text-base sm:text-lg text-[#E6F2EA] leading-relaxed max-w-2xl mb-8">
            Buy morning-harvested vegetables, tree-ripened fruits, heritage grains,
            pulses, and grass-fed dairy directly from verified local farmers.
            Every order calculates the{' '}
            <strong className="text-white font-semibold">net farmer payout directly from disclosed fees</strong>{' '}
            so growers keep honest farm-gate earnings without middlemen markups.
          </p>

          {/* Search Bar */}
          <div ref={boxRef} className="relative max-w-2xl mb-5">
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center bg-white rounded-2xl p-2 shadow-2xl shadow-black/30 border border-white/20 gap-2"
            >
              <div className="flex items-center flex-1 px-3 gap-2.5">
                <Search className="w-5 h-5 text-[#2D6A4F] shrink-0" />
                <input
                  type="text"
                  value={inputValue}
                  onFocus={() => setShowDropdown(true)}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    setShowDropdown(true);
                  }}
                  placeholder="Search tomatoes, apples, basmati rice, A2 milk, or farmer..."
                  aria-label="Search agricultural products"
                  className="w-full py-2.5 text-sm sm:text-base text-[#14241B] placeholder:text-[#6B8074] focus:outline-none bg-transparent"
                />
                {inputValue && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputValue('');
                      setSuggestions([]);
                      onSearchSubmit('', categoryPick);
                    }}
                    aria-label="Clear search"
                    className="p-1 text-[#6B8074] hover:text-[#143627] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 border-t sm:border-t-0 sm:border-l border-[#E2ECE6] pt-2 sm:pt-0 sm:pl-2">
                <select
                  value={categoryPick}
                  onChange={(e) => setCategoryPick(e.target.value)}
                  aria-label="Filter category in search"
                  className="bg-[#F6FAF7] text-[#1B4332] text-sm font-medium px-3 py-2.5 rounded-xl border border-[#DCE8E0] focus:outline-none focus:border-[#2D6A4F] cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  <option value="vegetables">Vegetables</option>
                  <option value="fruits">Fruits</option>
                  <option value="grains">Grains</option>
                  <option value="pulses">Pulses</option>
                  <option value="dairy">Dairy</option>
                </select>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <span>Search Produce</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* Live Instant Search Suggestions */}
            {showDropdown && inputValue.trim().length >= 2 && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-[#DCE8E0] overflow-hidden z-30 text-[#14241B]">
                <div className="px-4 py-2.5 bg-[#F6FAF7] border-b border-[#E6EFE9] flex items-center justify-between text-xs font-semibold text-[#2D6A4F]">
                  <span>
                    {searching
                      ? 'Searching farm harvests...'
                      : `Instant matches (${suggestions.length})`}
                  </span>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="underline hover:text-[#143627] cursor-pointer"
                  >
                    View all results
                  </button>
                </div>
                {suggestions.length === 0 && !searching ? (
                  <div className="px-4 py-5 text-sm text-[#526B5D]">
                    No direct matches for &ldquo;{inputValue}&rdquo;. Press Enter to browse all harvests.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#EFF5F1]">
                    {suggestions.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setShowDropdown(false);
                            onQuickViewProduct(item);
                          }}
                          className="w-full px-4 py-3 flex items-center gap-3.5 hover:bg-[#F6FAF7] text-left transition-colors cursor-pointer"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[#DCE8E0]"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#143627] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-[#526B5D] truncate">
                              {item.categoryName} • {item.farmerName} ({item.farmName})
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-sm font-bold text-[#1B4332]">
                              ${item.price.toFixed(2)}
                            </p>
                            <p className="text-[11px] text-[#6B8074]">{item.unit}</p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Popular tags */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#D8F3DC] mb-12">
            <span className="text-[#95D5B2] font-medium">Popular today:</span>
            {POPULAR_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleTagClick(term)}
                className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onSelectCategory('all');
                document.getElementById('food-rescue')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-3 py-1 rounded-full bg-[#74C69D]/20 hover:bg-[#74C69D]/30 border border-[#74C69D]/40 text-[#D8F3DC] font-medium transition-colors cursor-pointer"
            >
              Smart Food Rescue (-50%)
            </button>
          </div>

          {/* Trust & Live Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-6 border-t border-white/15">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15">
              <div className="flex items-center gap-2 text-[#E9D9B3] text-xs font-semibold uppercase tracking-wider mb-1">
                <TrendingUp className="w-4 h-4" />
                <span>Verified Farmer Share</span>
              </div>
              <p className="font-display font-bold text-2xl sm:text-3xl text-white tabular-nums">
                {stats?.verifiedLedger?.verifiedSharePct != null
                  ? `${stats.verifiedLedger.verifiedSharePct}%`
                  : 'Itemized'}
              </p>
              <p className="text-xs text-[#CBE6D3] mt-0.5">
                {stats?.verifiedLedger?.verifiedOrderCount
                  ? `From ${stats.verifiedLedger.verifiedOrderCount} verified orders`
                  : 'Disclosed per checkout ledger'}
              </p>
            </div>

            <div className="bg-white/8 backdrop-blur-md rounded-2xl p-4 border border-white/12">
              <div className="flex items-center gap-2 text-[#95D5B2] text-xs font-semibold uppercase tracking-wider mb-1">
                <Clock className="w-4 h-4" />
                <span>Harvest Speed</span>
              </div>
              <p className="font-display font-bold text-2xl sm:text-3xl text-white">
                &lt; {stats?.harvestToDoorHours ?? 18}h
              </p>
              <p className="text-xs text-[#CBE6D3] mt-0.5">Field to kitchen</p>
            </div>

            <div className="bg-white/8 backdrop-blur-md rounded-2xl p-4 border border-white/12">
              <div className="flex items-center gap-2 text-[#95D5B2] text-xs font-semibold uppercase tracking-wider mb-1">
                <Leaf className="w-4 h-4" />
                <span>Verified Farms</span>
              </div>
              <p className="font-display font-bold text-2xl sm:text-3xl text-white">
                {stats?.farmersCount ?? 4}+
              </p>
              <p className="text-xs text-[#CBE6D3] mt-0.5">Active regional co-ops</p>
            </div>

            <div className="bg-white/8 backdrop-blur-md rounded-2xl p-4 border border-white/12">
              <div className="flex items-center gap-2 text-[#95D5B2] text-xs font-semibold uppercase tracking-wider mb-1">
                <Recycle className="w-4 h-4" />
                <span>Food Rescued</span>
              </div>
              <p className="font-display font-bold text-2xl sm:text-3xl text-white">
                {(stats?.foodRescuedKg ?? 14820).toLocaleString()} kg
              </p>
              <p className="text-xs text-[#CBE6D3] mt-0.5">Surplus diverted</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
