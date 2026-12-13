import express from 'express';
import multer from 'multer';
import { getAiPriceRecommendation } from '../aiClient.js';
import { ALLOWED_AGRICULTURAL_CATEGORIES, normalizeMobile } from '../auth.js';
import { isCloudinaryConfigured, uploadBufferToCloudinary } from '../cloudinary.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { calculateOrderLedgerBreakdown, computeVerifiedLedgerSummary } from '../payoutLedger.js';
import {
  Category,
  Complaint,
  Farmer,
  FarmerProfile,
  GroupBuy,
  HarvestSchedule,
  MarketReferencePrice,
  Notification,
  Order,
  PaymentIntent,
  Product,
  Review,
  StockHistory,
  User,
} from '../models.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 5,
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
    }
    return cb(null, true);
  },
});

const ALLOWED_FARMING_METHODS = [
  'Organic',
  'Regenerative',
  'Natural / Zero-Pesticide',
  'IPM Certified',
  'Pasture-Raised / Grass-Fed',
  'Traditional Heritage',
];

const ALLOWED_AVAILABILITY = ['available', 'out_of_stock', 'paused', 'draft'];

const ORDER_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'completed',
];

const ALLOWED_ORDER_TRANSITIONS = {
  pending: ['accepted', 'rejected'],
  accepted: ['preparing', 'rejected'],
  preparing: ['ready_for_pickup'],
  ready_for_pickup: ['out_for_delivery', 'completed'],
  out_for_delivery: ['completed'],
  rejected: [],
  completed: [],
};

async function resolveFarmerContext(user) {
  const profile = await FarmerProfile.findOne({ userId: user._id }).lean();
  if (profile?.farmerId) {
    const farmer = await Farmer.findById(profile.farmerId).lean();
    return { profile, farmer };
  }
  if (user.role === 'admin') {
    const firstFarmer = await Farmer.findOne().sort({ createdAt: 1 }).lean();
    return { profile: null, farmer: firstFarmer };
  }
  return { profile: null, farmer: null };
}

function buildLastSixMonthsBuckets(orders, farmerIdStr) {
  const buckets = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    buckets.push({ key, label, revenue: 0, orders: 0, units: 0 });
  }

  const bucketMap = Object.fromEntries(buckets.map((b) => [b.key, b]));

  for (const order of orders) {
    const dt = new Date(order.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const bucket = bucketMap[key];
    if (!bucket) continue;

    const farmerItems = (order.items || []).filter(
      (item) => item.farmerId.toString() === farmerIdStr
    );
    if (farmerItems.length === 0) continue;

    const rev = farmerItems.reduce((s, it) => s + Number(it.farmerPayout || 0), 0);
    const units = farmerItems.reduce((s, it) => s + Number(it.quantity || 0), 0);
    bucket.revenue = Number((bucket.revenue + rev).toFixed(2));
    bucket.orders += 1;
    bucket.units += units;
  }

  return buckets;
}

