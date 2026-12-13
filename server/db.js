import mongoose from 'mongoose';
import { hashPassword, normalizeEmail, normalizeMobile } from './auth.js';
import {
  Category,
  Coupon,
  Farmer,
  GroupBuy,
  HarvestSchedule,
  MarketReferencePrice,
  Notification,
  Order,
  Product,
  Review,
  StockHistory,
  User,
} from './models.js';

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/farm_fresh_fair_price';

export async function runWithOptionalTransaction(work) {
  let session = null;
  try {
    session = await mongoose.startSession();
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const msg = String(err?.message || '');
    const isStandaloneUnsupported =
      err?.code === 20 ||
      msg.includes('Transaction numbers are only allowed') ||
      msg.includes('replica set');
    if (isStandaloneUnsupported) {
      return await work(null);
    }
    throw err;
  } finally {
    if (session) {
      await session.endSession().catch(() => {});
    }
  }
}

export async function initDatabase() {
  const mongoUri = process.env.MONGODB_URI?.trim() || DEFAULT_MONGODB_URI;
  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 6000,
  });

  const existingCategories = await Category.countDocuments();
  if (existingCategories === 0) {
    await seedInitialCatalog();
  }

  // Ensure existing seeded products have populated multi-image arrays and new metadata fields
  await Product.updateMany(
    { $or: [{ images: { $exists: false } }, { images: { $size: 0 } }] },
    [
      {
        $set: {
          images: ['$imageUrl'],
          farmingMethod: { $ifNull: ['$farmingMethod', 'Organic'] },
          freshnessInfo: {
            $ifNull: ['$freshnessInfo', 'Best enjoyed within 4–5 days of harvest'],
          },
          availabilityStatus: { $ifNull: ['$availabilityStatus', 'available'] },
        },
      },
    ],
    { updatePipeline: true }
  );

  // Normalize any legacy order status values to the Farmer Order Management state machine
  await Promise.all([
    Order.updateMany({ status: 'confirmed' }, { $set: { status: 'accepted' } }),
    Order.updateMany({ status: 'harvested' }, { $set: { status: 'preparing' } }),
    Order.updateMany({ status: 'packed' }, { $set: { status: 'preparing' } }),
    Order.updateMany({ status: 'dispatched' }, { $set: { status: 'ready_for_pickup' } }),
    Order.updateMany({ status: 'delivered' }, { $set: { status: 'completed' } }),
  ]);

  if ((await Coupon.countDocuments()) === 0) {
    await seedCoupons();
  }
  if ((await MarketReferencePrice.countDocuments()) === 0) {
    await seedMarketReferencePrices();
  }
  if ((await StockHistory.countDocuments()) === 0) {
    await seedInitialStockHistory();
  }
  if ((await GroupBuy.countDocuments()) === 0) {
    await seedInitialGroupBuys();
  }

  // Ensure rescue products have valid future rescueExpiresAt dates
  const nextExpiry = new Date(Date.now() + 18 * 60 * 60 * 1000);
  await Product.updateMany(
    { isRescue: true, rescueExpiresAt: null },
    { $set: { rescueExpiresAt: nextExpiry } }
  );

  await bootstrapAdminFromEnv();
}

async function seedInitialGroupBuys() {
  const prods = await Product.find({ isRescue: false, stock: { $gte: 10 } }).limit(2).lean();
  if (prods.length === 0) return;

  const deadline = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const items = prods.map((p, idx) => {
    const discountPct = idx === 0 ? 20 : 18;
    const groupPrice = Number((p.price * (1 - discountPct / 100)).toFixed(2));
    return {
      productId: p._id,
      farmerId: p.farmerId,
      title: `Neighborhood Co-op Bulk Buy: ${p.name}`,
      targetQuantity: idx === 0 ? 20 : 15,
      reservedQuantity: idx === 0 ? 8 : 5,
      minOrderQuantity: 2,
      groupDiscountPct: discountPct,
      groupPrice,
      regularPrice: p.price,
      joiningDeadline: deadline,
      status: 'open',
      participants: [
        {
          customerName: 'Priya Menon',
          customerEmail: 'priya.menon@example.com',
          customerMobile: '+15552109876',
          deliveryAddress: '14 Maple Residency, Indiranagar',
          quantity: idx === 0 ? 8 : 5,
        },
      ],
    };
  });

  await GroupBuy.insertMany(items);
}

