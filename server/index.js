import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAiPriceRecommendation } from './aiClient.js';
import { initDatabase } from './db.js';
import {
  allocateOrderItemPayout,
  calculateOrderLedgerBreakdown,
  computeVerifiedLedgerSummary,
} from './payoutLedger.js';
import { authenticateOptional, requireAuth } from './middleware/auth.js';
import {
  Category,
  ContactMessage,
  Coupon,
  Farmer,
  FarmerApplication,
  HarvestSchedule,
  MarketReferencePrice,
  NewsletterSubscriber,
  Notification,
  Order,
  PaymentIntent,
  Product,
  Review,
  StockHistory,
  Wishlist,
} from './models.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import featuresRoutes from './routes/features.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

await initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(express.json({ limit: '1mb' }));

if (fs.existsSync(PUBLIC_DIR)) {
  app.use(express.static(PUBLIC_DIR));
}

async function expireOverdueRescueOffers() {
  const now = new Date();
  await Product.updateMany(
    {
      isRescue: true,
      rescueExpiresAt: { $ne: null, $lte: now },
    },
    {
      $set: {
        isRescue: false,
        rescueReason: 'Expired Rescue Window Closed',
      },
    }
  );
}

function mapProductDoc(doc) {
  const farmer = doc.farmerId && typeof doc.farmerId === 'object' ? doc.farmerId : null;
  const unitLedger = calculateOrderLedgerBreakdown(doc.price, 'upi');
  const farmerReceives = unitLedger.farmerPayout;
  const logisticsAndQa = Number(
    (unitLedger.platformCommission + unitLedger.handlingDeductions + unitLedger.paymentProcessingFee).toFixed(2)
  );
  const customerSavings = Math.max(0, Number((doc.marketPrice - doc.price).toFixed(2)));

  return {
    id: doc._id.toString(),
    slug: doc.slug,
    name: doc.name,
    categorySlug: doc.categorySlug,
    categoryName: doc.categoryName,
    farmerId: farmer?._id ? farmer._id.toString() : doc.farmerId ? doc.farmerId.toString() : '',
    farmerName: farmer?.name || 'Partner Farmer',
    farmName: farmer?.farmName || 'Verified Farm',
    farmerLocation: farmer?.location || doc.origin,
    farmerVerified: Boolean(farmer?.verified),
    farmerAvatar: farmer?.avatarUrl || '/images/farmer-1.jpg',
    price: doc.price,
    marketPrice: doc.marketPrice,
    unit: doc.unit,
    unitType: doc.unitType || 'kg',
    stock: doc.stock,
    reservedStock: doc.reservedStock || 0,
    soldCount: doc.soldCount || 0,
    lowStockThreshold: doc.lowStockThreshold ?? 10,
    availabilityStatus:
      doc.availabilityStatus || (doc.stock === 0 ? 'out_of_stock' : 'available'),
    harvestDate: doc.harvestDate || doc.createdAt,
    harvestWindow: doc.harvestWindow,
    freshnessInfo: doc.freshnessInfo || 'Best enjoyed within 4–5 days of harvest',
    origin: doc.origin,
    farmingMethod: doc.farmingMethod || 'Organic',
    description: doc.description,
    imageUrl: doc.imageUrl,
    images: Array.isArray(doc.images) && doc.images.length > 0 ? doc.images : [doc.imageUrl],
    isFeatured: Boolean(doc.isFeatured),
    isRescue: Boolean(doc.isRescue),
    rescueApprovedByFarmer: doc.rescueApprovedByFarmer !== false,
    safetyStatus: doc.safetyStatus || 'fresh_safe',
    rescueDiscountPct: doc.rescueDiscountPct || 0,
    rescueReason: doc.rescueReason || null,
    rescueExpiresHours: doc.rescueExpiresHours || null,
    rescueExpiresAt: doc.rescueExpiresAt || null,
    approvalStatus: doc.approvalStatus || 'approved',
    rating: doc.rating || 4.8,
    reviewsCount: doc.reviewsCount || 0,
    organic: Boolean(doc.organic),
    transparency: {
      farmerSharePct: unitLedger.effectiveFarmerPct,
      farmerReceives,
      platformCommission: unitLedger.platformCommission,
      paymentProcessingFee: unitLedger.paymentProcessingFee,
      handlingDeductions: unitLedger.handlingDeductions,
      logisticsAndQa,
      customerSavings,
    },
  };
}

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api', featuresRoutes);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: 'mongodb',
    service: 'farm-fresh-fair-price-api',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/stats', async (_req, res) => {
  await expireOverdueRescueOffers();
  const [productsCount, farmersCount, rescueCount, verifiedLedger] = await Promise.all([
    Product.countDocuments({ isActive: true, safetyStatus: { $ne: 'spoiled_withdrawn' } }),
    Farmer.countDocuments(),
    Product.countDocuments({
      isRescue: true,
      rescueApprovedByFarmer: { $ne: false },
      safetyStatus: { $ne: 'spoiled_withdrawn' },
      isActive: true,
    }),
    computeVerifiedLedgerSummary(Order),
  ]);

  res.json({
    farmersCount,
    productsCount,
    rescueCount,
    verifiedLedger,
    avgFarmerSharePct: verifiedLedger.verifiedSharePct,
    foodRescuedKg: 14820,
    happyHouseholds: 18400,
    harvestToDoorHours: 18,
  });
});