router.get('/customer', requireAuth, requireRole('customer', 'admin'), async (req, res) => {
  const [orders, notifications] = await Promise.all([
    Order.find({
      $or: [{ userId: req.user._id }, { customerEmail: req.user.email }],
    })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean(),
    Notification.find({
      $or: [{ userId: req.user._id }, { customerEmail: req.user.email }],
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  const parsedOrders = orders.map((o) => ({
    id: o._id.toString(),
    orderCode: o.orderCode,
    deliveryAddress: o.deliveryAddress,
    customerMobile: o.customerMobile || '',
    items: o.items || [],
    subtotalAmount: o.subtotalAmount || o.totalAmount,
    deliveryFee: o.deliveryFee || 0,
    discountAmount: o.discountAmount || 0,
    totalAmount: o.totalAmount,
    farmerPayout: o.farmerPayout,
    paymentMethod: o.paymentMethod || 'cod',
    paymentStatus: o.paymentStatus || 'pending_cod',
    status: o.status,
    statusHistory: o.statusHistory || [],
    createdAt: o.createdAt,
  }));

  const totalSpent = parsedOrders
    .filter((o) => o.status !== 'rejected')
    .reduce((s, o) => s + o.totalAmount, 0);
  const totalFarmerSupport = parsedOrders
    .filter((o) => o.status !== 'rejected')
    .reduce((s, o) => s + o.farmerPayout, 0);

  res.json({
    profile: {
      name: req.user.name,
      email: req.user.email,
      mobileNumber: req.user.mobileNumber,
      address: req.user.address,
      mobileVerified: Boolean(req.user.mobileVerified),
    },
    stats: {
      orderCount: parsedOrders.length,
      totalSpent: Number(totalSpent.toFixed(2)),
      totalFarmerSupport: Number(totalFarmerSupport.toFixed(2)),
    },
    orders: parsedOrders,
    notifications: notifications.map((n) => ({
      id: n._id.toString(),
      title: n.title,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt,
    })),
  });
});

router.get('/farmer', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { profile, farmer } = await resolveFarmerContext(req.user);

  if (!farmer) {
    return res.status(404).json({ error: 'Farmer profile not found.' });
  }

  const farmerId = farmer._id;
  const farmerIdStr = farmerId.toString();

  const [products, orders, harvests, reviews, notifications, stockHistory, references, peerProducts] =
    await Promise.all([
      Product.find({ farmerId }).sort({ createdAt: -1 }).lean(),
      Order.find({ 'items.farmerId': farmerId }).sort({ createdAt: -1 }).lean(),
      HarvestSchedule.find({ farmerId }).sort({ harvestDate: 1 }).lean(),
      Review.find({ farmerId }).sort({ createdAt: -1 }).lean(),
      Notification.find({ farmerId }).sort({ createdAt: -1 }).limit(30).lean(),
      StockHistory.find({ farmerId }).sort({ createdAt: -1 }).limit(30).lean(),
      MarketReferencePrice.find().lean(),
      Product.find({ isActive: true, availabilityStatus: { $nin: ['paused', 'draft'] } })
        .populate('farmerId', 'name farmName location')
        .lean(),
    ]);

  const mappedProducts = products.map((p) => ({
    id: p._id.toString(),
    slug: p.slug,
    name: p.name,
    categorySlug: p.categorySlug,
    categoryName: p.categoryName,
    price: p.price,
    marketPrice: p.marketPrice,
    unit: p.unit,
    unitType: p.unitType || 'kg',
    stock: p.stock,
    reservedStock: p.reservedStock || 0,
    lowStockThreshold: p.lowStockThreshold ?? 10,
    isActive: p.isActive !== false,
    availabilityStatus:
      p.availabilityStatus || (p.stock === 0 ? 'out_of_stock' : p.isActive === false ? 'paused' : 'available'),
    soldCount: p.soldCount || 0,
    safetyStatus: p.safetyStatus || 'fresh_safe',
    rescueApprovedByFarmer: p.rescueApprovedByFarmer !== false,
    harvestDate: p.harvestDate || p.createdAt,
    harvestWindow: p.harvestWindow,
    freshnessInfo: p.freshnessInfo || 'Best enjoyed within 4–5 days of harvest',
    origin: p.origin,
    farmingMethod: p.farmingMethod || 'Organic',
    description: p.description,
    imageUrl: p.imageUrl,
    images: Array.isArray(p.images) && p.images.length > 0 ? p.images : [p.imageUrl],
    isRescue: Boolean(p.isRescue),
    rescueDiscountPct: p.rescueDiscountPct || 0,
    rescueReason: p.rescueReason || '',
    organic: Boolean(p.organic),
    rating: p.rating || 4.9,
    reviewsCount: p.reviewsCount || 0,
  }));

  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  let monthlyEarnings = 0;
  let totalEarnings = 0;
  let totalGrossSales = 0;
  let pendingOrdersCount = 0;

  const recentOrders = orders.map((order) => {
    const farmerItems = (order.items || []).filter(
      (item) => item.farmerId.toString() === farmerIdStr
    );
    const orderGross = farmerItems.reduce((s, it) => s + Number(it.lineTotal || 0), 0);
    const orderPayout = farmerItems.reduce((s, it) => s + Number(it.farmerPayout || 0), 0);
    const totalUnits = farmerItems.reduce((s, it) => s + Number(it.quantity || 0), 0);

    if (order.status !== 'rejected') {
      totalGrossSales += orderGross;
      totalEarnings += orderPayout;
      if (new Date(order.createdAt) >= currentMonthStart) {
        monthlyEarnings += orderPayout;
      }
    }
    if (order.status === 'pending') {
      pendingOrdersCount += 1;
    }

    return {
      id: order._id.toString(),
      orderCode: order.orderCode,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerMobile: order.customerMobile || '',
      deliveryAddress: order.deliveryAddress,
      items: farmerItems.map((it) => ({
        productId: it.productId.toString(),
        name: it.name,
        unit: it.unit || '1 kg',
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        lineTotal: it.lineTotal,
        farmerPayout: it.farmerPayout,
      })),
      totalUnits,
      grossAmount: Number(orderGross.toFixed(2)),
      farmerPayout: Number(orderPayout.toFixed(2)),
      paymentMethod: order.paymentMethod || 'cod',
      paymentStatus: order.paymentStatus || 'pending_cod',
      status: order.status,
      rejectionReason: order.rejectionReason || '',
      statusHistory: order.statusHistory || [],
      createdAt: order.createdAt,
    };
  });

  const activeProducts = mappedProducts.filter((p) => p.isActive);
  const availableStock = activeProducts.reduce((s, p) => s + p.stock, 0);
  const lowStockAlerts = mappedProducts.filter((p) => p.stock <= p.lowStockThreshold);

  const farmerOrders = await Order.find({
    'items.farmerId': farmerId,
    status: { $ne: 'rejected' },
  }).lean();

  const verifiedFarmerLedger = await computeVerifiedLedgerSummary(Order, {
    'items.farmerId': farmerId,
  });

  const topProducts = [...mappedProducts]
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 5)
    .map((p) => {
      const unitBreakdown = calculateOrderLedgerBreakdown(p.price, 'upi');
      return {
        id: p.id,
        name: p.name,
        categoryName: p.categoryName,
        imageUrl: p.imageUrl,
        unit: p.unit,
        price: p.price,
        soldCount: p.soldCount,
        estimatedRevenue: Number((p.soldCount * unitBreakdown.farmerPayout).toFixed(2)),
      };
    });

  const monthlySales = buildLastSixMonthsBuckets(orders, farmerIdStr);

  // Fair Price Analytics (calculated from live transactions + verified ledger rules)
  const fairSharePct =
    verifiedFarmerLedger.verifiedSharePct ??
    (mappedProducts.length > 0
      ? calculateOrderLedgerBreakdown(mappedProducts[0].price, 'upi').effectiveFarmerPct
      : null);
  const traditionalFarmerEarned = Number((totalGrossSales * 0.32).toFixed(2));
  const extraEarnedViaDirect = Number(Math.max(0, totalEarnings - traditionalFarmerEarned).toFixed(2));
  const avgDiscountToCustomers =
    mappedProducts.length > 0
      ? Math.round(
          mappedProducts.reduce(
            (sum, p) => sum + ((p.marketPrice - p.price) / p.marketPrice) * 100,
            0
          ) / mappedProducts.length
        )
      : 28;

  const categoryBreakdownMap = {};
  for (const p of mappedProducts) {
    if (!categoryBreakdownMap[p.categoryName]) {
      categoryBreakdownMap[p.categoryName] = { category: p.categoryName, products: 0, stock: 0, sold: 0 };
    }
    categoryBreakdownMap[p.categoryName].products += 1;
    categoryBreakdownMap[p.categoryName].stock += p.stock;
    categoryBreakdownMap[p.categoryName].sold += p.soldCount;
  }

  // Review stats
  const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const r of reviews) {
    const rounded = Math.min(5, Math.max(1, Math.round(r.rating)));
    ratingCounts[rounded] += 1;
  }
  const avgReviewRating =
    reviews.length > 0
      ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(2))
      : farmer.rating || 4.9;

  const refByCat = Object.fromEntries(references.map((r) => [r.categorySlug, r]));
  const productInsights = await Promise.all(
    mappedProducts.map(async (p) => {
      const ref = refByCat[p.categorySlug];
      const refPrice = ref?.referencePrice || p.marketPrice;
      const ai = await getAiPriceRecommendation({
        productName: p.name,
        categorySlug: p.categorySlug,
        location: p.origin || farmer.location,
        farmerPrice: p.price,
        referenceMarketPrice: refPrice,
        historicalPrices: ref?.historicalPrices || [],
        availableStock: p.stock,
        soldCount: p.soldCount || 0,
    safetyStatus: p.safetyStatus || 'fresh_safe',
    rescueApprovedByFarmer: p.rescueApprovedByFarmer !== false,
        seasonalFactor: ref?.seasonalFactor || 1.0,
      });

      const peerPrices = peerProducts
        .filter((peer) => peer.categorySlug === p.categorySlug)
        .map((peer) => ({
          productId: peer._id.toString(),
          productName: peer.name,
          farmerName: peer.farmerId?.name || 'Partner Farmer',
          farmName: peer.farmerId?.farmName || 'Partner Farm',
          location: peer.farmerId?.location || peer.origin,
          price: peer.price,
          unit: peer.unit,
          isSelf: peer._id.toString() === p.id,
        }));

      return {
        productId: p.id,
        productName: p.name,
        categoryName: p.categoryName,
        unit: p.unit,
        farmerPrice: p.price,
        referencePrice: refPrice,
        referenceSource: ref?.source || 'Estimated Retail Comparison',
        referenceUpdatedAt: ref?.referenceUpdatedAt || new Date(),
        priceDifference: Number((p.price - refPrice).toFixed(2)),
        priceDifferencePct: Number((((p.price - refPrice) / refPrice) * 100).toFixed(1)),
        trend: ref?.trend || 'stable',
        trendPct: ref?.trendPct || 0,
        historicalPrices: ref?.historicalPrices || [],
        peerPrices,
        aiRecommendation: ai,
      };
    })
  );

  res.json({
    farmer: {
      id: farmerIdStr,
      name: farmer.name,
      farmName: farmer.farmName,
      location: farmer.location,
      region: farmer.region,
      specialty: farmer.specialty,
      yearsFarming: farmer.yearsFarming,
      story: farmer.story,
      avatarUrl: farmer.avatarUrl,
      verified: Boolean(farmer.verified),
      rating: farmer.rating,
      fairSharePct,
      badges: farmer.badges || [],
      verifiedLedger: verifiedFarmerLedger,
    },
    profile: {
      fullName: req.user.name,
      email: req.user.email,
      mobileNumber: req.user.mobileNumber,
      address: req.user.address,
      farmName: profile?.farmName || farmer.farmName,
      farmLocation: profile?.farmLocation || farmer.location,
      farmingExperience: profile?.farmingExperience ?? farmer.yearsFarming,
      productCategories: profile?.productCategories || ['Vegetables'],
      verificationStatus: profile?.verificationStatus || (farmer.verified ? 'verified' : 'pending'),
    },
    overview: {
      totalProducts: mappedProducts.length,
      activeProducts: activeProducts.length,
      totalOrders: recentOrders.length,
      pendingOrders: pendingOrdersCount,
      monthlyEarnings: Number(monthlyEarnings.toFixed(2)),
      totalEarnings: Number(totalEarnings.toFixed(2)),
      availableStock,
      reservedStock: mappedProducts.reduce((s, p) => s + (p.reservedStock || 0), 0),
      totalSold: mappedProducts.reduce((s, p) => s + (p.soldCount || 0), 0),
    },
    verifiedLedger: verifiedFarmerLedger,
    monthlySales,
    recentOrders,
    products: mappedProducts,
    topProducts,
    lowStockAlerts,
    stockHistory: stockHistory.map((sh) => ({
      id: sh._id.toString(),
      productName: sh.productName,
      previousStock: sh.previousStock,
      newStock: sh.newStock,
      change: sh.change,
      reason: sh.reason,
      orderCode: sh.orderCode,
      createdAt: sh.createdAt,
    })),
    upcomingHarvests: harvests.map((h) => ({
      id: h._id.toString(),
      cropName: h.cropName,
      categorySlug: h.categorySlug,
      plotName: h.plotName,
      harvestDate: h.harvestDate,
      actualHarvestDate: h.actualHarvestDate || null,
      expectedYieldKg: h.expectedYieldKg,
      preBookingEnabled: h.preBookingEnabled !== false,
      preBookedKg: h.preBookedKg || 0,
      unitPrice: h.unitPrice || 3.5,
      status: h.status,
      notes: h.notes,
    })),
    reviews: reviews.map((r) => ({
      id: r._id.toString(),
      productId: r.productId.toString(),
      productName: r.productName,
      customerName: r.customerName,
      rating: r.rating,
      comment: r.comment,
      farmerReply: r.farmerReply,
      repliedAt: r.repliedAt,
      verifiedPurchase: r.verifiedPurchase,
      createdAt: r.createdAt,
    })),
    reviewStats: {
      average: avgReviewRating,
      total: reviews.length,
      distribution: ratingCounts,
    },
    notifications: notifications.map((n) => ({
      id: n._id.toString(),
      type: n.type,
      title: n.title,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt,
    })),
    unreadNotificationsCount: notifications.filter((n) => !n.isRead).length,
    fairPriceAnalytics: {
      fairSharePct,
      totalGrossSales: Number(totalGrossSales.toFixed(2)),
      directFarmerEarned: Number(totalEarnings.toFixed(2)),
      traditionalFarmerEarned,
      extraEarnedViaDirect,
      avgDiscountToCustomers,
      categoryBreakdown: Object.values(categoryBreakdownMap),
      productInsights,
    },
  });
});

