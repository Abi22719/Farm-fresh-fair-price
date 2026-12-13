import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  Calendar,
  Clock,
  Heart,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Star,
  Scale,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import BackButton from '../components/BackButton';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import Navbar from '../components/Navbar';
import ProductCard from '../components/ProductCard';
import CartDrawer from '../components/CartDrawer';
import FooterSection from '../components/FooterSection';
import ReferencePriceChart from '../components/farmer/ReferencePriceChart';

export default function ProductDetailsPage() {
  const { id } = useParams();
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

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [farmerModalOpen, setFarmerModalOpen] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [farmerRating, setFarmerRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  const fetchDetail = () => {
    setLoading(true);
    api
      .getProductById(id)
      .then((res) => {
        setProduct(res.product);
        const imgs = res.product.images?.length ? res.product.images : [res.product.imageUrl];
        setSelectedImage(imgs[0]);
        setQty(1);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDetail();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  const inCartQty = product ? cartMap[product.id] || 0 : 0;
  const maxAddable = product ? Math.max(0, product.stock - inCartQty) : 0;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setReviewBusy(true);
    try {
      await api.addProductReview(product.id, {
        rating: reviewRating,
        farmerRating,
        comment: reviewComment.trim(),
      });
      setReviewComment('');
      showToast('Review submitted!');
      fetchDetail();
    } catch (err) {
      showToast(err.message);
    } finally {
      setReviewBusy(false);
    }
  };

  const pc = product?.priceComparison;
  const ai = pc?.aiRecommendation;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAF7]">
      <Navbar
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        user={user}
        onLogout={logout}
        activeSection="products"
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <BackButton fallbackPath="/marketplace" />
          <Link
            to="/cart"
            className="font-semibold text-[#2D6A4F] hover:text-[#143627] hover:underline"
          >
            View Shopping Cart ({cartCount}) →
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24 text-[#1B4332] gap-2">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-sm font-medium">Loading harvest details...</span>
          </div>
        ) : error || !product ? (
          <div className="bg-white rounded-2xl border border-[#D9E5DD] p-12 text-center space-y-4">
            <p className="font-display font-bold text-xl text-[#143627]">
              {error || 'Product not found'}
            </p>
            <Link
              to="/marketplace"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#1B4332] text-white text-sm font-bold"
            >
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Two-Column Desktop / Single-Column Mobile Product Layout */}
            <div className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-8 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
              {/* Left Column: Large Product Image Gallery */}
              <div className="lg:col-span-6 space-y-4">
                <div className="relative h-80 sm:h-[440px] rounded-2xl overflow-hidden bg-[#EDF5F0] border border-[#DCE8E0]">
                  <img
                    src={selectedImage || product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                  {product.isRescue && (
                    <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#1B4332] text-[#D8F3DC] text-xs font-bold shadow">
                      Smart Food Rescue • -{product.rescueDiscountPct}%
                    </span>
                  )}
                </div>

                {(product.images?.length || 0) > 1 && (
                  <div className="flex flex-wrap gap-3">
                    {product.images.map((img, i) => (
                      <button
                        key={`${img}-${i}`}
                        type="button"
                        onClick={() => setSelectedImage(img)}
                        className={`w-20 h-20 rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                          selectedImage === img
                            ? 'border-[#1B4332] ring-2 ring-[#1B4332]/20'
                            : 'border-[#DCE8E0] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Product Info & Actions */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#EDF5F0] text-[#1B4332] text-xs font-bold uppercase tracking-wider">
                        {product.categoryName}
                      </span>
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F6FAF7] border border-[#DCE8E0] text-xs font-semibold text-[#2D6A4F]">
                        <Sprout className="w-3.5 h-3.5" />
                        {product.farmingMethod}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 text-sm font-bold text-[#143627]">
                      <Star className="w-4 h-4 fill-[#E9A825] text-[#E9A825]" />
                      {Number(product.rating || 4.9).toFixed(1)} ({product.reviewsCount} reviews)
                    </span>
                  </div>

                  <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#143627] leading-tight">
                    {product.name}
                  </h1>

                  <div className="flex items-baseline gap-3">
                    <span className="font-display font-extrabold text-3xl text-[#1B4332]">
                      ${product.price.toFixed(2)}
                    </span>
                    <span className="text-base text-[#7D9186] line-through">
                      ${product.marketPrice.toFixed(2)}
                    </span>
                    <span className="text-sm font-medium text-[#526B5D]">
                      per {product.unit}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base text-[#4B6356] leading-relaxed">
                    {product.description}
                  </p>

                  {/* Harvest, Location, Freshness & Stock Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8]">
                      <span className="flex items-center gap-1.5 text-[#2D6A4F] font-bold">
                        <Calendar className="w-3.5 h-3.5" />
                        Harvest Date
                      </span>
                      <span className="block font-semibold text-[#143627] mt-1">
                        {product.harvestDate
                          ? new Date(product.harvestDate).toLocaleDateString()
                          : product.harvestWindow}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8]">
                      <span className="flex items-center gap-1.5 text-[#2D6A4F] font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        Expected Freshness
                      </span>
                      <span className="block font-semibold text-[#143627] mt-1">
                        {product.freshnessInfo}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8]">
                      <span className="flex items-center gap-1.5 text-[#2D6A4F] font-bold">
                        <MapPin className="w-3.5 h-3.5" />
                        Farm Location
                      </span>
                      <span className="block font-semibold text-[#143627] mt-1">
                        {product.origin}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F6FAF7] border border-[#E5EFE8]">
                      <span className="text-[#2D6A4F] font-bold block">Available Quantity</span>
                      <span className="block font-semibold text-[#143627] mt-1">
                        {product.stock > 0
                          ? `${product.stock} available (${inCartQty} in your cart)`
                          : 'Currently out of stock'}
                      </span>
                    </div>
                  </div>

                  {/* Farmer Card with View Farmer Profile */}
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={product.farmerAvatar}
                        alt={product.farmerName}
                        className="w-12 h-12 rounded-full object-cover border border-[#74C69D] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-[#143627] truncate">
                            {product.farmerName}
                          </span>
                          {product.farmerVerified && (
                            <BadgeCheck className="w-4 h-4 text-[#1B4332] shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-[#526B5D] truncate">
                          {product.farmName} • {product.origin}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setFarmerModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#DCE8E0] hover:border-[#1B4332] text-xs font-bold text-[#1B4332] cursor-pointer shrink-0"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>View Farmer Profile</span>
                    </button>
                  </div>
                </div>

                {/* Quantity Selector (Strictly Clamped to Available Stock), Add to Cart & Wishlist */}
                <div className="pt-4 border-t border-[#E5EFE8] space-y-2.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center gap-2 bg-[#F6FAF7] border border-[#DCE8E0] rounded-xl p-1">
                      <button
                        type="button"
                        disabled={qty <= 1 || maxAddable === 0}
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="w-9 h-9 rounded-lg bg-white text-[#1B4332] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold text-[#143627]">
                        {maxAddable === 0 ? 0 : Math.min(qty, maxAddable)}
                      </span>
                      <button
                        type="button"
                        disabled={qty >= maxAddable}
                        onClick={() => setQty((q) => Math.min(maxAddable, q + 1))}
                        className="w-9 h-9 rounded-lg bg-white text-[#1B4332] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={maxAddable <= 0}
                      onClick={() => {
                        const safeQty = Math.min(qty, maxAddable);
                        if (safeQty > 0) addToCart(product, safeQty);
                      }}
                      className="flex-1 py-3.5 px-6 rounded-xl bg-[#1B4332] hover:bg-[#143627] disabled:bg-[#9EB3A7] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <ShoppingBasket className="w-4 h-4" />
                      <span>
                        {product.stock <= 0
                          ? 'Out of Stock'
                          : maxAddable <= 0
                            ? 'Max Available Stock in Cart'
                            : 'Add to Cart'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product)}
                      className={`py-3.5 px-4 rounded-xl border text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                        isWishlisted(product.id)
                          ? 'bg-[#EDF5F0] border-[#1B4332] text-[#1B4332]'
                          : 'bg-white border-[#DCE8E0] text-[#4B6356] hover:border-[#1B4332]'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWishlisted(product.id) ? 'fill-[#1B4332] text-[#1B4332]' : ''
                        }`}
                      />
                      <span className="hidden sm:inline">
                        {isWishlisted(product.id) ? 'Wishlisted' : 'Wishlist'}
                      </span>
                    </button>
                  </div>
                  {product.stock > 0 && inCartQty > 0 && (
                    <p className="text-xs text-[#2D6A4F] font-medium">
                      You have {inCartQty} in your cart; up to {maxAddable} more can be added.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Fair Price Comparison & AI Recommendation Panel */}
            {pc && (
              <section className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-8 shadow-xs space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                      <Scale className="w-4 h-4" />
                      <span>Fair Price Comparison</span>
                    </div>
                    <h2 className="font-display font-bold text-2xl text-[#143627]">
                      Transparent Market Benchmark &amp; Farmer Comparison
                    </h2>
                  </div>
                  <span className="text-xs text-[#526B5D] bg-[#F6FAF7] px-3 py-1.5 rounded-xl border border-[#DCE8E0]">
                    Source: {pc.referenceSource} • Updated{' '}
                    {new Date(pc.referenceUpdatedAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-4 rounded-2xl bg-[#EDF5F0] border border-[#B7E4C7]">
                        <p className="text-xs font-semibold text-[#2D6A4F]">Farmer Selling Price</p>
                        <p className="font-display font-extrabold text-2xl text-[#143627] mt-1">
                          ${pc.farmerPrice.toFixed(2)}
                        </p>
                        <p className="text-[11px] text-[#4B6356]">per {product.unit}</p>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                        <p className="text-xs font-semibold text-[#526B5D]">Reference Market Price</p>
                        <p className="font-display font-extrabold text-2xl text-[#143627] mt-1">
                          ${pc.referencePrice.toFixed(2)}
                        </p>
                        <p className="text-[11px] text-[#5B7265]">Benchmark ({pc.referenceUnit})</p>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#143627] text-white">
                        <p className="text-xs font-semibold text-[#95D5B2]">Price Difference</p>
                        <p className="font-display font-extrabold text-2xl mt-1">
                          {pc.priceDifference <= 0 ? '-' : '+'}$
                          {Math.abs(pc.priceDifference).toFixed(2)}
                        </p>
                        <p className="text-[11px] text-[#D8F3DC]">
                          {Math.abs(pc.priceDifferencePct)}%{' '}
                          {pc.priceDifference <= 0 ? 'below' : 'above'} reference
                        </p>
                      </div>
                    </div>

                    <ReferencePriceChart
                      historicalPrices={pc.historicalPrices}
                      title="Historical Reference vs. Direct Farm Price"
                    />
                  </div>

                  <div className="lg:col-span-5 space-y-4">
                    {/* AI Price Recommendation Card */}
                    {ai && (
                      <div className="p-5 rounded-2xl bg-[#EDF5F0] border border-[#B7E4C7] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332]">
                            <Sparkles className="w-4 h-4" />
                            AI-Generated Fair Price Estimate
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#1B4332]">
                            {ai.pricePosition}
                          </span>
                        </div>
                        <p className="font-display font-extrabold text-xl text-[#143627]">
                          Suggested Range: ${ai.suggestedMinPrice.toFixed(2)} – $
                          {ai.suggestedMaxPrice.toFixed(2)}
                        </p>
                        <p className="text-xs text-[#2D4237] leading-relaxed">
                          {ai.explanation}
                        </p>
                        <p className="text-[10px] text-[#526B5D] pt-1 border-t border-[#C7DFD0]">
                          Engine: {ai.engine} • Estimates are advisory only, not official market rates.
                        </p>
                      </div>
                    )}

                    {/* Compare Across Farmers */}
                    {pc.peerFarmerPrices?.length > 0 && (
                      <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                        <h4 className="font-display font-bold text-sm text-[#143627] mb-3">
                          Compare Across {product.categoryName} Farmers
                        </h4>
                        <div className="space-y-2">
                          {pc.peerFarmerPrices.map((peer) => (
                            <Link
                              key={peer.productId}
                              to={`/products/${peer.productId}`}
                              className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs transition-colors ${
                                peer.isCurrent
                                  ? 'bg-white border-[#1B4332] font-bold'
                                  : 'bg-white/70 border-[#DCE8E0] hover:border-[#2D6A4F]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-[#143627] truncate">{peer.productName}</p>
                                <p className="text-[11px] text-[#526B5D] truncate">
                                  {peer.farmerName} • {peer.location}
                                </p>
                              </div>
                              <span className="text-[#1B4332] font-bold shrink-0">
                                ${peer.price.toFixed(2)} / {peer.unit}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Customer Ratings & Reviews + Submit Review */}
            <section className="bg-white rounded-2xl border border-[#D9E5DD] p-6 sm:p-8 shadow-xs space-y-6">
              <h2 className="font-display font-bold text-2xl text-[#143627]">
                Customer Ratings &amp; Reviews ({product.reviews?.length || 0})
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3">
                  {!product.reviews || product.reviews.length === 0 ? (
                    <p className="text-sm text-[#526B5D] py-6">
                      No reviews yet for this harvest. Be the first verified shopper to leave feedback!
                    </p>
                  ) : (
                    product.reviews.map((r) => (
                      <div
                        key={r.id}
                        className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#143627]">{r.customerName}</span>
                            {r.verifiedPurchase && (
                              <span className="px-2 py-0.5 rounded-full bg-[#EDF5F0] border border-[#C7DFD0] text-[10px] font-bold text-[#1B4332]">
                                Verified Purchase
                              </span>
                            )}
                            <span className="text-[11px] text-[#526B5D]">
                              {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs font-bold">
                            <span className="inline-flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 fill-[#E9A825] text-[#E9A825]" />
                              Product {r.rating}/5
                            </span>
                            <span className="text-[#526B5D] font-semibold">
                              • Farmer {r.farmerRating ?? r.rating}/5
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-[#4B6356]">&ldquo;{r.comment}&rdquo;</p>
                        {r.farmerReply && (
                          <p className="text-xs text-[#1B4332] bg-white p-2.5 rounded-xl border border-[#C7DFD0]">
                            <strong>Farmer Reply:</strong> {r.farmerReply}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="lg:col-span-5">
                  <div className="p-5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] space-y-3">
                    <h3 className="font-display font-bold text-base text-[#143627]">
                      Leave a Customer Review
                    </h3>
                    {user ? (
                      <form onSubmit={handleReviewSubmit} className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#2D4237] w-24">Product Rating:</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewRating(star)}
                              className="cursor-pointer"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= reviewRating
                                    ? 'fill-[#E9A825] text-[#E9A825]'
                                    : 'text-[#B7C9BF]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#2D4237] w-24">Farmer Rating:</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setFarmerRating(star)}
                              className="cursor-pointer"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= farmerRating
                                    ? 'fill-[#2D6A4F] text-[#2D6A4F]'
                                    : 'text-[#B7C9BF]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={3}
                          required
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share freshness, taste, and packaging feedback..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE8E0] text-sm"
                        />
                        <button
                          type="submit"
                          disabled={reviewBusy}
                          className="px-5 py-2.5 rounded-xl bg-[#1B4332] text-white text-xs font-bold cursor-pointer"
                        >
                          {reviewBusy ? 'Submitting...' : 'Submit Review'}
                        </button>
                      </form>
                    ) : (
                      <p className="text-xs text-[#526B5D]">
                        <Link to="/login/customer" className="font-bold text-[#1B4332] underline">
                          Sign in
                        </Link>{' '}
                        to post a verified customer review.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Similar Product Recommendations */}
            {product.similarProducts?.length > 0 && (
              <section className="space-y-5">
                <h2 className="font-display font-bold text-2xl text-[#143627]">
                  Similar {product.categoryName} Recommendations
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {product.similarProducts.map((sim) => (
                    <ProductCard
                      key={sim.id}
                      product={sim}
                      cartQuantity={cartMap[sim.id] || 0}
                      wishlisted={isWishlisted(sim.id)}
                      onToggleWishlist={toggleWishlist}
                      onAddToCart={(p) => addToCart(p, 1)}
                      onUpdateQty={updateCartQty}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* View Farmer Profile Modal */}
      {farmerModalOpen && product?.farmerProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B2218]/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Farmer Profile"
          onClick={() => setFarmerModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-xl border border-[#D9E5DD] max-h-[90vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={product.farmerProfile.avatarUrl}
                  alt={product.farmerProfile.name}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-[#74C69D]"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display font-bold text-xl text-[#143627]">
                      {product.farmerProfile.name}
                    </h3>
                    {product.farmerProfile.verified && (
                      <BadgeCheck className="w-5 h-5 text-[#1B4332]" />
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#2D6A4F]">
                    {product.farmerProfile.farmName}
                  </p>
                  <p className="text-xs text-[#526B5D]">
                    {product.farmerProfile.location} • {product.farmerProfile.yearsFarming} yrs farming •{' '}
                    Verified Ledger Settlement
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFarmerModalOpen(false)}
                className="p-2 rounded-xl hover:bg-[#F6FAF7] text-[#4B6356] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#4B6356] leading-relaxed">
              {product.farmerProfile.story}
            </p>

            {product.farmerProfile.badges?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.farmerProfile.badges.map((b) => (
                  <span
                    key={b}
                    className="px-3 py-1 rounded-full bg-[#EDF5F0] text-[#1B4332] text-xs font-bold"
                  >
                    {b}
                  </span>
                ))}
              </div>
            )}

            {product.farmerOtherProducts?.length > 0 && (
              <div className="pt-3 border-t border-[#E5EFE8]">
                <h4 className="font-display font-bold text-sm text-[#143627] mb-3">
                  More Fresh Harvests From {product.farmerProfile.farmName}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {product.farmerOtherProducts.map((item) => (
                    <Link
                      key={item.id}
                      to={`/products/${item.id}`}
                      onClick={() => setFarmerModalOpen(false)}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] hover:border-[#1B4332]"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-12 h-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#143627] truncate">{item.name}</p>
                        <p className="text-xs text-[#1B4332] font-semibold">
                          ${item.price.toFixed(2)} / {item.unit}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <FooterSection onSelectCategory={() => {}} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cart}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeFromCart}
        onClearCart={clearCart}
        onOrderSuccess={fetchDetail}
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