app.get('/api/categories', async (_req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$categorySlug', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  res.json({
    categories: cats.map((c) => ({
      id: c._id.toString(),
      slug: c.slug,
      name: c.name,
      tagline: c.tagline,
      description: c.description,
      imageUrl: c.imageUrl,
      productCount: countMap[c.slug] || 0,
    })),
  });
});

app.get('/api/products', async (req, res) => {
  await expireOverdueRescueOffers();
  const {
    q = '',
    category = '',
    minPrice = '',
    maxPrice = '',
    location = '',
    featured = '',
    rescue = '',
    farmerId = '',
    sort = 'featured',
    page = '',
    limit = '',
  } = req.query;

  const filter = {
    isActive: true,
    availabilityStatus: { $nin: ['paused', 'draft'] },
    approvalStatus: { $nin: ['rejected', 'pending_approval'] },
    safetyStatus: { $ne: 'spoiled_withdrawn' },
  };
  const cleanCat = String(category || '').toLowerCase();
  const isRescueQuery = cleanCat === 'rescue' || rescue === 'true';

  if (cleanCat && cleanCat !== 'all' && cleanCat !== 'rescue') {
    filter.categorySlug = cleanCat;
  }
  if (featured === 'true') filter.isFeatured = true;
  if (isRescueQuery) {
    filter.isRescue = true;
    filter.rescueApprovedByFarmer = { $ne: false };
    filter.stock = { $gt: 0 };
    filter.$or = [{ rescueExpiresAt: null }, { rescueExpiresAt: { $gt: new Date() } }];
  } else if (rescue === 'false') {
    filter.isRescue = false;
  }

  if (farmerId) {
    filter.farmerId = farmerId;
  }

  if (minPrice !== '' && Number.isFinite(Number(minPrice))) {
    filter.price = { ...(filter.price || {}), $gte: Number(minPrice) };
  }
  if (maxPrice !== '' && Number.isFinite(Number(maxPrice))) {
    filter.price = { ...(filter.price || {}), $lte: Number(maxPrice) };
  }
  if (location && location !== 'all') {
    filter.origin = String(location);
  }

  let sortObj = { isFeatured: -1, rating: -1, createdAt: 1 };
  if (sort === 'price-asc') sortObj = { price: 1 };
  if (sort === 'price-desc') sortObj = { price: -1 };
  if (sort === 'newest') sortObj = { createdAt: -1 };
  if (sort === 'rating') sortObj = { rating: -1, reviewsCount: -1 };

  let [docs, locations] = await Promise.all([
    Product.find(filter)
      .populate('farmerId', 'name farmName location verified avatarUrl fairSharePct')
      .sort(sortObj)
      .lean(),
    Product.distinct('origin', {
      isActive: true,
      availabilityStatus: { $nin: ['paused', 'draft'] },
    }),
  ]);

  const trimmed = String(q).trim().toLowerCase();
  if (trimmed) {
    docs = docs.filter((doc) => {
      const f = doc.farmerId || {};
      return (
        doc.name.toLowerCase().includes(trimmed) ||
        doc.description.toLowerCase().includes(trimmed) ||
        doc.origin.toLowerCase().includes(trimmed) ||
        doc.categoryName.toLowerCase().includes(trimmed) ||
        String(f.name || '').toLowerCase().includes(trimmed) ||
        String(f.farmName || '').toLowerCase().includes(trimmed)
      );
    });
  }

  const total = docs.length;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Number(limit) > 0 ? Math.min(48, Number(limit)) : 0;
  const pagedDocs =
    limitNum > 0 ? docs.slice((pageNum - 1) * limitNum, pageNum * limitNum) : docs;
  const totalPages = limitNum > 0 ? Math.max(1, Math.ceil(total / limitNum)) : 1;

  res.json({
    products: pagedDocs.map(mapProductDoc),
    total,
    page: pageNum,
    limit: limitNum || total,
    totalPages,
    locations: locations.filter(Boolean).sort(),
  });
});