router.get('/farmer/upload-config', requireAuth, requireRole('farmer', 'admin'), (_req, res) => {
  res.json({
    cloudinaryConfigured: isCloudinaryConfigured(),
    maxFiles: 5,
    maxSizeMb: 5,
  });
});

router.post(
  '/farmer/upload-images',
  requireAuth,
  requireRole('farmer', 'admin'),
  (req, res, next) => {
    upload.array('images', 5)(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'Image upload failed validation.' });
      }
      return next();
    });
  },
  async (req, res) => {
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({
        error:
          'Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.',
      });
    }

    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ error: 'Please select at least one image file to upload.' });
    }

    try {
      const urls = await Promise.all(
        files.map((file) => uploadBufferToCloudinary(file.buffer))
      );
      return res.status(201).json({
        ok: true,
        provider: 'cloudinary',
        urls,
      });
    } catch {
      return res.status(502).json({
        error: 'Cloudinary image upload failed. Please check credentials and try again.',
      });
    }
  }
);

function normalizeProductPayload(body, farmer, category) {
  const cleanName = String(body.name || '').trim();
  const cleanPrice = Number(body.price);
  const cleanMarketPrice = body.marketPrice ? Number(body.marketPrice) : Number((cleanPrice * 1.35).toFixed(2));
  const cleanUnitType = String(body.unitType || 'kg').trim();
  const cleanUnit = String(body.unit || '').trim();
  const cleanStock = Number(body.stock);
  const cleanThreshold = Math.max(1, Math.floor(Number(body.lowStockThreshold) || 10));
  const cleanDescription = String(body.description || '').trim();
  const cleanFreshness = String(body.freshnessInfo || '').trim();
  const cleanLocation = String(body.farmLocation || body.origin || farmer.location || '').trim();
  const cleanMethod = String(body.farmingMethod || '').trim();
  const cleanStatus = String(body.availabilityStatus || (body.isActive === false ? 'paused' : 'available')).trim();
  const parsedHarvestDate = body.harvestDate ? new Date(body.harvestDate) : null;

  const rawImages = Array.isArray(body.images)
    ? body.images.map((u) => String(u || '').trim()).filter(Boolean)
    : body.imageUrl
      ? [String(body.imageUrl).trim()]
      : [];

  const errors = [];
  if (cleanName.length < 2) errors.push('Product name must be at least 2 characters.');
  if (!category) errors.push('Valid product category is required.');
  if (cleanDescription.length < 10) errors.push('Product description must be at least 10 characters.');
  if (!Number.isFinite(cleanPrice) || cleanPrice <= 0) errors.push('Price must be greater than zero.');
  if (!cleanUnit) errors.push('Selling unit (e.g., per kg, per bunch, per piece) is required.');
  if (!Number.isInteger(cleanStock) || cleanStock < 0) {
    errors.push('Available stock quantity must be a whole number (0 or greater).');
  }
  if (!parsedHarvestDate || Number.isNaN(parsedHarvestDate.getTime())) {
    errors.push('A valid harvest date is required.');
  }
  if (cleanFreshness.length < 4) errors.push('Expected freshness information is required.');
  if (cleanLocation.length < 2) errors.push('Farm location is required.');
  if (!ALLOWED_FARMING_METHODS.includes(cleanMethod)) {
    errors.push('Please select a valid farming method.');
  }
  if (!ALLOWED_AVAILABILITY.includes(cleanStatus)) {
    errors.push('Invalid product availability status.');
  }
  if (rawImages.length === 0) {
    errors.push('At least one product image is required.');
  }

  return {
    errors,
    data: {
      name: cleanName,
      categorySlug: category?.slug,
      categoryName: category?.name,
      price: Number(cleanPrice.toFixed(2)),
      marketPrice: Number(cleanMarketPrice.toFixed(2)),
      unit: cleanUnit,
      unitType: cleanUnitType,
      stock: cleanStock,
      lowStockThreshold: cleanThreshold,
      description: cleanDescription,
      harvestDate: parsedHarvestDate,
      harvestWindow:
        String(body.harvestWindow || '').trim() ||
        (parsedHarvestDate ? `Harvested ${parsedHarvestDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : 'Harvested Fresh Today'),
      freshnessInfo: cleanFreshness,
      origin: cleanLocation,
      farmingMethod: cleanMethod,
      availabilityStatus: cleanStock === 0 && cleanStatus === 'available' ? 'out_of_stock' : cleanStatus,
      isActive: cleanStatus === 'available' && cleanStock >= 0 && body.safetyStatus !== 'spoiled_withdrawn',
      imageUrl: rawImages[0],
      images: rawImages,
      safetyStatus: ['fresh_safe', 'inspecting', 'spoiled_withdrawn'].includes(body.safetyStatus)
        ? body.safetyStatus
        : 'fresh_safe',
      isRescue: Boolean(body.isRescue) && body.safetyStatus !== 'spoiled_withdrawn',
      rescueApprovedByFarmer: body.rescueApprovedByFarmer !== undefined ? Boolean(body.rescueApprovedByFarmer) : true,
      rescueDiscountPct: body.isRescue
        ? Math.min(80, Math.max(5, Number(body.rescueDiscountPct) || 40))
        : 0,
      rescueReason: body.isRescue ? String(body.rescueReason || 'Direct Farm Surplus') : null,
      rescueExpiresHours: body.isRescue ? 14 : null,
      rescueExpiresAt: body.isRescue
        ? body.rescueExpiresAt
          ? new Date(body.rescueExpiresAt)
          : new Date(Date.now() + 24 * 60 * 60 * 1000)
        : null,
      organic: cleanMethod.toLowerCase().includes('organic') || Boolean(body.organic),
    },
  };
}

router.post('/farmer/products', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { farmer } = await resolveFarmerContext(req.user);
  if (!farmer) {
    return res.status(400).json({ error: 'Farmer profile is not linked.' });
  }

  const cleanCategory = String(req.body?.categorySlug || '').trim().toLowerCase();
  const category = await Category.findOne({ slug: cleanCategory }).lean();

  const { errors, data } = normalizeProductPayload(req.body || {}, farmer, category);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors[0], errors });
  }

  const slug = `${data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
  const created = await Product.create({
    slug,
    farmerId: farmer._id,
    isFeatured: true,
    ...data,
  });

  if (created.stock <= created.lowStockThreshold) {
    await Notification.create({
      farmerId: farmer._id,
      type: 'low_stock',
      title: `Low Stock Alert: ${created.name}`,
      message: `Listed with ${created.stock} units remaining (threshold: ${created.lowStockThreshold}).`,
    });
  }

  return res.status(201).json({
    ok: true,
    productId: created._id.toString(),
    message: 'Harvest listing published to MongoDB.',
  });
});

router.patch('/farmer/products/:id', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { farmer } = await resolveFarmerContext(req.user);
  if (!farmer) {
    return res.status(400).json({ error: 'Farmer profile is not linked.' });
  }

  const product = await Product.findOne({ _id: req.params.id, farmerId: farmer._id });
  if (!product) {
    return res.status(404).json({ error: 'Product not found for this farm.' });
  }

  const previousStock = product.stock;

  // Full update when editing full form, or partial quick update (stock/status/rescue toggle)
  const isFullEdit = req.body?.fullUpdate === true;
  if (isFullEdit) {
    const cleanCategory = String(req.body?.categorySlug || product.categorySlug).trim().toLowerCase();
    const category = await Category.findOne({ slug: cleanCategory }).lean();
    const { errors, data } = normalizeProductPayload(req.body, farmer, category);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], errors });
    }
    Object.assign(product, data);
  } else {
    const {
      name,
      price,
      marketPrice,
      unit,
      stock,
      lowStockThreshold,
      isActive,
      availabilityStatus,
      isRescue,
      rescueDiscountPct,
      harvestWindow,
      description,
    } = req.body || {};

    if (name !== undefined) product.name = String(name).trim() || product.name;
    if (price !== undefined && Number(price) > 0) product.price = Number(Number(price).toFixed(2));
    if (marketPrice !== undefined && Number(marketPrice) > 0) {
      product.marketPrice = Number(Number(marketPrice).toFixed(2));
    }
    if (unit !== undefined) product.unit = String(unit).trim() || product.unit;
    if (stock !== undefined) {
      product.stock = Math.max(0, Math.floor(Number(stock)));
      if (product.stock === 0 && product.availabilityStatus === 'available') {
        product.availabilityStatus = 'out_of_stock';
      } else if (product.stock > 0 && product.availabilityStatus === 'out_of_stock') {
        product.availabilityStatus = 'available';
      }
    }
    if (lowStockThreshold !== undefined) {
      product.lowStockThreshold = Math.max(1, Math.floor(Number(lowStockThreshold)));
    }
    if (availabilityStatus !== undefined && ALLOWED_AVAILABILITY.includes(availabilityStatus)) {
      product.availabilityStatus = availabilityStatus;
      product.isActive = availabilityStatus === 'available';
    } else if (isActive !== undefined) {
      product.isActive = Boolean(isActive);
      product.availabilityStatus = product.isActive
        ? product.stock > 0
          ? 'available'
          : 'out_of_stock'
        : 'paused';
    }
    if (isRescue !== undefined) {
      product.isRescue = Boolean(isRescue);
      product.rescueDiscountPct = product.isRescue
        ? Number(rescueDiscountPct ?? (product.rescueDiscountPct || 40))
        : 0;
      product.rescueExpiresAt = product.isRescue
        ? req.body?.rescueExpiresAt
          ? new Date(req.body.rescueExpiresAt)
          : product.rescueExpiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000)
        : null;
      if (product.isRescue) {
        await Notification.create({
          targetRole: 'customer',
          type: 'discount',
          title: `Smart Food Rescue Drop: ${product.name}`,
          message: `Save ${product.rescueDiscountPct}% on fresh ${product.name} ($${product.price.toFixed(2)}/${product.unit}) before offer expires!`,
        });
      }
    }
    if (harvestWindow !== undefined) product.harvestWindow = String(harvestWindow).trim();
    if (description !== undefined) product.description = String(description).trim();
  }

  await product.save();

  if (product.stock !== previousStock) {
    await StockHistory.create({
      productId: product._id,
      farmerId: farmer._id,
      productName: product.name,
      previousStock,
      newStock: product.stock,
      change: product.stock - previousStock,
      reason: req.body?.stockReason || 'Manual farmer stock update',
    });
  }

  return res.json({ ok: true, message: 'Product updated in MongoDB.' });
});

