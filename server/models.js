import mongoose from 'mongoose';

const { Schema } = mongoose;

const categorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    tagline: { type: String, required: true },
    description: { type: String, required: true },
    imageUrl: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const farmerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    farmName: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    region: { type: String, default: '' },
    specialty: { type: String, default: '' },
    yearsFarming: { type: Number, default: 1 },
    story: { type: String, default: '' },
    avatarUrl: { type: String, default: '/images/farmer-1.jpg' },
    verified: { type: Boolean, default: true },
    rating: { type: Number, default: 4.9 },
    totalHarvests: { type: Number, default: 0 },
    fairSharePct: { type: Number, default: 88 },
    badges: { type: [String], default: [] },
  },
  { timestamps: true }
);

const productSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    categorySlug: { type: String, required: true, index: true },
    categoryName: { type: String, required: true },
    farmerId: { type: Schema.Types.ObjectId, ref: 'Farmer', required: true, index: true },
    price: { type: Number, required: true, min: 0.1 },
    marketPrice: { type: Number, required: true, min: 0.1 },
    unit: { type: String, required: true },
    unitType: { type: String, default: 'kg' },
    stock: { type: Number, default: 25, min: 0 },
    reservedStock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 1 },
    isActive: { type: Boolean, default: true, index: true },
    approvalStatus: {
      type: String,
      enum: ['approved', 'pending_approval', 'rejected'],
      default: 'approved',
      index: true,
    },
    approvalNote: { type: String, default: '' },
    availabilityStatus: {
      type: String,
      enum: ['available', 'out_of_stock', 'paused', 'draft'],
      default: 'available',
      index: true,
    },
    soldCount: { type: Number, default: 0 },
    harvestDate: { type: Date, default: Date.now },
    harvestWindow: { type: String, default: 'Harvested Fresh Today' },
    freshnessInfo: {
      type: String,
      default: 'Best enjoyed within 4–5 days when refrigerated',
    },
    origin: { type: String, default: '' },
    farmingMethod: { type: String, default: 'Organic' },
    description: { type: String, default: '' },
    imageUrl: { type: String, required: true },
    images: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: true },
    isRescue: { type: Boolean, default: false, index: true },
    rescueApprovedByFarmer: { type: Boolean, default: true },
    safetyStatus: {
      type: String,
      enum: ['fresh_safe', 'inspecting', 'spoiled_withdrawn'],
      default: 'fresh_safe',
      index: true,
    },
    rescueDiscountPct: { type: Number, default: 0 },
    rescueReason: { type: String, default: null },
    rescueExpiresHours: { type: Number, default: null },
    rescueExpiresAt: { type: Date, default: null },
    rating: { type: Number, default: 4.9 },
    reviewsCount: { type: Number, default: 0 },
    organic: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    mobileNumber: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'farmer', 'admin'], default: 'customer' },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    address: { type: String, default: '' },
    mobileVerified: { type: Boolean, default: false },
    notificationPreferences: {
      orderUpdates: { type: Boolean, default: true },
      harvestAlerts: { type: Boolean, default: true },
      rescueDeals: { type: Boolean, default: true },
      groupBuys: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

const farmerProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    farmerId: { type: Schema.Types.ObjectId, ref: 'Farmer', required: true },
    farmName: { type: String, required: true, trim: true },
    farmLocation: { type: String, required: true, trim: true },
    farmingExperience: { type: Number, default: 0 },
    productCategories: { type: [String], default: [] },
    verificationStatus: { type: String, enum: ['pending', 'verified'], default: 'pending' },
  },
  { timestamps: true }
);

const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    farmerId: { type: Schema.Types.ObjectId, ref: 'Farmer', required: true, index: true },
    name: { type: String, required: true },
    unit: { type: String, default: '1 kg' },
    imageUrl: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    lineTotal: { type: Number, required: true },
    farmerPayout: { type: Number, required: true },
  },
  { _id: false }
);