app.get('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  const query = /^[0-9a-fA-F]{24}$/.test(id) ? { _id: id } : { slug: id };
  const doc = await Product.findOne(query)
    .populate('farmerId', 'name farmName location region specialty verified avatarUrl fairSharePct story yearsFarming rating badges')
    .lean();

  if (!doc) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const farmerObj = doc.farmerId || {};
  const [reviews, similarDocs, farmerOtherDocs, peerDocs, refBenchmark] = await Promise.all([
    Review.find({ productId: doc._id }).sort({ createdAt: -1 }).limit(15).lean(),
    Product.find({
      _id: { $ne: doc._id },
      categorySlug: doc.categorySlug,
      isActive: true,
      availabilityStatus: { $nin: ['paused', 'draft'] },
    })
      .populate('farmerId', 'name farmName location verified avatarUrl fairSharePct')
      .limit(4)
      .lean(),
    Product.find({
      _id: { $ne: doc._id },
      farmerId: farmerObj._id,
      isActive: true,
      availabilityStatus: { $nin: ['paused', 'draft'] },
    })
      .populate('farmerId', 'name farmName location verified avatarUrl fairSharePct')
      .limit(4)
      .lean(),
    Product.find({
      categorySlug: doc.categorySlug,
      isActive: true,
      availabilityStatus: { $nin: ['paused', 'draft'] },
    })
      .populate('farmerId', 'name farmName location')
      .sort({ price: 1 })
      .limit(8)
      .lean(),
    MarketReferencePrice.findOne({ categorySlug: doc.categorySlug }).lean(),
  ]);

  const refPrice = refBenchmark?.referencePrice || doc.marketPrice;
  const aiRecommendation = await getAiPriceRecommendation({
    productName: doc.name,
    categorySlug: doc.categorySlug,
    location: doc.origin || farmerObj.location || 'Regional',
    farmerPrice: doc.price,
    referenceMarketPrice: refPrice,
    historicalPrices: refBenchmark?.historicalPrices || [],
    availableStock: doc.stock,
    soldCount: doc.soldCount || 0,
    seasonalFactor: refBenchmark?.seasonalFactor || 1.0,
  });

  const mapped = mapProductDoc(doc);
  mapped.farmerStory = farmerObj.story || '';
  mapped.farmerYears = farmerObj.yearsFarming || 0;
  mapped.farmerProfile = {
    id: farmerObj._id?.toString(),
    name: farmerObj.name,
    farmName: farmerObj.farmName,
    location: farmerObj.location,
    region: farmerObj.region,
    specialty: farmerObj.specialty,
    yearsFarming: farmerObj.yearsFarming,
    story: farmerObj.story,
    avatarUrl: farmerObj.avatarUrl,
    verified: Boolean(farmerObj.verified),
    rating: farmerObj.rating,
    fairSharePct: farmerObj.fairSharePct || 88,
    badges: farmerObj.badges || [],
  };
  mapped.reviews = reviews.map((r) => ({
    id: r._id.toString(),
    customerName: r.customerName,
    rating: r.rating,
    farmerRating: r.farmerRating ?? r.rating,
    comment: r.comment,
    farmerReply: r.farmerReply,
    verifiedPurchase: Boolean(r.verifiedPurchase),
    createdAt: r.createdAt,
  }));
  mapped.similarProducts = similarDocs.map(mapProductDoc);
  mapped.farmerOtherProducts = farmerOtherDocs.map(mapProductDoc);
  mapped.priceComparison = {
    farmerPrice: doc.price,
    referencePrice: refPrice,
    referenceUnit: refBenchmark?.unit || doc.unit,
    referenceSource:
      refBenchmark?.source || 'Estimated Retail Comparison (No external feed configured)',
    referenceUpdatedAt: refBenchmark?.referenceUpdatedAt || doc.updatedAt,
    priceDifference: Number((doc.price - refPrice).toFixed(2)),
    priceDifferencePct: Number((((doc.price - refPrice) / refPrice) * 100).toFixed(1)),
    trend: refBenchmark?.trend || 'stable',
    trendPct: refBenchmark?.trendPct || 0,
    historicalPrices: refBenchmark?.historicalPrices || [],
    peerFarmerPrices: peerDocs.map((p) => ({
      productId: p._id.toString(),
      productName: p.name,
      farmerName: p.farmerId?.name || 'Partner Farmer',
      farmName: p.farmerId?.farmName || 'Partner Farm',
      location: p.farmerId?.location || p.origin,
      price: p.price,
      unit: p.unit,
      isCurrent: p._id.toString() === doc._id.toString(),
    })),
    aiRecommendation,
  };

  return res.json({ product: mapped });
});