router.delete('/farmer/products/:id', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { farmer } = await resolveFarmerContext(req.user);
  if (!farmer) {
    return res.status(400).json({ error: 'Farmer profile is not linked.' });
  }

  const deleted = await Product.findOneAndDelete({ _id: req.params.id, farmerId: farmer._id });
  if (!deleted) {
    return res.status(404).json({ error: 'Product not found for this farm.' });
  }

  return res.json({ ok: true, message: 'Product removed from catalog.' });
});

router.patch('/farmer/orders/:orderId/status', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { farmer } = await resolveFarmerContext(req.user);
  if (!farmer) {
    return res.status(400).json({ error: 'Farmer profile is not linked.' });
  }

  const nextStatus = String(req.body?.status || '').toLowerCase();
  const rejectionReason = String(req.body?.reason || '').trim();
  if (!ORDER_STATUSES.includes(nextStatus)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }

  const order = await Order.findOne({
    _id: req.params.orderId,
    'items.farmerId': farmer._id,
  });

  if (!order) {
    return res.status(404).json({ error: 'Order not found for your farm.' });
  }

  const allowedNext = ALLOWED_ORDER_TRANSITIONS[order.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    return res.status(400).json({
      error: `Cannot transition order from "${order.status}" to "${nextStatus}".`,
    });
  }

  // Stock & Payment adjustments on rejection or completion
  const farmerItems = order.items.filter(
    (it) => it.farmerId.toString() === farmer._id.toString()
  );

  if (nextStatus === 'rejected') {
    for (const item of farmerItems) {
      const prod = await Product.findById(item.productId);
      if (prod) {
        const prev = prod.stock;
        prod.stock += item.quantity;
        prod.reservedStock = Math.max(0, (prod.reservedStock || 0) - item.quantity);
        prod.soldCount = Math.max(0, (prod.soldCount || 0) - item.quantity);
        if (prod.stock > 0 && prod.availabilityStatus === 'out_of_stock') {
          prod.availabilityStatus = 'available';
        }
        await prod.save();
        await StockHistory.create({
          productId: prod._id,
          farmerId: farmer._id,
          productName: prod.name,
          previousStock: prev,
          newStock: prod.stock,
          change: item.quantity,
          reason: 'Order rejected — stock restored',
          orderCode: order.orderCode,
        });
      }
    }
    if (order.paymentStatus === 'paid') {
      order.paymentStatus = 'refunded';
    }
    order.rejectionReason = rejectionReason || 'Unavailable from farm harvest';
  } else if (nextStatus === 'completed') {
    for (const item of farmerItems) {
      await Product.updateOne(
        { _id: item.productId },
        { $inc: { reservedStock: -Math.min(item.quantity, 9999) } }
      );
      await Product.updateOne(
        { _id: item.productId, reservedStock: { $lt: 0 } },
        { $set: { reservedStock: 0 } }
      );
    }
    if (order.paymentMethod === 'cod' && order.paymentStatus === 'pending_cod') {
      order.paymentStatus = 'paid';
    }
  }

  const statusLabels = {
    accepted: `${farmer.farmName} accepted your order.`,
    rejected: `${farmer.farmName} declined this order${order.rejectionReason ? `: ${order.rejectionReason}` : '.'}`,
    preparing: `${farmer.farmName} is harvesting and packing your produce.`,
    ready_for_pickup: `Your produce from ${farmer.farmName} is packed and ready for pickup/dispatch.`,
    completed: `Order completed and delivered! Thank you for supporting ${farmer.farmName}.`,
  };

  order.status = nextStatus;
  order.statusHistory.push({
    status: nextStatus,
    message: statusLabels[nextStatus] || `Order updated to ${nextStatus}`,
    updatedAt: new Date(),
  });
  await order.save();

  // Notify Customer of status update
  await Notification.create({
    userId: order.userId || null,
    customerEmail: order.customerEmail,
    type: 'order',
    title: `Order ${order.orderCode}: ${nextStatus.replaceAll('_', ' ')}`,
    message: statusLabels[nextStatus] || `Order status updated to ${nextStatus}.`,
  });

  return res.json({
    ok: true,
    status: order.status,
    paymentStatus: order.paymentStatus,
    statusHistory: order.statusHistory,
  });
});