const orderStatusHistorySchema = new Schema(
  {
    status: { type: String, required: true },
    message: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    orderCode: { type: String, required: true, unique: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    groupBuyId: { type: Schema.Types.ObjectId, ref: 'GroupBuy', default: null },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true, lowercase: true },
    customerMobile: { type: String, default: '' },
    deliveryAddress: { type: String, required: true },
    items: { type: [orderItemSchema], required: true },
    subtotalAmount: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String, default: null },
    totalAmount: { type: Number, required: true },
    platformCommission: { type: Number, default: 0 },
    paymentProcessingFee: { type: Number, default: 0 },
    handlingDeductions: { type: Number, default: 0 },
    otherDeductions: { type: Number, default: 0 },
    farmerPayout: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ['cod', 'upi', 'card', 'netbanking', 'test_gateway'],
      default: 'cod',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending_cod', 'paid', 'failed', 'refunded'],
      default: 'pending_cod',
    },
    paymentIntentId: { type: String, default: null },
    transactionId: { type: String, default: null },
    refundStatus: {
      type: String,
      enum: ['none', 'pending', 'processed'],
      default: 'none',
    },
    status: {
      type: String,
      enum: [
        'pending',
        'accepted',
        'rejected',
        'preparing',
        'ready_for_pickup',
        'out_for_delivery',
        'completed',
      ],
      default: 'pending',
    },
    rejectionReason: { type: String, default: '' },
    estimatedDeliveryAt: { type: Date, default: null },
    deliveryPartner: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      vehicleType: { type: String, default: '' },
      assignedAt: { type: Date, default: null },
    },
    statusHistory: { type: [orderStatusHistorySchema], default: [] },
  },
  { timestamps: true }
);

const paymentIntentSchema = new Schema(
  {
    intentCode: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    customerEmail: { type: String, default: '', lowercase: true },
    amount: { type: Number, required: true, min: 0.1 },
    currency: { type: String, default: 'USD' },
    paymentMethod: {
      type: String,
      enum: ['upi', 'card', 'netbanking', 'cod', 'test_gateway'],
      default: 'upi',
    },
    provider: { type: String, default: 'test_gateway' },
    mode: { type: String, enum: ['test', 'live'], default: 'test' },
    maskedSummary: { type: String, default: '' },
    status: {
      type: String,
      enum: ['requires_confirmation', 'succeeded', 'failed'],
      default: 'requires_confirmation',
    },
    refundStatus: {
      type: String,
      enum: ['none', 'pending', 'processed'],
      default: 'none',
    },
    failureReason: { type: String, default: '' },
    transactionRef: { type: String, default: null },
    signatureHash: { type: String, default: null },
    orderCode: { type: String, default: null },
    confirmedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const groupBuyParticipantSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true, lowercase: true },
    customerMobile: { type: String, required: true },
    deliveryAddress: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    joinedAt: { type: Date, default: Date.now },
    orderCode: { type: String, default: null },
    refundStatus: {
      type: String,
      enum: ['none', 'not_charged', 'refund_pending', 'refunded'],
      default: 'not_charged',
    },
  },
  { _id: true }
);

const groupBuySchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    farmerId: { type: Schema.Types.ObjectId, ref: 'Farmer', required: true, index: true },
    title: { type: String, required: true, trim: true },
    targetQuantity: { type: Number, required: true, min: 2 },
    reservedQuantity: { type: Number, default: 0, min: 0 },
    minOrderQuantity: { type: Number, default: 1, min: 1 },
    groupDiscountPct: { type: Number, required: true, min: 5, max: 60 },
    groupPrice: { type: Number, required: true, min: 0.1 },
    regularPrice: { type: Number, required: true, min: 0.1 },
    joiningDeadline: { type: Date, required: true },
    status: {
      type: String,
      enum: ['open', 'achieved', 'expired', 'cancelled'],
      default: 'open',
      index: true,
    },
    cancellationReason: { type: String, default: '' },
    closedAt: { type: Date, default: null },
    participants: { type: [groupBuyParticipantSchema], default: [] },
  },
  { timestamps: true }
);

const complaintSchema = new Schema(
  {
    referenceId: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true, lowercase: true },
    userRole: { type: String, default: 'customer' },
    category: {
      type: String,
      enum: [
        'Product Quality',
        'Delivery Delay',
        'Payment / Refund',
        'Pricing Discrepancy',
        'Farmer / Account Issue',
        'Other',
      ],
      required: true,
    },
    orderCode: { type: String, default: '' },
    description: { type: String, required: true },
    supportingImageUrl: { type: String, default: '' },
    status: {
      type: String,
      enum: ['open', 'in_review', 'resolved', 'dismissed'],
      default: 'open',
      index: true,
    },
    adminResolutionNote: { type: String, default: '' },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const couponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ['percent', 'fixed'], required: true },
    value: { type: Number, required: true, min: 1 },
    minOrderAmount: { type: Number, default: 0 },
    description: { type: String, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const stockHistorySchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    farmerId: { type: Schema.Types.ObjectId, ref: 'Farmer', required: true, index: true },
    productName: { type: String, required: true },
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    change: { type: Number, required: true },
    reason: { type: String, required: true },
    orderCode: { type: String, default: null },
  },
  { timestamps: true }
);