app.post('/api/products/:id/reviews', requireAuth, async (req, res) => {
  const { rating, farmerRating, comment } = req.body || {};
  const numRating = Number(rating);
  const numFarmerRating = farmerRating !== undefined ? Number(farmerRating) : numRating;
  const cleanComment = String(comment || '').trim();
  if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Product rating must be between 1 and 5.' });
  }
  if (!Number.isFinite(numFarmerRating) || numFarmerRating < 1 || numFarmerRating > 5) {
    return res.status(400).json({ error: 'Farmer rating must be between 1 and 5.' });
  }
  if (cleanComment.length < 4) {
    return res.status(400).json({ error: 'Please write a brief review comment.' });
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const hasPurchased = Boolean(
    await Order.exists({
      customerEmail: req.user.email,
      status: { $ne: 'rejected' },
      'items.productId': product._id,
    })
  );

  const created = await Review.create({
    farmerId: product.farmerId,
    productId: product._id,
    productName: product.name,
    customerName: req.user.name,
    rating: Math.round(numRating),
    farmerRating: Math.round(numFarmerRating),
    comment: cleanComment,
    verifiedPurchase: hasPurchased,
  });

  const allReviews = await Review.find({ productId: product._id }).lean();
  const avg =
    allReviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, allReviews.length);
  product.rating = Number(avg.toFixed(2));
  product.reviewsCount = allReviews.length;
  await product.save();

  await Notification.create({
    farmerId: product.farmerId,
    type: 'review',
    title: `New ${created.rating}★ Review on ${product.name}`,
    message: `${req.user.name}: "${cleanComment.slice(0, 90)}"`,
  });

  return res.status(201).json({
    ok: true,
    review: {
      id: created._id.toString(),
      customerName: created.customerName,
      rating: created.rating,
      comment: created.comment,
      createdAt: created.createdAt,
    },
  });
});

// Wishlist API (MongoDB persisted per authenticated shopper)
app.get('/api/wishlist', requireAuth, async (req, res) => {
  const list = await Wishlist.findOne({ userId: req.user._id }).lean();
  const ids = (list?.productIds || []).map((id) => id.toString());
  if (ids.length === 0) {
    return res.json({ productIds: [], products: [] });
  }

  const docs = await Product.find({ _id: { $in: ids }, isActive: true })
    .populate('farmerId', 'name farmName location verified avatarUrl fairSharePct')
    .lean();

  return res.json({
    productIds: docs.map((d) => d._id.toString()),
    products: docs.map(mapProductDoc),
  });
});

app.post('/api/wishlist/:productId', requireAuth, async (req, res) => {
  const prod = await Product.findById(req.params.productId).select('_id').lean();
  if (!prod) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const existing = await Wishlist.findOne({ userId: req.user._id });
  let added = false;
  if (!existing) {
    await Wishlist.create({ userId: req.user._id, productIds: [prod._id] });
    added = true;
  } else {
    const idx = existing.productIds.findIndex((id) => id.toString() === prod._id.toString());
    if (idx >= 0) {
      existing.productIds.splice(idx, 1);
      added = false;
    } else {
      existing.productIds.push(prod._id);
      added = true;
    }
    await existing.save();
  }

  const updated = await Wishlist.findOne({ userId: req.user._id }).lean();
  return res.json({
    ok: true,
    added,
    productIds: (updated?.productIds || []).map((id) => id.toString()),
  });
});

app.delete('/api/wishlist/:productId', requireAuth, async (req, res) => {
  await Wishlist.updateOne(
    { userId: req.user._id },
    { $pull: { productIds: req.params.productId } }
  );
  const updated = await Wishlist.findOne({ userId: req.user._id }).lean();
  return res.json({
    ok: true,
    productIds: (updated?.productIds || []).map((id) => id.toString()),
  });
});