router.post('/farmer/harvests', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { farmer } = await resolveFarmerContext(req.user);
  if (!farmer) {
    return res.status(400).json({ error: 'Farmer profile is not linked.' });
  }

  const {
    cropName,
    categorySlug = 'vegetables',
    plotName = 'Main Plot',
    harvestDate,
    expectedYieldKg,
    preBookingEnabled = true,
    unitPrice = 3.5,
    notes = '',
  } = req.body || {};

  if (!cropName || !harvestDate || !expectedYieldKg) {
    return res.status(400).json({ error: 'Crop name, harvest date, and expected yield are required.' });
  }

  const created = await HarvestSchedule.create({
    farmerId: farmer._id,
    cropName: String(cropName).trim(),
    categorySlug: String(categorySlug).toLowerCase(),
    plotName: String(plotName).trim(),
    harvestDate: new Date(harvestDate),
    expectedYieldKg: Math.max(1, Number(expectedYieldKg)),
    preBookingEnabled: Boolean(preBookingEnabled),
    unitPrice: Math.max(0.5, Number(unitPrice) || 3.5),
    status: 'scheduled',
    notes: String(notes).trim(),
  });

  await Notification.create({
    farmerId: farmer._id,
    type: 'harvest',
    title: `Harvest Scheduled: ${created.cropName}`,
    message: `${created.expectedYieldKg} kg expected at ${created.plotName} on ${created.harvestDate.toDateString()}.`,
  });

  return res.status(201).json({ ok: true, id: created._id.toString() });
});