const harvestScheduleSchema = new Schema(
  {
    farmerId: { type: Schema.Types.ObjectId, ref: 'Farmer', required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    cropName: { type: String, required: true, trim: true },
    categorySlug: { type: String, required: true },
    plotName: { type: String, default: 'Main Plot' },
    harvestDate: { type: Date, required: true },
    actualHarvestDate: { type: Date, default: null },
    expectedYieldKg: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ['scheduled', 'ready', 'harvested'], default: 'scheduled' },
    preBookingEnabled: { type: Boolean, default: true },
    preBookedKg: { type: Number, default: 0, min: 0 },
    unitPrice: { type: Number, default: 3.5 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

const marketReferencePriceSchema = new Schema(
  {
    categorySlug: { type: String, required: true, index: true },
    categoryName: { type: String, required: true },
    productKey: { type: String, required: true, unique: true },
    displayName: { type: String, required: true },
    unit: { type: String, required: true },
    marketLocation: { type: String, required: true },
    referencePrice: { type: Number, required: true },
    source: { type: String, required: true },
    referenceUpdatedAt: { type: Date, required: true },
    trend: { type: String, enum: ['rising', 'stable', 'seasonal_dip'], default: 'stable' },
    trendPct: { type: Number, default: 0 },
    seasonalFactor: { type: Number, default: 1.0 },
    historicalPrices: [
      {
        month: String,
        avgMarketPrice: Number,
        avgFarmPrice: Number,
      },
    ],
  },
  { timestamps: true }
);

const reviewSchema = new Schema(
  {
    farmerId: { type: Schema.Types.ObjectId, ref: 'Farmer', required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    customerName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    farmerRating: { type: Number, default: 5, min: 1, max: 5 },
    comment: { type: String, required: true },
    farmerReply: { type: String, default: '' },
    repliedAt: { type: Date, default: null },
    verifiedPurchase: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const notificationSchema = new Schema(
  {
    farmerId: { type: Schema.Types.ObjectId, ref: 'Farmer', default: null, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    customerEmail: { type: String, default: null, lowercase: true, index: true },
    targetRole: {
      type: String,
      enum: ['all', 'customer', 'farmer', 'admin', null],
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: ['order', 'payment', 'low_stock', 'harvest', 'discount', 'review', 'complaint', 'system'],
      default: 'system',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const otpVerificationSchema = new Schema(
  {
    mobileNumber: { type: String, required: true, index: true },
    purpose: { type: String, default: 'register' },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
    verificationTokenHash: { type: String, default: null },
  },
  { timestamps: true }
);

const passwordResetSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    used: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const revokedTokenSchema = new Schema({
  jti: { type: String, required: true, unique: true },
  expiresAt: { type: Number, required: true },
});

const farmerApplicationSchema = new Schema(
  {
    fullName: { type: String, required: true },
    farmName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    location: { type: String, required: true },
    farmSizeAcres: { type: String, required: true },
    categories: { type: String, required: true },
    practiceType: { type: String, required: true },
    notes: { type: String, default: '' },
    status: { type: String, default: 'pending_review' },
  },
  { timestamps: true }
);

const contactMessageSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
  },
  { timestamps: true }
);

const newsletterSubscriberSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
  },
  { timestamps: true }
);

const wishlistSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    productIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  },
  { timestamps: true }
);

export const Category = mongoose.model('Category', categorySchema);
export const Farmer = mongoose.model('Farmer', farmerSchema);
export const Product = mongoose.model('Product', productSchema);
export const User = mongoose.model('User', userSchema);
export const FarmerProfile = mongoose.model('FarmerProfile', farmerProfileSchema);
export const Order = mongoose.model('Order', orderSchema);
export const PaymentIntent = mongoose.model('PaymentIntent', paymentIntentSchema);
export const GroupBuy = mongoose.model('GroupBuy', groupBuySchema);
export const Complaint = mongoose.model('Complaint', complaintSchema);
export const Coupon = mongoose.model('Coupon', couponSchema);
export const StockHistory = mongoose.model('StockHistory', stockHistorySchema);
export const HarvestSchedule = mongoose.model('HarvestSchedule', harvestScheduleSchema);
export const MarketReferencePrice = mongoose.model('MarketReferencePrice', marketReferencePriceSchema);
export const Review = mongoose.model('Review', reviewSchema);
export const Notification = mongoose.model('Notification', notificationSchema);
export const OtpVerification = mongoose.model('OtpVerification', otpVerificationSchema);
export const PasswordReset = mongoose.model('PasswordReset', passwordResetSchema);
export const RevokedToken = mongoose.model('RevokedToken', revokedTokenSchema);
export const FarmerApplication = mongoose.model('FarmerApplication', farmerApplicationSchema);
export const ContactMessage = mongoose.model('ContactMessage', contactMessageSchema);
export const NewsletterSubscriber = mongoose.model('NewsletterSubscriber', newsletterSubscriberSchema);
export const Wishlist = mongoose.model('Wishlist', wishlistSchema);