async function seedCoupons() {
  await Coupon.insertMany([
    {
      code: 'FAIR10',
      type: 'percent',
      value: 10,
      minOrderAmount: 15,
      description: '10% off direct farm orders over $15',
      active: true,
    },
    {
      code: 'HARVEST5',
      type: 'fixed',
      value: 5,
      minOrderAmount: 25,
      description: '$5 off orders over $25',
      active: true,
    },
  ]);
}

async function seedMarketReferencePrices() {
  const refDate = new Date('2026-12-10T08:00:00Z');
  const sourceLabel = 'Regional Wholesale & Retail Produce Benchmark (Seeded Reference Dataset)';

  await MarketReferencePrice.insertMany([
    {
      categorySlug: 'vegetables',
      categoryName: 'Vegetables',
      productKey: 'vegetables-reference',
      displayName: 'Seasonal Heirloom & Field Vegetables',
      unit: '1 kg',
      marketLocation: 'Nashik Valley',
      referencePrice: 4.5,
      source: sourceLabel,
      referenceUpdatedAt: refDate,
      trend: 'rising',
      trendPct: 4.2,
      seasonalFactor: 1.04,
      historicalPrices: [
        { month: 'Jul', avgMarketPrice: 4.1, avgFarmPrice: 3.05 },
        { month: 'Aug', avgMarketPrice: 4.2, avgFarmPrice: 3.1 },
        { month: 'Sep', avgMarketPrice: 4.3, avgFarmPrice: 3.15 },
        { month: 'Oct', avgMarketPrice: 4.35, avgFarmPrice: 3.2 },
        { month: 'Nov', avgMarketPrice: 4.45, avgFarmPrice: 3.3 },
        { month: 'Dec', avgMarketPrice: 4.5, avgFarmPrice: 3.4 },
      ],
    },
    {
      categorySlug: 'fruits',
      categoryName: 'Fruits',
      productKey: 'fruits-reference',
      displayName: 'Orchard Apples & Seasonal Berries',
      unit: '1 kg',
      marketLocation: 'Shimla Foothills',
      referencePrice: 6.1,
      source: sourceLabel,
      referenceUpdatedAt: refDate,
      trend: 'stable',
      trendPct: 1.1,
      seasonalFactor: 1.0,
      historicalPrices: [
        { month: 'Jul', avgMarketPrice: 5.95, avgFarmPrice: 4.2 },
        { month: 'Aug', avgMarketPrice: 6.0, avgFarmPrice: 4.25 },
        { month: 'Sep', avgMarketPrice: 6.05, avgFarmPrice: 4.3 },
        { month: 'Oct', avgMarketPrice: 6.0, avgFarmPrice: 4.35 },
        { month: 'Nov', avgMarketPrice: 6.1, avgFarmPrice: 4.45 },
        { month: 'Dec', avgMarketPrice: 6.1, avgFarmPrice: 4.5 },
      ],
    },
    {
      categorySlug: 'grains',
      categoryName: 'Grains',
      productKey: 'grains-reference',
      displayName: 'Aged Heritage Rice & Whole Wheat',
      unit: '2 kg',
      marketLocation: 'Amritsar Plains',
      referencePrice: 8.5,
      source: sourceLabel,
      referenceUpdatedAt: refDate,
      trend: 'stable',
      trendPct: 0.6,
      seasonalFactor: 0.98,
      historicalPrices: [
        { month: 'Jul', avgMarketPrice: 8.35, avgFarmPrice: 6.0 },
        { month: 'Aug', avgMarketPrice: 8.4, avgFarmPrice: 6.05 },
        { month: 'Sep', avgMarketPrice: 8.4, avgFarmPrice: 6.1 },
        { month: 'Oct', avgMarketPrice: 8.45, avgFarmPrice: 6.15 },
        { month: 'Nov', avgMarketPrice: 8.5, avgFarmPrice: 6.2 },
        { month: 'Dec', avgMarketPrice: 8.5, avgFarmPrice: 6.2 },
      ],
    },
    {
      categorySlug: 'pulses',
      categoryName: 'Pulses',
      productKey: 'pulses-reference',
      displayName: 'Unpolished Lentils & Chickpeas',
      unit: '1.5 kg',
      marketLocation: 'Amritsar Plains',
      referencePrice: 6.9,
      source: sourceLabel,
      referenceUpdatedAt: refDate,
      trend: 'rising',
      trendPct: 2.9,
      seasonalFactor: 1.02,
      historicalPrices: [
        { month: 'Jul', avgMarketPrice: 6.5, avgFarmPrice: 4.65 },
        { month: 'Aug', avgMarketPrice: 6.6, avgFarmPrice: 4.7 },
        { month: 'Sep', avgMarketPrice: 6.7, avgFarmPrice: 4.75 },
        { month: 'Oct', avgMarketPrice: 6.75, avgFarmPrice: 4.8 },
        { month: 'Nov', avgMarketPrice: 6.85, avgFarmPrice: 4.85 },
        { month: 'Dec', avgMarketPrice: 6.9, avgFarmPrice: 4.9 },
      ],
    },
    {
      categorySlug: 'dairy',
      categoryName: 'Dairy',
      productKey: 'dairy-reference',
      displayName: 'Pasture-Raised A2 Milk & Cultured Butter',
      unit: '1 L + 200 g',
      marketLocation: 'Anand Meadowlands',
      referencePrice: 7.2,
      source: sourceLabel,
      referenceUpdatedAt: refDate,
      trend: 'stable',
      trendPct: 1.4,
      seasonalFactor: 1.0,
      historicalPrices: [
        { month: 'Jul', avgMarketPrice: 7.0, avgFarmPrice: 5.15 },
        { month: 'Aug', avgMarketPrice: 7.05, avgFarmPrice: 5.2 },
        { month: 'Sep', avgMarketPrice: 7.1, avgFarmPrice: 5.25 },
        { month: 'Oct', avgMarketPrice: 7.15, avgFarmPrice: 5.3 },
        { month: 'Nov', avgMarketPrice: 7.2, avgFarmPrice: 5.35 },
        { month: 'Dec', avgMarketPrice: 7.2, avgFarmPrice: 5.4 },
      ],
    },
  ]);
}