router.patch('/farmer/harvests/:id', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { farmer } = await resolveFarmerContext(req.user);
  if (!farmer) {
    return res.status(400).json({ error: 'Farmer profile is not linked.' });
  }

  const status = String(req.body?.status || '');
  if (!['scheduled', 'ready', 'harvested'].includes(status)) {
    return res.status(400).json({ error: 'Invalid harvest status.' });
  }

  const updateFields = { status };
  if (status === 'harvested') {
    updateFields.actualHarvestDate = req.body?.actualHarvestDate
      ? new Date(req.body.actualHarvestDate)
      : new Date();
  }

  const doc = await HarvestSchedule.findOneAndUpdate(
    { _id: req.params.id, farmerId: farmer._id },
    { $set: updateFields },
    { new: true }
  );

  if (!doc) {
    return res.status(404).json({ error: 'Harvest schedule entry not found.' });
  }

  return res.json({
    ok: true,
    status: doc.status,
    actualHarvestDate: doc.actualHarvestDate,
  });
});

router.post('/farmer/reviews/:id/reply', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { farmer } = await resolveFarmerContext(req.user);
  if (!farmer) {
    return res.status(400).json({ error: 'Farmer profile is not linked.' });
  }

  const reply = String(req.body?.reply || '').trim();
  if (!reply) {
    return res.status(400).json({ error: 'Reply message cannot be empty.' });
  }

  const review = await Review.findOneAndUpdate(
    { _id: req.params.id, farmerId: farmer._id },
    { $set: { farmerReply: reply, repliedAt: new Date() } },
    { new: true }
  );

  if (!review) {
    return res.status(404).json({ error: 'Review not found.' });
  }

  return res.json({ ok: true, farmerReply: review.farmerReply });
});

router.patch('/farmer/notifications/read', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { farmer } = await resolveFarmerContext(req.user);
  if (!farmer) {
    return res.status(400).json({ error: 'Farmer profile is not linked.' });
  }

  const { notificationId } = req.body || {};
  if (notificationId) {
    await Notification.updateOne(
      { _id: notificationId, farmerId: farmer._id },
      { $set: { isRead: true } }
    );
  } else {
    await Notification.updateMany({ farmerId: farmer._id }, { $set: { isRead: true } });
  }

  return res.json({ ok: true });
});

router.patch('/farmer/profile', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { profile, farmer } = await resolveFarmerContext(req.user);
  if (!farmer) {
    return res.status(400).json({ error: 'Farmer profile is not linked.' });
  }

  const {
    fullName,
    mobileNumber,
    address,
    farmName,
    farmLocation,
    farmingExperience,
    productCategories,
    story,
  } = req.body || {};

  if (fullName && String(fullName).trim().length >= 2) {
    await User.updateOne({ _id: req.user._id }, { $set: { name: String(fullName).trim() } });
    farmer.name = String(fullName).trim();
  }
  if (mobileNumber) {
    const cleanMobile = normalizeMobile(mobileNumber);
    const conflict = await User.findOne({
      mobileNumber: cleanMobile,
      _id: { $ne: req.user._id },
    }).lean();
    if (conflict) {
      return res.status(409).json({ error: 'Mobile number is already in use by another account.' });
    }
    await User.updateOne({ _id: req.user._id }, { $set: { mobileNumber: cleanMobile } });
  }
  if (address !== undefined) {
    await User.updateOne({ _id: req.user._id }, { $set: { address: String(address).trim() } });
  }
  const farmerUpdates = {};
  if (fullName && String(fullName).trim().length >= 2) {
    farmerUpdates.name = String(fullName).trim();
  }
  if (farmName) farmerUpdates.farmName = String(farmName).trim();
  if (farmLocation) farmerUpdates.location = String(farmLocation).trim();
  if (farmingExperience !== undefined) {
    farmerUpdates.yearsFarming = Math.max(0, Number(farmingExperience));
  }
  if (story !== undefined) farmerUpdates.story = String(story).trim();

  const validCategories = Array.isArray(productCategories)
    ? productCategories.filter((c) => ALLOWED_AGRICULTURAL_CATEGORIES.includes(c))
    : null;
  if (validCategories && validCategories.length > 0) {
    farmerUpdates.specialty = validCategories.join(', ');
  }

  if (Object.keys(farmerUpdates).length > 0) {
    await Farmer.updateOne({ _id: farmer._id }, { $set: farmerUpdates });
  }

  if (profile) {
    await FarmerProfile.updateOne(
      { _id: profile._id },
      {
        $set: {
          farmName: farmerUpdates.farmName || farmer.farmName,
          farmLocation: farmerUpdates.location || farmer.location,
          farmingExperience:
            farmerUpdates.yearsFarming !== undefined
              ? farmerUpdates.yearsFarming
              : farmer.yearsFarming,
          ...(validCategories && validCategories.length > 0
            ? { productCategories: validCategories }
            : {}),
        },
      }
    );
  }

  return res.json({ ok: true, message: 'Farm profile saved to MongoDB.' });
});