app.get('/api/farmers', async (_req, res) => {
  const [farmers, prodCounts] = await Promise.all([
    Farmer.find().sort({ createdAt: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$farmerId', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = Object.fromEntries(prodCounts.map((c) => [c._id.toString(), c.count]));
  res.json({
    farmers: farmers.map((f) => ({
      id: f._id.toString(),
      name: f.name,
      farmName: f.farmName,
      location: f.location,
      region: f.region,
      specialty: f.specialty,
      yearsFarming: f.yearsFarming,
      story: f.story,
      avatarUrl: f.avatarUrl,
      verified: Boolean(f.verified),
      rating: f.rating,
      totalHarvests: f.totalHarvests,
      fairSharePct: f.fairSharePct,
      badges: f.badges || [],
      productCount: countMap[f._id.toString()] || 0,
    })),
  });
});

app.post('/api/farmers/register', async (req, res) => {
  const {
    fullName,
    farmName,
    email,
    phone,
    location,
    farmSizeAcres,
    categories,
    practiceType,
    notes = '',
  } = req.body || {};

  if (!fullName || !farmName || !email || !phone || !location || !farmSizeAcres || !categories || !practiceType) {
    return res.status(400).json({ error: 'Please complete all required farm registration fields.' });
  }

  const created = await FarmerApplication.create({
    fullName: String(fullName).trim(),
    farmName: String(farmName).trim(),
    email: String(email).trim().toLowerCase(),
    phone: String(phone).trim(),
    location: String(location).trim(),
    farmSizeAcres: String(farmSizeAcres).trim(),
    categories: Array.isArray(categories) ? categories.join(', ') : String(categories).trim(),
    practiceType: String(practiceType).trim(),
    notes: String(notes).trim(),
  });

  return res.status(201).json({
    ok: true,
    applicationId: `FFP-FARM-${created._id.toString().slice(-5).toUpperCase()}`,
    message: 'Farm application received! Our agronomist team will verify your harvest details within 24 hours.',
  });
});

// Coupons, Test Payment Flow, and Idempotent Orders
function calculateDeliveryFee(subtotal) {
  return subtotal >= 35 ? 0 : 3.5;
}

async function computeCouponDiscount(couponCode, subtotal) {
  const cleanCode = String(couponCode || '').trim().toUpperCase();
  if (!cleanCode) return { coupon: null, discountAmount: 0 };

  const coupon = await Coupon.findOne({ code: cleanCode, active: true }).lean();
  if (!coupon) {
    throw new Error('Coupon code is invalid or expired.');
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new Error(`Coupon ${coupon.code} requires a minimum subtotal of $${coupon.minOrderAmount.toFixed(2)}.`);
  }

  const discount =
    coupon.type === 'percent'
      ? Number(((subtotal * coupon.value) / 100).toFixed(2))
      : Number(Math.min(subtotal, coupon.value).toFixed(2));

  return { coupon, discountAmount: discount };
}

app.post('/api/coupons/validate', async (req, res) => {
  const { code, subtotal } = req.body || {};
  try {
    const { coupon, discountAmount } = await computeCouponDiscount(code, Number(subtotal) || 0);
    if (!coupon) {
      return res.status(400).json({ error: 'Enter a coupon code.' });
    }
    return res.json({
      ok: true,
      code: coupon.code,
      description: coupon.description,
      discountAmount,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.post('/api/orders', async (req, res) => {
  const {
    customerName,
    customerEmail,
    customerMobile = '',
    deliveryAddress,
    items,
    paymentMethod = 'cod',
    paymentIntentId = null,
    couponCode = '',
    idempotencyKey = '',
  } = req.body || {};

  if (!customerName || !customerEmail || !deliveryAddress || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Customer details, address, and at least one product are required.' });
  }

  if (customerMobile && !/^\+?[0-9\s\-().]{10,18}$/.test(String(customerMobile).trim())) {
    return res.status(400).json({ error: 'Please enter a valid 10–15 digit mobile number.' });
  }

  if (!['cod', 'upi', 'card', 'netbanking', 'test_gateway'].includes(paymentMethod)) {
    return res.status(400).json({ error: 'Invalid payment method selected.' });
  }

  // Prevent duplicate orders from repeated submissions
  const cleanIdempotency = String(idempotencyKey || '').trim();
  if (cleanIdempotency) {
    const existingOrder = await Order.findOne({ idempotencyKey: cleanIdempotency }).lean();
    if (existingOrder) {
      return res.status(200).json({
        ok: true,
        duplicatePrevented: true,
        orderCode: existingOrder.orderCode,
        totalAmount: existingOrder.totalAmount,
        farmerPayout: existingOrder.farmerPayout,
        paymentStatus: existingOrder.paymentStatus,
        items: existingOrder.items,
        message: `Order ${existingOrder.orderCode} already recorded.`,
      });
    }
  }

  // Compute subtotal & verify stock / food safety before atomic updates
  await expireOverdueRescueOffers();
  const auth = await authenticateOptional(req);
  const rawResolvedItems = [];
  let subtotalAmount = 0;

  for (const item of items) {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const product = await Product.findById(item.productId).populate('farmerId', 'fairSharePct').lean();
    if (!product) {
      return res.status(400).json({ error: `Product #${item.productId} could not be found.` });
    }
    if (product.safetyStatus === 'spoiled_withdrawn') {
      return res.status(400).json({ error: `${product.name} was withdrawn due to food safety inspection.` });
    }
    if (product.stock < qty) {
      return res.status(409).json({ error: `Only ${product.stock} left in stock for ${product.name}.` });
    }

    const lineTotal = Number((product.price * qty).toFixed(2));
    subtotalAmount = Number((subtotalAmount + lineTotal).toFixed(2));

    rawResolvedItems.push({
      productId: product._id,
      farmerId: product.farmerId._id,
      name: product.name,
      unit: product.unit,
      imageUrl: product.imageUrl,
      quantity: qty,
      unitPrice: product.price,
      lineTotal,
      lowStockThreshold: product.lowStockThreshold ?? 10,
    });
  }

  // Verified farmer payout ledger computation (no static hardcoded %)
  const orderLedger = calculateOrderLedgerBreakdown(subtotalAmount, paymentMethod);
  const farmerPayout = orderLedger.farmerPayout;
  const resolvedItems = rawResolvedItems.map((it) => ({
    ...it,
    farmerPayout: allocateOrderItemPayout(it.lineTotal, orderLedger),
  }));

  let discountAmount = 0;
  let appliedCouponCode = null;
  try {
    const c = await computeCouponDiscount(couponCode, subtotalAmount);
    discountAmount = c.discountAmount;
    appliedCouponCode = c.coupon?.code || null;
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const deliveryFee = calculateDeliveryFee(subtotalAmount);
  const totalAmount = Number(
    Math.max(0.5, subtotalAmount + deliveryFee - discountAmount).toFixed(2)
  );

  // Enforce confirmed payment before marking any non-COD order as paid
  let paymentStatus = 'pending_cod';
  let verifiedTransactionId = null;
  if (paymentMethod !== 'cod') {
    const intent = await PaymentIntent.findOne({
      intentCode: String(paymentIntentId || '').trim(),
    }).lean();
    if (!intent || intent.status !== 'succeeded') {
      return res.status(402).json({
        error: 'Payment has not been verified yet. Please complete payment verification before placing the order.',
      });
    }
    if (Math.abs(intent.amount - totalAmount) > 0.05) {
      return res.status(400).json({
        error: 'Payment amount does not match updated basket total. Please re-authorize payment.',
      });
    }
    paymentStatus = 'paid';
    verifiedTransactionId = intent.transactionRef;
  }

  // Atomic stock decrement + reserve with rollback if any concurrent item fails
  const decremented = [];
  for (const item of resolvedItems) {
    const updatedProd = await Product.findOneAndUpdate(
      { _id: item.productId, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity, reservedStock: item.quantity, soldCount: item.quantity } },
      { new: true }
    );
    if (!updatedProd) {
      for (const prev of decremented) {
        await Product.updateOne(
          { _id: prev.productId },
          {
            $inc: {
              stock: prev.quantity,
              reservedStock: -prev.quantity,
              soldCount: -prev.quantity,
            },
          }
        );
      }
      return res.status(409).json({
        error: `Insufficient stock for ${item.name} due to a concurrent order.`,
      });
    }
    decremented.push({ ...item, afterStock: updatedProd.stock, prevStock: updatedProd.stock + item.quantity });
    if (updatedProd.stock === 0 && updatedProd.availabilityStatus === 'available') {
      updatedProd.availabilityStatus = 'out_of_stock';
      await updatedProd.save();
    }
  }

  const orderCode = `FFP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  await Order.create({
    orderCode,
    ...(cleanIdempotency ? { idempotencyKey: cleanIdempotency } : {}),
    userId: auth?.user?._id ?? null,
    customerName: String(customerName).trim(),
    customerEmail: String(customerEmail).trim().toLowerCase(),
    customerMobile: String(customerMobile || '').trim(),
    deliveryAddress: String(deliveryAddress).trim(),
    items: resolvedItems.map(({ lowStockThreshold, ...rest }) => rest),
    subtotalAmount,
    deliveryFee,
    discountAmount,
    couponCode: appliedCouponCode,
    totalAmount,
    platformCommission: orderLedger.platformCommission,
    paymentProcessingFee: orderLedger.paymentProcessingFee,
    handlingDeductions: orderLedger.handlingDeductions,
    otherDeductions: orderLedger.otherDeductions,
    farmerPayout,
    paymentMethod,
    paymentStatus,
    paymentIntentId: paymentMethod !== 'cod' ? String(paymentIntentId) : null,
    transactionId: verifiedTransactionId,
    estimatedDeliveryAt: new Date(Date.now() + 18 * 60 * 60 * 1000),
    status: 'pending',
    statusHistory: [
      {
        status: 'pending',
        message: 'Order placed and sent to farm for acceptance.',
        updatedAt: new Date(),
      },
    ],
  });

  if (paymentMethod !== 'cod' && paymentIntentId) {
    await PaymentIntent.updateOne(
      { intentCode: String(paymentIntentId) },
      { $set: { orderCode } }
    );
  }

  const farmerNotifs = new Set();
  for (const item of decremented) {
    farmerNotifs.add(item.farmerId.toString());
    await StockHistory.create({
      productId: item.productId,
      farmerId: item.farmerId,
      productName: item.name,
      previousStock: item.prevStock,
      newStock: item.afterStock,
      change: -item.quantity,
      reason: 'Order reserved',
      orderCode,
    });
    if (item.afterStock <= item.lowStockThreshold) {
      await Notification.create({
        farmerId: item.farmerId,
        type: 'low_stock',
        title: `Low Stock Alert: ${item.name}`,
        message: `Stock dropped to ${item.afterStock} units after order ${orderCode}.`,
      });
    }
  }

  for (const fid of farmerNotifs) {
    await Notification.create({
      farmerId: fid,
      type: 'order',
      title: `New Order ${orderCode}`,
      message: `${String(customerName).trim()} placed an order ($${totalAmount.toFixed(2)}). Accept or review in Orders.`,
    });
  }

  return res.status(201).json({
    ok: true,
    orderCode,
    subtotalAmount,
    deliveryFee,
    discountAmount,
    totalAmount,
    platformCommission: orderLedger.platformCommission,
    paymentProcessingFee: orderLedger.paymentProcessingFee,
    handlingDeductions: orderLedger.handlingDeductions,
    otherDeductions: orderLedger.otherDeductions,
    farmerPayout,
    effectiveFarmerPct: orderLedger.effectiveFarmerPct,
    paymentMethod,
    paymentStatus,
    items: resolvedItems,
    message: `Order ${orderCode} confirmed! Net verified farmer payout: $${farmerPayout.toFixed(2)}.`,
  });
});

app.get('/api/orders/:orderCode', async (req, res) => {
  const order = await Order.findOne({ orderCode: req.params.orderCode }).lean();
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  const purchaseBase = order.subtotalAmount || order.totalAmount;
  const fallbackLedger = calculateOrderLedgerBreakdown(purchaseBase, order.paymentMethod || 'cod');
  return res.json({
    order: {
      orderCode: order.orderCode,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerMobile: order.customerMobile,
      deliveryAddress: order.deliveryAddress,
      items: order.items,
      subtotalAmount: purchaseBase,
      deliveryFee: order.deliveryFee || 0,
      discountAmount: order.discountAmount || 0,
      couponCode: order.couponCode,
      totalAmount: order.totalAmount,
      platformCommission: order.platformCommission ?? fallbackLedger.platformCommission,
      paymentProcessingFee: order.paymentProcessingFee ?? fallbackLedger.paymentProcessingFee,
      handlingDeductions: order.handlingDeductions ?? fallbackLedger.handlingDeductions,
      otherDeductions: order.otherDeductions ?? 0,
      farmerPayout: order.farmerPayout,
      paymentMethod: order.paymentMethod || 'cod',
      paymentStatus: order.paymentStatus || 'pending_cod',
      status: order.status,
      statusHistory: order.statusHistory || [],
      createdAt: order.createdAt,
    },
  });
});

// Upcoming Harvests & Customer Pre-Booking
app.get('/api/harvests/upcoming', async (_req, res) => {
  const harvests = await HarvestSchedule.find({
    status: { $in: ['scheduled', 'ready'] },
  })
    .populate('farmerId', 'name farmName location verified avatarUrl fairSharePct')
    .sort({ harvestDate: 1 })
    .lean();

  res.json({
    harvests: harvests.map((h) => ({
      id: h._id.toString(),
      cropName: h.cropName,
      categorySlug: h.categorySlug,
      plotName: h.plotName,
      harvestDate: h.harvestDate,
      expectedYieldKg: h.expectedYieldKg,
      preBookedKg: h.preBookedKg || 0,
      availablePreBookKg: Math.max(0, h.expectedYieldKg - (h.preBookedKg || 0)),
      preBookingEnabled: h.preBookingEnabled !== false,
      unitPrice: h.unitPrice || 3.5,
      status: h.status,
      notes: h.notes,
      farmer: h.farmerId
        ? {
            id: h.farmerId._id.toString(),
            name: h.farmerId.name,
            farmName: h.farmerId.farmName,
            location: h.farmerId.location,
            avatarUrl: h.farmerId.avatarUrl,
            verified: Boolean(h.farmerId.verified),
          }
        : null,
    })),
  });
});

app.post('/api/harvests/:id/prebook', async (req, res) => {
  const qtyKg = Math.max(1, Math.floor(Number(req.body?.quantityKg) || 1));
  const customerName = String(req.body?.customerName || 'Guest Shopper').trim();

  const harvest = await HarvestSchedule.findById(req.params.id);
  if (!harvest || harvest.status === 'harvested' || harvest.preBookingEnabled === false) {
    return res.status(400).json({ error: 'Pre-booking is not available for this harvest.' });
  }

  const remaining = Math.max(0, harvest.expectedYieldKg - (harvest.preBookedKg || 0));
  if (qtyKg > remaining) {
    return res.status(409).json({
      error: `Only ${remaining} kg remaining available for pre-booking.`,
    });
  }

  harvest.preBookedKg = (harvest.preBookedKg || 0) + qtyKg;
  await harvest.save();

  await Notification.create({
    farmerId: harvest.farmerId,
    type: 'harvest',
    title: `Harvest Pre-Booked: ${harvest.cropName}`,
    message: `${customerName} pre-booked ${qtyKg} kg from your upcoming ${new Date(harvest.harvestDate).toLocaleDateString()} harvest.`,
  });

  return res.json({
    ok: true,
    preBookedKg: harvest.preBookedKg,
    availablePreBookKg: Math.max(0, harvest.expectedYieldKg - harvest.preBookedKg),
    message: `Reserved ${qtyKg} kg from upcoming ${harvest.cropName} harvest!`,
  });
});

// Fair Price Analytics (Public Transparency & AI Benchmarks)
app.get('/api/fair-price/analytics', async (_req, res) => {
  const [references, products] = await Promise.all([
    MarketReferencePrice.find().lean(),
    Product.find({ isActive: true, availabilityStatus: { $nin: ['paused', 'draft'] } })
      .populate('farmerId', 'name farmName location fairSharePct')
      .lean(),
  ]);

  const refByCat = Object.fromEntries(references.map((r) => [r.categorySlug, r]));

  const comparisons = await Promise.all(
    products.slice(0, 12).map(async (p) => {
      const ref = refByCat[p.categorySlug];
      const refPrice = ref?.referencePrice || p.marketPrice;
      const ai = await getAiPriceRecommendation({
        productName: p.name,
        categorySlug: p.categorySlug,
        location: p.origin || p.farmerId?.location || 'Regional',
        farmerPrice: p.price,
        referenceMarketPrice: refPrice,
        historicalPrices: ref?.historicalPrices || [],
        availableStock: p.stock,
        soldCount: p.soldCount || 0,
        seasonalFactor: ref?.seasonalFactor || 1.0,
      });

      return {
        productId: p._id.toString(),
        productName: p.name,
        categoryName: p.categoryName,
        farmerName: p.farmerId?.name || 'Partner Farmer',
        farmName: p.farmerId?.farmName || 'Partner Farm',
        location: p.origin,
        unit: p.unit,
        farmerPrice: p.price,
        referencePrice: refPrice,
        referenceSource: ref?.source || 'Estimated Retail Comparison',
        referenceUpdatedAt: ref?.referenceUpdatedAt || p.updatedAt,
        priceDifference: Number((p.price - refPrice).toFixed(2)),
        priceDifferencePct: Number((((p.price - refPrice) / refPrice) * 100).toFixed(1)),
        trend: ref?.trend || 'stable',
        trendPct: ref?.trendPct || 0,
        aiRecommendation: ai,
      };
    })
  );

  res.json({
    references: references.map((r) => ({
      categorySlug: r.categorySlug,
      categoryName: r.categoryName,
      displayName: r.displayName,
      unit: r.unit,
      marketLocation: r.marketLocation,
      referencePrice: r.referencePrice,
      source: r.source,
      referenceUpdatedAt: r.referenceUpdatedAt,
      trend: r.trend,
      trendPct: r.trendPct,
      historicalPrices: r.historicalPrices,
    })),
    comparisons,
  });
});

app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: 'All contact fields are required.' });
  }

  await ContactMessage.create({
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    subject: String(subject).trim(),
    message: String(message).trim(),
  });

  return res.status(201).json({
    ok: true,
    message: 'Thank you for reaching out! Our team will respond within 1 business day.',
  });
});

app.post('/api/newsletter', async (req, res) => {
  const { email } = req.body || {};
  const trimmed = String(email || '').trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@')) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  await NewsletterSubscriber.updateOne(
    { email: trimmed },
    { $setOnInsert: { email: trimmed } },
    { upsert: true }
  );

  return res.status(201).json({
    ok: true,
    message: 'Subscribed! You will receive weekly harvest alerts and Smart Food Rescue drops.',
  });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Farm Fresh Fair Price API (MongoDB) running on http://localhost:${PORT}`);
});