async function seedInitialStockHistory() {
  const prods = await Product.find().limit(6).lean();
  if (prods.length === 0) return;

  await StockHistory.insertMany(
    prods.map((p) => ({
      productId: p._id,
      farmerId: p.farmerId,
      productName: p.name,
      previousStock: 0,
      newStock: p.stock,
      change: p.stock,
      reason: 'Initial harvest batch stocked',
    }))
  );
}

async function bootstrapAdminFromEnv() {
  const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL);
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = String(process.env.ADMIN_NAME || 'Platform Administrator').trim();
  const adminMobile = normalizeMobile(process.env.ADMIN_MOBILE || '');

  if (!adminEmail || !adminPassword || !adminMobile) {
    return;
  }

  const existing = await User.findOne({
    $or: [{ email: adminEmail }, { mobileNumber: adminMobile }],
  });
  if (existing) return;

  const passwordHash = await hashPassword(adminPassword);
  await User.create({
    name: adminName,
    mobileNumber: adminMobile,
    email: adminEmail,
    passwordHash,
    role: 'admin',
    address: 'Platform Operations',
    mobileVerified: true,
  });
}

async function seedInitialCatalog() {
  await Category.insertMany([
    {
      slug: 'vegetables',
      name: 'Vegetables',
      tagline: 'Picked before dawn',
      description:
        'Crisp seasonal greens, vine-ripened tomatoes, and earthy roots harvested hours before dispatch.',
      imageUrl: '/images/prod-tomatoes.jpg',
      sortOrder: 1,
    },
    {
      slug: 'fruits',
      name: 'Fruits',
      tagline: 'Tree-ripened sweetness',
      description:
        'Orchard apples, berries, and sun-kissed seasonal harvests without cold-storage wax.',
      imageUrl: '/images/prod-apples.jpg',
      sortOrder: 2,
    },
    {
      slug: 'grains',
      name: 'Grains',
      tagline: 'Single-origin harvests',
      description:
        'Stone-milled heirloom wheat, aged aromatic basmati, and unpolished millets.',
      imageUrl: '/images/prod-grains.jpg',
      sortOrder: 3,
    },
    {
      slug: 'pulses',
      name: 'Pulses',
      tagline: 'Protein-rich staples',
      description:
        'Sun-dried red lentils, kabuli chickpeas, and heritage beans cleaned on the farm.',
      imageUrl: '/images/prod-pulses.jpg',
      sortOrder: 4,
    },
    {
      slug: 'dairy',
      name: 'Dairy',
      tagline: 'Pasture-raised & pure',
      description:
        'Grass-fed A2 glass-bottled milk, cultured farmhouse butter, and small-batch paneer.',
      imageUrl: '/images/prod-dairy.jpg',
      sortOrder: 5,
    },
  ]);

  const farmers = await Farmer.insertMany([
    {
      name: 'Rajesh Kulkarni',
      farmName: 'Sahyadri Green Acre',
      location: 'Nashik Valley',
      region: 'Western Ghats',
      specialty: 'Heirloom Vegetables & Greens',
      yearsFarming: 18,
      story:
        'Transitioned 14 acres to regenerative drip-irrigated farming. Cuts middlemen completely by packing harvest crates directly at sunrise.',
      avatarUrl: '/images/farmer-1.jpg',
      verified: true,
      rating: 4.9,
      totalHarvests: 420,
      fairSharePct: 89,
      badges: ['Regenerative Certified', 'Zero-Pesticide'],
    },
    {
      name: 'Elena Vance',
      farmName: 'Meadowbrook Heritage Orchards',
      location: 'Shimla Foothills',
      region: 'Himachal Belt',
      specialty: 'Orchard Fruits & Berries',
      yearsFarming: 12,
      story:
        'Third-generation orchardist growing crisp Honeycrisp apples, pears, and mountain strawberries with natural compost mulching.',
      avatarUrl: '/images/farmer-2.jpg',
      verified: true,
      rating: 4.95,
      totalHarvests: 315,
      fairSharePct: 88,
      badges: ['IPM Certified', 'Direct Orchard'],
    },
    {
      name: 'Harpreet Singh Gill',
      farmName: 'Golden Furrow Collective',
      location: 'Amritsar Plains',
      region: 'Punjab',
      specialty: 'Heritage Grains & Pulses',
      yearsFarming: 29,
      story:
        'Leads a 12-family smallholder cooperative preserving traditional low-water wheat, aged basmati, and sun-cured lentils.',
      avatarUrl: '/images/farmer-3.jpg',
      verified: true,
      rating: 4.88,
      totalHarvests: 680,
      fairSharePct: 90,
      badges: ['Co-op Founder', 'Heirloom Seeds'],
    },
    {
      name: 'Meera Deshmukh',
      farmName: 'Cloverbell Pasture Dairy',
      location: 'Anand Meadowlands',
      region: 'Gujarat',
      specialty: 'Grass-Fed A2 Dairy',
      yearsFarming: 15,
      story:
        'Milks free-grazing Gir cows before 5 AM, bottling raw-chilled A2 milk in returnable glass within two hours.',
      avatarUrl: '/images/prod-dairy.jpg',
      verified: true,
      rating: 4.92,
      totalHarvests: 540,
      fairSharePct: 87,
      badges: ['Grass-Fed A2', 'Glass Returnable'],
    },
  ]);

  const [f1, f2, f3, f4] = farmers;

  const products = await Product.insertMany([
    {
      slug: 'heirloom-vine-tomatoes',
      name: 'Heirloom Vine Tomatoes',
      categorySlug: 'vegetables',
      categoryName: 'Vegetables',
      farmerId: f1._id,
      price: 3.4,
      marketPrice: 4.8,
      unit: '1 kg basket',
      stock: 42,
      lowStockThreshold: 10,
      soldCount: 164,
      harvestWindow: 'Harvested 5:30 AM Today',
      origin: 'Nashik Valley',
      description:
        'Sun-ripened red and golden heirloom tomatoes burst with sweet acidity. Never refrigerated in transit.',
      imageUrl: '/images/prod-tomatoes.jpg',
      isFeatured: true,
      rating: 4.9,
      reviewsCount: 148,
      organic: true,
    },
    {
      slug: 'organic-baby-spinach-kale',
      name: 'Organic Baby Spinach & Kale Bundle',
      categorySlug: 'vegetables',
      categoryName: 'Vegetables',
      farmerId: f1._id,
      price: 2.6,
      marketPrice: 3.9,
      unit: '500 g twin bunch',
      stock: 8,
      lowStockThreshold: 12,
      soldCount: 122,
      harvestWindow: 'Harvested Dawn Today',
      origin: 'Nashik Valley',
      description:
        'Crisp, triple-rinsed spring water greens tied in twine, rich in iron and vibrant crunch.',
      imageUrl: '/images/prod-spinach.jpg',
      isFeatured: true,
      rating: 4.8,
      reviewsCount: 96,
      organic: true,
    },
    {
      slug: 'rainbow-heirloom-carrots',
      name: 'Rainbow Heirloom Carrots',
      categorySlug: 'vegetables',
      categoryName: 'Vegetables',
      farmerId: f1._id,
      price: 2.9,
      marketPrice: 4.2,
      unit: '1 kg bunch',
      stock: 29,
      lowStockThreshold: 10,
      soldCount: 98,
      harvestWindow: 'Pulled Yesterday Evening',
      origin: 'Nashik Valley',
      description:
        'Sweet earthy purple, golden, and classic orange carrots pulled fresh with leafy tops intact.',
      imageUrl: '/images/prod-carrots.jpg',
      isFeatured: true,
      rating: 4.9,
      reviewsCount: 82,
      organic: true,
    },
    {
      slug: 'honeycrisp-orchard-apples',
      name: 'Mountain Honeycrisp Apples',
      categorySlug: 'fruits',
      categoryName: 'Fruits',
      farmerId: f2._id,
      price: 4.5,
      marketPrice: 6.4,
      unit: '1.5 kg crate',
      stock: 50,
      lowStockThreshold: 10,
      soldCount: 210,
      harvestWindow: 'Picked 48h Ago',
      origin: 'Shimla Foothills',
      description:
        'Snappy, ultra-juicy mountain apples grown without synthetic wax coatings or long-term cold storage.',
      imageUrl: '/images/prod-apples.jpg',
      isFeatured: true,
      rating: 4.95,
      reviewsCount: 214,
      organic: true,
    },
    {
      slug: 'mountain-strawberries',
      name: 'Sun-Ripened Strawberries',
      categorySlug: 'fruits',
      categoryName: 'Fruits',
      farmerId: f2._id,
      price: 3.8,
      marketPrice: 5.5,
      unit: '400 g punnet',
      stock: 7,
      lowStockThreshold: 10,
      soldCount: 175,
      harvestWindow: 'Picked 6:00 AM Today',
      origin: 'Shimla Foothills',
      description:
        'Fragrant, ruby-red berries picked fully ripe on the plant and packed in breathable kraft punnets.',
      imageUrl: '/images/prod-strawberries.jpg',
      isFeatured: true,
      rating: 4.9,
      reviewsCount: 173,
      organic: true,
    },
    {
      slug: 'heritage-aged-basmati',
      name: '2-Year Aged Heritage Basmati & Wheat',
      categorySlug: 'grains',
      categoryName: 'Grains',
      farmerId: f3._id,
      price: 6.2,
      marketPrice: 8.5,
      unit: '2 kg burlap sack',
      stock: 65,
      lowStockThreshold: 15,
      soldCount: 140,
      harvestWindow: 'Autumn Reserve Harvest',
      origin: 'Amritsar Plains',
      description:
        'Single-origin aromatic long-grain basmati and whole khapli wheat from smallholder plots.',
      imageUrl: '/images/prod-grains.jpg',
      isFeatured: true,
      rating: 4.9,
      reviewsCount: 131,
      organic: true,
    },
    {
      slug: 'trio-organic-pulses',
      name: 'Heirloom Red Lentils & Chickpeas Trio',
      categorySlug: 'pulses',
      categoryName: 'Pulses',
      farmerId: f3._id,
      price: 4.9,
      marketPrice: 6.9,
      unit: '1.5 kg pack',
      stock: 54,
      lowStockThreshold: 12,
      soldCount: 118,
      harvestWindow: 'Sun-Cured This Month',
      origin: 'Amritsar Plains',
      description:
        'Unpolished, fast-cooking red masoor lentils, kabuli chickpeas, and green moong cleaned without mineral oil.',
      imageUrl: '/images/prod-pulses.jpg',
      isFeatured: true,
      rating: 4.85,
      reviewsCount: 109,
      organic: true,
    },
    {
      slug: 'pasture-a2-milk-butter',
      name: 'Pasture-Raised A2 Milk & Cultured Butter',
      categorySlug: 'dairy',
      categoryName: 'Dairy',
      farmerId: f4._id,
      price: 5.4,
      marketPrice: 7.2,
      unit: '1 L glass + 200 g',
      stock: 31,
      lowStockThreshold: 10,
      soldCount: 245,
      harvestWindow: 'Milked 4:45 AM Today',
      origin: 'Anand Meadowlands',
      description:
        'Cream-top grass-fed A2 milk in returnable glass bottles paired with slow-churned golden bilona butter.',
      imageUrl: '/images/prod-dairy.jpg',
      isFeatured: true,
      rating: 4.96,
      reviewsCount: 268,
      organic: true,
    },
    {
      slug: 'rescue-imperfect-harvest-box',
      name: 'Smart Rescue: Bumper Harvest Box (5 kg)',
      categorySlug: 'vegetables',
      categoryName: 'Vegetables',
      farmerId: f1._id,
      price: 7.9,
      marketPrice: 15.8,
      unit: '5 kg mixed crate',
      stock: 14,
      lowStockThreshold: 6,
      soldCount: 186,
      harvestWindow: 'Same-Day Rescue Dispatch',
      origin: 'Nashik Valley',
      description:
        'Curvy carrots, twin tomatoes, oversized peppers, and surplus greens—100% peak flavor rescued from cosmetic rejection.',
      imageUrl: '/images/rescue-harvest.jpg',
      isFeatured: false,
      isRescue: true,
      rescueDiscountPct: 50,
      rescueReason: 'Cosmetic Imperfections & Bumper Crop',
      rescueExpiresHours: 11,
      rating: 4.92,
      reviewsCount: 192,
      organic: true,
    },
    {
      slug: 'rescue-orchard-seconds-apples',
      name: 'Smart Rescue: Spotted Orchard Apples & Pears',
      categorySlug: 'fruits',
      categoryName: 'Fruits',
      farmerId: f2._id,
      price: 3.9,
      marketPrice: 7.2,
      unit: '2.5 kg sack',
      stock: 9,
      lowStockThreshold: 8,
      soldCount: 92,
      harvestWindow: 'Rescue Within 18h',
      origin: 'Shimla Foothills',
      description:
        'Sweet tree-ripened apples and pears with minor hail freckles—ideal for snacking, baking, and fresh juice.',
      imageUrl: '/images/prod-apples.jpg',
      isFeatured: false,
      isRescue: true,
      rescueDiscountPct: 46,
      rescueReason: 'Minor Hail Freckles — Peak Sweetness',
      rescueExpiresHours: 16,
      rating: 4.88,
      reviewsCount: 84,
      organic: true,
    },
    {
      slug: 'rescue-surplus-greens-bundle',
      name: 'Smart Rescue: Chef Surplus Greens Crate',
      categorySlug: 'vegetables',
      categoryName: 'Vegetables',
      farmerId: f1._id,
      price: 3.2,
      marketPrice: 6.0,
      unit: '1.2 kg bundle',
      stock: 7,
      lowStockThreshold: 8,
      soldCount: 68,
      harvestWindow: 'Cut 5:00 AM Today',
      origin: 'Nashik Valley',
      description:
        'Extra morning cut after restaurant orders closed—crisp kale, baby spinach, and herbs ready for immediate kitchen use.',
      imageUrl: '/images/prod-spinach.jpg',
      isFeatured: false,
      isRescue: true,
      rescueDiscountPct: 47,
      rescueReason: 'Post-Harvest Morning Surplus',
      rescueExpiresHours: 8,
      rating: 4.85,
      reviewsCount: 61,
      organic: true,
    },
    {
      slug: 'rescue-fresh-churned-butter-lot',
      name: 'Smart Rescue: Short-Dated Cultured Butter & Milk',
      categorySlug: 'dairy',
      categoryName: 'Dairy',
      farmerId: f4._id,
      price: 4.1,
      marketPrice: 7.4,
      unit: '1 L + 200 g pack',
      stock: 6,
      lowStockThreshold: 8,
      soldCount: 79,
      harvestWindow: 'Chilled 5:00 AM Today',
      origin: 'Anand Meadowlands',
      description:
        'Small-batch farmhouse dairy from extra morning milking—consume within 4 days for peak creamy richness.',
      imageUrl: '/images/prod-dairy.jpg',
      isFeatured: false,
      isRescue: true,
      rescueDiscountPct: 45,
      rescueReason: 'Extra Morning Milking Surplus',
      rescueExpiresHours: 9,
      rating: 4.94,
      reviewsCount: 73,
      organic: true,
    },
  ]);

  // Seed realistic historical orders, harvests, reviews, and notifications across the seeded farms
  const now = new Date();
  const monthsAgo = (m) => {
    const d = new Date(now);
    d.setMonth(d.getMonth() - m);
    return d;
  };
  const daysFromNow = (days) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d;
  };

  await Order.insertMany([
    {
      orderCode: 'FFP-2026-841',
      customerName: 'Priya Menon',
      customerEmail: 'priya.menon@example.com',
      deliveryAddress: '14 Maple Residency, Indiranagar',
      items: [
        {
          productId: products[0]._id,
          farmerId: f1._id,
          name: products[0].name,
          imageUrl: products[0].imageUrl,
          quantity: 4,
          unitPrice: 3.4,
          lineTotal: 13.6,
          farmerPayout: 12.1,
        },
        {
          productId: products[8]._id,
          farmerId: f1._id,
          name: products[8].name,
          imageUrl: products[8].imageUrl,
          quantity: 2,
          unitPrice: 7.9,
          lineTotal: 15.8,
          farmerPayout: 14.06,
        },
      ],
      totalAmount: 29.4,
      farmerPayout: 26.16,
      status: 'pending',
      createdAt: monthsAgo(0),
      updatedAt: monthsAgo(0),
    },
    {
      orderCode: 'FFP-2026-839',
      customerName: 'Marcus Thorne',
      customerEmail: 'marcus.t@example.com',
      deliveryAddress: '88 Oak Creek Way',
      items: [
        {
          productId: products[1]._id,
          farmerId: f1._id,
          name: products[1].name,
          imageUrl: products[1].imageUrl,
          quantity: 5,
          unitPrice: 2.6,
          lineTotal: 13.0,
          farmerPayout: 11.57,
        },
      ],
      totalAmount: 13.0,
      farmerPayout: 11.57,
      paymentMethod: 'test_gateway',
      paymentStatus: 'paid',
      status: 'preparing',
      createdAt: monthsAgo(0),
      updatedAt: monthsAgo(0),
    },
    {
      orderCode: 'FFP-2026-792',
      customerName: 'Kavita Rao',
      customerEmail: 'kavita.rao@example.com',
      deliveryAddress: '205 Blossom Lane',
      items: [
        {
          productId: products[2]._id,
          farmerId: f1._id,
          name: products[2].name,
          imageUrl: products[2].imageUrl,
          quantity: 8,
          unitPrice: 2.9,
          lineTotal: 23.2,
          farmerPayout: 20.65,
        },
      ],
      totalAmount: 23.2,
      farmerPayout: 20.65,
      paymentMethod: 'test_gateway',
      paymentStatus: 'paid',
      status: 'completed',
      createdAt: monthsAgo(1),
      updatedAt: monthsAgo(1),
    },
    {
      orderCode: 'FFP-2026-710',
      customerName: 'Arjun Nair',
      customerEmail: 'arjun.nair@example.com',
      deliveryAddress: '9 Cedar Avenue',
      items: [
        {
          productId: products[3]._id,
          farmerId: f2._id,
          name: products[3].name,
          imageUrl: products[3].imageUrl,
          quantity: 6,
          unitPrice: 4.5,
          lineTotal: 27.0,
          farmerPayout: 23.76,
        },
      ],
      totalAmount: 27.0,
      farmerPayout: 23.76,
      paymentMethod: 'cod',
      paymentStatus: 'pending_cod',
      status: 'completed',
      createdAt: monthsAgo(2),
      updatedAt: monthsAgo(2),
    },
  ]);

  await HarvestSchedule.insertMany([
    {
      farmerId: f1._id,
      cropName: 'Heirloom Beefsteak Tomatoes',
      categorySlug: 'vegetables',
      plotName: 'Terrace Plot B2',
      harvestDate: daysFromNow(1),
      expectedYieldKg: 140,
      status: 'ready',
      notes: 'Early morning harvest scheduled at 5:00 AM for weekend crates.',
    },
    {
      farmerId: f1._id,
      cropName: 'Organic Baby Spinach',
      categorySlug: 'vegetables',
      plotName: 'Shadehouse Row 4',
      harvestDate: daysFromNow(3),
      expectedYieldKg: 65,
      status: 'scheduled',
      notes: 'Low-stock replenishment batch.',
    },
    {
      farmerId: f2._id,
      cropName: 'Mountain Honeycrisp Apples',
      categorySlug: 'fruits',
      plotName: 'North Ridge Orchard',
      harvestDate: daysFromNow(2),
      expectedYieldKg: 210,
      status: 'ready',
      notes: 'Peak sugar brix reached after cool mountain nights.',
    },
  ]);

  await Review.insertMany([
    {
      farmerId: f1._id,
      productId: products[0]._id,
      productName: products[0].name,
      customerName: 'Priya Menon',
      rating: 5,
      comment:
        'Unbelievable vine aroma and zero bruising. Easily the freshest tomatoes we have ordered all year.',
      verifiedPurchase: true,
    },
    {
      farmerId: f1._id,
      productId: products[8]._id,
      productName: products[8].name,
      customerName: 'Marcus Thorne',
      rating: 5,
      comment:
        'The Smart Rescue bumper box lasted our family an entire week and tasted incredible.',
      verifiedPurchase: true,
    },
    {
      farmerId: f2._id,
      productId: products[3]._id,
      productName: products[3].name,
      customerName: 'Arjun Nair',
      rating: 5,
      comment: 'Crisp, juicy, and zero wax coating. Worth every cent.',
      verifiedPurchase: true,
    },
  ]);

  await Notification.insertMany([
    {
      farmerId: f1._id,
      type: 'low_stock',
      title: 'Low Stock Alert: Organic Baby Spinach & Kale',
      message: 'Only 8 twin bunches remaining (threshold: 12). Schedule restock or pause listing.',
      isRead: false,
    },
    {
      farmerId: f1._id,
      type: 'order',
      title: 'New Direct Order FFP-2026-841',
      message: 'Priya Menon ordered 4x Heirloom Vine Tomatoes & 2x Bumper Harvest Box ($26.16 net payout).',
      isRead: false,
    },
    {
      farmerId: f1._id,
      type: 'harvest',
      title: 'Upcoming Harvest Tomorrow (5:00 AM)',
      message: 'Terrace Plot B2 (Heirloom Beefsteak Tomatoes, ~140 kg) is marked ready to pick.',
      isRead: false,
    },
  ]);
}