router.get('/admin', requireAuth, requireRole('admin'), async (_req, res) => {
  const [
    customers,
    farmers,
    products,
    orders,
    farmerProfiles,
    customerList,
    productList,
    orderList,
    paymentList,
    complaintList,
    notificationList,
    references,
    groupBuys,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'farmer' }),
    Product.countDocuments(),
    Order.countDocuments(),
    FarmerProfile.find()
      .populate('userId', 'name email mobileNumber status createdAt')
      .sort({ createdAt: -1 })
      .lean(),
    User.find({ role: 'customer' }).select('-passwordHash').sort({ createdAt: -1 }).lean(),
    Product.find()
      .populate('farmerId', 'name farmName location')
      .sort({ createdAt: -1 })
      .lean(),
    Order.find().sort({ createdAt: -1 }).limit(50).lean(),
    PaymentIntent.find().sort({ createdAt: -1 }).limit(50).lean(),
    Complaint.find().sort({ createdAt: -1 }).limit(50).lean(),
    Notification.find().sort({ createdAt: -1 }).limit(40).lean(),
    MarketReferencePrice.find().lean(),
    GroupBuy.find().sort({ createdAt: -1 }).limit(20).lean(),
  ]);

  const totalRevenue = orderList
    .filter((o) => o.status !== 'rejected')
    .reduce((s, o) => s + Number(o.totalAmount || 0), 0);

  const pendingVerifications = farmerProfiles.filter(
    (fp) => fp.verificationStatus !== 'verified'
  ).length;

  const refByCat = Object.fromEntries(references.map((r) => [r.categorySlug, r]));

  const mappedProducts = productList.map((p) => {
    const ref = refByCat[p.categorySlug];
    const refPrice = ref?.referencePrice || p.marketPrice;
    const deviationPct = Number((((p.price - refPrice) / refPrice) * 100).toFixed(1));
    const isUnusualPrice =
      deviationPct > 25 || (!p.isRescue && deviationPct < -65);

    return {
      id: p._id.toString(),
      name: p.name,
      categorySlug: p.categorySlug,
      categoryName: p.categoryName,
      farmerName: p.farmerId?.name || 'Partner Farmer',
      farmName: p.farmerId?.farmName || 'Partner Farm',
      location: p.origin,
      price: p.price,
      marketPrice: p.marketPrice,
      referencePrice: refPrice,
      deviationPct,
      isUnusualPrice,
      unit: p.unit,
      stock: p.stock,
      soldCount: p.soldCount || 0,
    safetyStatus: p.safetyStatus || 'fresh_safe',
    rescueApprovedByFarmer: p.rescueApprovedByFarmer !== false,
      isActive: p.isActive !== false,
      isRescue: Boolean(p.isRescue),
      approvalStatus: p.approvalStatus || 'approved',
      approvalNote: p.approvalNote || '',
      imageUrl: p.imageUrl,
    };
  });

  // Category analytics
  const catStatsMap = {};
  for (const p of mappedProducts) {
    if (!catStatsMap[p.categoryName]) {
      catStatsMap[p.categoryName] = {
        category: p.categoryName,
        products: 0,
        totalStock: 0,
        unitsSold: 0,
        estimatedRevenue: 0,
      };
    }
    catStatsMap[p.categoryName].products += 1;
    catStatsMap[p.categoryName].totalStock += p.stock;
    catStatsMap[p.categoryName].unitsSold += p.soldCount;
    catStatsMap[p.categoryName].estimatedRevenue = Number(
      (catStatsMap[p.categoryName].estimatedRevenue + p.soldCount * p.price).toFixed(2)
    );
  }

  // Order count per customer
  const custOrderCount = {};
  for (const o of orderList) {
    const email = (o.customerEmail || '').toLowerCase();
    custOrderCount[email] = (custOrderCount[email] || 0) + 1;
  }

    const payoutReport = await computeVerifiedLedgerSummary(Order);
    res.json({
      counts: {
        totalFarmers: farmers,
        totalCustomers: customers,
        totalProducts: products,
        totalOrders: orders,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        pendingVerifications,
      },
      payoutReport,
      rescueProducts: mappedProducts.filter((p) => p.isRescue),
      groupBuys: groupBuys.map((g) => ({
        id: g._id.toString(),
        title: g.title,
        targetQuantity: g.targetQuantity,
        reservedQuantity: g.reservedQuantity,
        participantsCount: g.participants?.length || 0,
        groupDiscountPct: g.groupDiscountPct,
        groupPrice: g.groupPrice,
        joiningDeadline: g.joiningDeadline,
        status: g.status,
        cancellationReason: g.cancellationReason || '',
      })),
    farmerQueue: farmerProfiles.map((r) => ({
      id: r._id.toString(),
      farmerId: r.farmerId?.toString(),
      ownerName: r.userId?.name || '',
      email: r.userId?.email || '',
      mobileNumber: r.userId?.mobileNumber || '',
      accountStatus: r.userId?.status || 'active',
      farmName: r.farmName,
      farmLocation: r.farmLocation,
      farmingExperience: r.farmingExperience,
      productCategories: r.productCategories || [],
      verificationStatus: r.verificationStatus,
      createdAt: r.createdAt,
    })),
    customers: customerList.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      mobileNumber: u.mobileNumber,
      address: u.address,
      status: u.status || 'active',
      mobileVerified: Boolean(u.mobileVerified),
      ordersCount: custOrderCount[u.email] || 0,
      createdAt: u.createdAt,
    })),
    products: mappedProducts,
    unusualPrices: mappedProducts.filter((p) => p.isUnusualPrice),
    categoryAnalytics: Object.values(catStatsMap),
    orders: orderList.map((o) => ({
      id: o._id.toString(),
      orderCode: o.orderCode,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      deliveryAddress: o.deliveryAddress,
      items: o.items || [],
      totalAmount: o.totalAmount,
      farmerPayout: o.farmerPayout,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      refundStatus: o.refundStatus,
      deliveryPartner: o.deliveryPartner?.name ? o.deliveryPartner : null,
      status: o.status,
      createdAt: o.createdAt,
    })),
    payments: paymentList.map((p) => ({
      id: p._id.toString(),
      intentCode: p.intentCode,
      orderCode: p.orderCode,
      customerEmail: p.customerEmail,
      amount: p.amount,
      paymentMethod: p.paymentMethod,
      mode: p.mode,
      maskedSummary: p.maskedSummary,
      status: p.status,
      refundStatus: p.refundStatus,
      transactionId: p.transactionRef,
      createdAt: p.createdAt,
    })),
    complaints: complaintList.map((c) => ({
      id: c._id.toString(),
      referenceId: c.referenceId,
      userName: c.userName,
      userEmail: c.userEmail,
      userRole: c.userRole,
      category: c.category,
      orderCode: c.orderCode,
      description: c.description,
      supportingImageUrl: c.supportingImageUrl,
      status: c.status,
      adminResolutionNote: c.adminResolutionNote,
      resolvedAt: c.resolvedAt,
      createdAt: c.createdAt,
    })),
    notifications: notificationList.map((n) => ({
      id: n._id.toString(),
      type: n.type,
      targetRole: n.targetRole,
      title: n.title,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt,
    })),
    groupBuysCount: groupBuys.length,
    settings: {
      defaultCommissionPct: Number((payoutReport.feeSchedule.commissionRate * 100).toFixed(1)),
      defaultHandlingPct: Number((payoutReport.feeSchedule.handlingRate * 100).toFixed(1)),
      defaultPaymentFeePct: Number((payoutReport.feeSchedule.paymentRate * 100).toFixed(1)),
      freeDeliveryThreshold: 35,
      standardDeliveryFee: 3.5,
      paymentGatewayConfigured: Boolean(process.env.PAYMENT_GATEWAY_KEY_SECRET?.trim()),
      cloudinaryConfigured: isCloudinaryConfigured(),
      aiServiceUrl: process.env.AI_PRICE_SERVICE_URL || 'http://127.0.0.1:8001',
    },
  });
});

router.patch('/admin/farmers/:profileId/verify', requireAuth, requireRole('admin'), async (req, res) => {
  const profile = await FarmerProfile.findById(req.params.profileId);
  if (!profile) {
    return res.status(404).json({ error: 'Farmer profile not found.' });
  }

  const nextStatus = profile.verificationStatus === 'verified' ? 'pending' : 'verified';
  profile.verificationStatus = nextStatus;
  await profile.save();

  if (profile.farmerId) {
    await Farmer.updateOne(
      { _id: profile.farmerId },
      { $set: { verified: nextStatus === 'verified' } }
    );
    await Notification.create({
      farmerId: profile.farmerId,
      type: 'system',
      title:
        nextStatus === 'verified'
          ? 'Farm Account Verified!'
          : 'Farm Verification Status Updated',
      message:
        nextStatus === 'verified'
          ? `${profile.farmName} has been verified by platform admins and displays the Verified Farmer badge.`
          : `${profile.farmName} verification was set to pending review.`,
    });
  }

  return res.json({ ok: true, verificationStatus: nextStatus });
});

router.patch('/admin/products/:id/approval', requireAuth, requireRole('admin'), async (req, res) => {
  const { approvalStatus, note = '' } = req.body || {};
  if (!['approved', 'pending_approval', 'rejected'].includes(approvalStatus)) {
    return res.status(400).json({ error: 'Invalid approval status.' });
  }

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        approvalStatus,
        approvalNote: String(note).trim(),
        isActive: approvalStatus === 'approved',
      },
    },
    { new: true }
  );

  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  await Notification.create({
    farmerId: product.farmerId,
    type: 'system',
    title: `Product ${approvalStatus === 'approved' ? 'Approved' : 'Rejected'}: ${product.name}`,
    message:
      note ||
      `An administrator marked "${product.name}" as ${approvalStatus.replaceAll('_', ' ')}.`,
  });

  return res.json({ ok: true, approvalStatus: product.approvalStatus });
});

router.patch('/admin/customers/:id/status', requireAuth, requireRole('admin'), async (req, res) => {
  const { status } = req.body || {};
  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ error: 'Invalid customer account status.' });
  }

  const updated = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'customer' },
    { $set: { status } },
    { new: true }
  ).select('-passwordHash');

  if (!updated) {
    return res.status(404).json({ error: 'Customer not found.' });
  }

  return res.json({ ok: true, status: updated.status });
});

router.patch('/admin/complaints/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const { status, adminResolutionNote = '' } = req.body || {};
  if (!['open', 'in_review', 'resolved', 'dismissed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid complaint status.' });
  }

  const update = {
    status,
    adminResolutionNote: String(adminResolutionNote).trim(),
  };
  if (status === 'resolved' || status === 'dismissed') {
    update.resolvedAt = new Date();
  }

  const complaint = await Complaint.findByIdAndUpdate(
    req.params.id,
    { $set: update },
    { new: true }
  );

  if (!complaint) {
    return res.status(404).json({ error: 'Complaint not found.' });
  }

  await Notification.create({
    userId: complaint.userId,
    customerEmail: complaint.userEmail,
    type: 'complaint',
    title: `Complaint ${complaint.referenceId}: ${status.replaceAll('_', ' ')}`,
    message:
      complaint.adminResolutionNote ||
      `Your complaint status was updated to ${status.replaceAll('_', ' ')}.`,
  });

  return res.json({ ok: true, status: complaint.status });
});

router.post('/admin/notifications/broadcast', requireAuth, requireRole('admin'), async (req, res) => {
  const { title, message, targetRole = 'all', type = 'system' } = req.body || {};
  if (!title || !message) {
    return res.status(400).json({ error: 'Title and message are required.' });
  }
  if (!['all', 'customer', 'farmer', 'admin'].includes(targetRole)) {
    return res.status(400).json({ error: 'Invalid target audience.' });
  }

  const created = await Notification.create({
    targetRole,
    type,
    title: String(title).trim(),
    message: String(message).trim(),
  });

  return res.status(201).json({
    ok: true,
    id: created._id.toString(),
    message: `Notification broadcast to ${targetRole} users.`,
  });
});

router.get('/admin/reports', requireAuth, requireRole('admin'), async (req, res) => {
  const { startDate = '', endDate = '', category = 'all' } = req.query;
  const orderFilter = { status: { $ne: 'rejected' } };
  if (startDate || endDate) {
    orderFilter.createdAt = {};
    if (startDate) orderFilter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      orderFilter.createdAt.$lte = end;
    }
  }

  const orders = await Order.find(orderFilter).sort({ createdAt: -1 }).lean();
  const products = await Product.find().lean();
  const prodCatMap = Object.fromEntries(products.map((p) => [p._id.toString(), p.categorySlug]));

  let filteredOrders = orders;
  if (category && category !== 'all') {
    filteredOrders = orders.filter((o) =>
      (o.items || []).some((it) => prodCatMap[it.productId?.toString()] === category)
    );
  }

  const totalSales = filteredOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  const totalFarmerPayout = filteredOrders.reduce((s, o) => s + Number(o.farmerPayout || 0), 0);

  res.json({
    summary: {
      ordersCount: filteredOrders.length,
      totalSales: Number(totalSales.toFixed(2)),
      totalFarmerPayout: Number(totalFarmerPayout.toFixed(2)),
      platformLogisticsShare: Number((totalSales - totalFarmerPayout).toFixed(2)),
    },
    rows: filteredOrders.map((o) => ({
      orderCode: o.orderCode,
      date: o.createdAt,
      customerName: o.customerName,
      itemsCount: (o.items || []).reduce((s, it) => s + it.quantity, 0),
      totalAmount: o.totalAmount,
      farmerPayout: o.farmerPayout,
      paymentStatus: o.paymentStatus,
      status: o.status,
    })),
  });
});

export default router;
