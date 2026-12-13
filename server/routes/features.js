import crypto from 'node:crypto';
import express from 'express';
import multer from 'multer';
import { getJwtSecret } from '../auth.js';
import { isCloudinaryConfigured, uploadBufferToCloudinary } from '../cloudinary.js';
import { runWithOptionalTransaction } from '../db.js';
import { authenticateOptional, requireAuth, requireRole } from '../middleware/auth.js';
import {
  Complaint,
  Coupon,
  Farmer,
  FarmerProfile,
  GroupBuy,
  Notification,
  Order,
  PaymentIntent,
  Product,
  StockHistory,
  User,
} from '../models.js';
import { calculateOrderLedgerBreakdown } from '../payoutLedger.js';

const router = express.Router();

const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
    }
    return cb(null, true);
  },
});

const REGIONAL_HUB_COORDS = {
  'nashik valley': { lat: 19.9975, lng: 73.7898, label: 'Nashik Valley Farm Hub' },
  'shimla foothills': { lat: 31.1048, lng: 77.1734, label: 'Shimla Foothills Orchard Hub' },
  'amritsar plains': { lat: 31.634, lng: 74.8723, label: 'Amritsar Plains Co-op Hub' },
  'anand meadowlands': { lat: 22.5645, lng: 72.9289, label: 'Anand Meadowlands Dairy Hub' },
  'kaveri basin': { lat: 10.787, lng: 79.1378, label: 'Kaveri Basin Farm Hub' },
  coimbatore: { lat: 11.0168, lng: 76.9558, label: 'Coimbatore Farm Hub' },
};

function resolveRegionalCoords(locationText) {
  const key = String(locationText || '').trim().toLowerCase();
  for (const [k, coords] of Object.entries(REGIONAL_HUB_COORDS)) {
    if (key.includes(k)) return coords;
  }
  return null;
}

function isPaymentGatewayConfigured() {
  return Boolean(
    process.env.PAYMENT_GATEWAY_PROVIDER?.trim() &&
      process.env.PAYMENT_GATEWAY_KEY_SECRET?.trim()
  );
}

function getGatewaySecret() {
  return process.env.PAYMENT_GATEWAY_KEY_SECRET?.trim() || getJwtSecret();
}

function computeGatewaySignature(intentCode, amount) {
  return crypto
    .createHmac('sha256', getGatewaySecret())
    .update(`${intentCode}:${Number(amount).toFixed(2)}`)
    .digest('hex');
}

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
    throw new Error(
      `Coupon ${coupon.code} requires a minimum subtotal of $${coupon.minOrderAmount.toFixed(2)}.`
    );
  }

  const discount =
    coupon.type === 'percent'
      ? Number(((subtotal * coupon.value) / 100).toFixed(2))
      : Number(Math.min(subtotal, coupon.value).toFixed(2));

  return { coupon, discountAmount: discount };
}

// ============================================================================
// FEATURE B: GROUP BUYING (with MongoDB transaction & stock reservation)
// ============================================================================
async function expireOverdueGroupBuys() {
  const now = new Date();
  const overdue = await GroupBuy.find({
    status: 'open',
    joiningDeadline: { $lt: now },
  });

  for (const gb of overdue) {
    await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const locked = await GroupBuy.findOneAndUpdate(
        { _id: gb._id, status: 'open' },
        {
          $set: {
            status: 'expired',
            closedAt: now,
            cancellationReason: 'Deadline reached before minimum target quantity was achieved.',
          },
        },
        { new: true, ...opts }
      );
      if (!locked) return;

      for (const p of locked.participants) {
        p.refundStatus = 'not_charged';
      }
      await locked.save(opts);

      if (locked.reservedQuantity > 0) {
        const prod = await Product.findById(locked.productId, null, opts);
        if (prod) {
          const prev = prod.stock;
          prod.stock += locked.reservedQuantity;
          prod.reservedStock = Math.max(0, (prod.reservedStock || 0) - locked.reservedQuantity);
          if (prod.stock > 0 && prod.availabilityStatus === 'out_of_stock') {
            prod.availabilityStatus = 'available';
          }
          await prod.save(opts);

          await StockHistory.create(
            [
              {
                productId: prod._id,
                farmerId: prod.farmerId,
                productName: prod.name,
                previousStock: prev,
                newStock: prod.stock,
                change: locked.reservedQuantity,
                reason: `Group Buy expired — ${locked.reservedQuantity} units released`,
              },
            ],
            opts
          );
        }
      }

      for (const p of locked.participants) {
        await Notification.create(
          [
            {
              userId: p.userId || null,
              customerEmail: p.customerEmail,
              type: 'order',
              title: `Group Buy Expired: ${locked.title}`,
              message:
                'The group target was not met before the deadline. Your reservation has been released with no charge.',
            },
          ],
          opts
        );
      }
    });
  }
}

router.get('/group-buys', async (req, res) => {
  await expireOverdueGroupBuys();
  const includeClosed = req.query.includeClosed === 'true';

  const deals = await GroupBuy.find({
    status: includeClosed ? { $in: ['open', 'achieved', 'expired', 'cancelled'] } : { $in: ['open', 'achieved'] },
  })
    .populate('productId', 'name imageUrl unit categoryName stock origin')
    .populate('farmerId', 'name farmName location avatarUrl verified fairSharePct')
    .sort({ status: -1, joiningDeadline: 1 })
    .lean();

  res.json({
    groupBuys: deals.map((d) => ({
      id: d._id.toString(),
      title: d.title,
      targetQuantity: d.targetQuantity,
      reservedQuantity: d.reservedQuantity,
      remainingToTarget: Math.max(0, d.targetQuantity - d.reservedQuantity),
      participantsCount: d.participants?.length || 0,
      minOrderQuantity: d.minOrderQuantity,
      groupDiscountPct: d.groupDiscountPct,
      groupPrice: d.groupPrice,
      regularPrice: d.regularPrice,
      joiningDeadline: d.joiningDeadline,
      status: d.status,
      cancellationReason: d.cancellationReason || '',
      closedAt: d.closedAt || null,
      refundPolicy:
        'No pre-payment is captured until pool target succeeds. Cancelled or expired pools release reserved stock immediately with zero customer charge.',
      product: d.productId
        ? {
            id: d.productId._id.toString(),
            name: d.productId.name,
            imageUrl: d.productId.imageUrl,
            unit: d.productId.unit,
            categoryName: d.productId.categoryName,
            stock: d.productId.stock,
            origin: d.productId.origin,
          }
        : null,
      farmer: d.farmerId
        ? {
            id: d.farmerId._id.toString(),
            name: d.farmerId.name,
            farmName: d.farmerId.farmName,
            location: d.farmerId.location,
            verified: Boolean(d.farmerId.verified),
          }
        : null,
      participants: (d.participants || []).map((p) => ({
        id: p._id?.toString(),
        customerName: p.customerName,
        customerEmail: p.customerEmail,
        quantity: p.quantity,
        orderCode: p.orderCode || null,
        joinedAt: p.joinedAt,
      })),
    })),
  });
});

router.post('/group-buys', requireAuth, requireRole('farmer', 'admin'), async (req, res) => {
  const { productId, title, targetQuantity, minOrderQuantity = 1, groupDiscountPct = 20, joiningDeadline } =
    req.body || {};

  const profile = await FarmerProfile.findOne({ userId: req.user._id }).lean();
  const product = await Product.findById(productId).lean();
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  if (
    req.user.role === 'farmer' &&
    profile &&
    product.farmerId.toString() !== profile.farmerId.toString()
  ) {
    return res.status(403).json({ error: 'You can only launch group buys for your own products.' });
  }

  const target = Math.floor(Number(targetQuantity));
  const minQty = Math.max(1, Math.floor(Number(minOrderQuantity) || 1));
  const discPct = Math.min(60, Math.max(5, Number(groupDiscountPct) || 20));
  const deadline = new Date(joiningDeadline || Date.now() + 5 * 86400000);

  if (!Number.isFinite(target) || target < 2 || Number.isNaN(deadline.getTime()) || deadline <= new Date()) {
    return res.status(400).json({ error: 'Provide a valid target quantity (2+) and future deadline.' });
  }

  const groupPrice = Number((product.price * (1 - discPct / 100)).toFixed(2));
  const created = await GroupBuy.create({
    productId: product._id,
    farmerId: product.farmerId,
    title: String(title || `Group Buy: ${product.name}`).trim(),
    targetQuantity: target,
    reservedQuantity: 0,
    minOrderQuantity: minQty,
    groupDiscountPct: discPct,
    groupPrice,
    regularPrice: product.price,
    joiningDeadline: deadline,
    status: 'open',
  });

  return res.status(201).json({
    ok: true,
    groupBuyId: created._id.toString(),
    message: 'Group buying campaign launched!',
  });
});

router.post('/group-buys/:id/join', async (req, res) => {
  await expireOverdueGroupBuys();

  const auth = await authenticateOptional(req);
  const customerName = String(req.body?.customerName || auth?.user?.name || '').trim();
  const customerEmail = String(req.body?.customerEmail || auth?.user?.email || '')
    .trim()
    .toLowerCase();
  const customerMobile = String(req.body?.customerMobile || auth?.user?.mobileNumber || '').trim();
  const deliveryAddress = String(req.body?.deliveryAddress || auth?.user?.address || '').trim();
  const quantity = Math.floor(Number(req.body?.quantity));

  if (!customerName || !customerEmail || !customerMobile || !deliveryAddress) {
    return res.status(400).json({
      error: 'Customer name, email, mobile number, and delivery address are required to join.',
    });
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'Quantity must be a whole number (1 or more).' });
  }

  try {
    const result = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const gb = await GroupBuy.findById(req.params.id, null, opts);
      if (!gb) {
        throw Object.assign(new Error('Group buy not found.'), { statusCode: 404 });
      }
      if (gb.status !== 'open' || gb.joiningDeadline <= new Date()) {
        throw Object.assign(new Error('This group buy is no longer open for joining.'), {
          statusCode: 400,
        });
      }
      if (quantity < gb.minOrderQuantity) {
        throw Object.assign(
          new Error(`Minimum order quantity for this group buy is ${gb.minOrderQuantity}.`),
          { statusCode: 400 }
        );
      }

      // Atomically reserve product stock to prevent overselling
      const prod = await Product.findOneAndUpdate(
        { _id: gb.productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity, reservedStock: quantity } },
        { new: true, ...opts }
      );
      if (!prod) {
        throw Object.assign(new Error('Insufficient remaining farm stock for this quantity.'), {
          statusCode: 409,
        });
      }

      await StockHistory.create(
        [
          {
            productId: prod._id,
            farmerId: prod.farmerId,
            productName: prod.name,
            previousStock: prod.stock + quantity,
            newStock: prod.stock,
            change: -quantity,
            reason: `Group buy reservation (${gb.title})`,
          },
        ],
        opts
      );

      gb.reservedQuantity += quantity;
      gb.participants.push({
        userId: auth?.user?._id || null,
        customerName,
        customerEmail,
        customerMobile,
        deliveryAddress,
        quantity,
        joinedAt: new Date(),
      });

      let achievedOrders = [];
      if (gb.reservedQuantity >= gb.targetQuantity) {
        gb.status = 'achieved';
        gb.closedAt = new Date();

        for (const participant of gb.participants) {
          if (participant.orderCode) continue;
          const lineTotal = Number((gb.groupPrice * participant.quantity).toFixed(2));
          const orderLedger = calculateOrderLedgerBreakdown(lineTotal, 'cod');
          const farmerPayout = orderLedger.farmerPayout;
          const orderCode = `FFP-GRP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

          await Order.create(
            [
              {
                orderCode,
                groupBuyId: gb._id,
                userId: participant.userId || null,
                customerName: participant.customerName,
                customerEmail: participant.customerEmail,
                customerMobile: participant.customerMobile,
                deliveryAddress: participant.deliveryAddress,
                items: [
                  {
                    productId: prod._id,
                    farmerId: gb.farmerId,
                    name: `${prod.name} (Group Buy -${gb.groupDiscountPct}%)`,
                    unit: prod.unit,
                    imageUrl: prod.imageUrl,
                    quantity: participant.quantity,
                    unitPrice: gb.groupPrice,
                    lineTotal,
                    farmerPayout,
                  },
                ],
                subtotalAmount: lineTotal,
                deliveryFee: 0,
                discountAmount: 0,
                totalAmount: lineTotal,
                platformCommission: orderLedger.platformCommission,
                paymentProcessingFee: orderLedger.paymentProcessingFee,
                handlingDeductions: orderLedger.handlingDeductions,
                otherDeductions: orderLedger.otherDeductions,
                farmerPayout,
                paymentMethod: 'cod',
                paymentStatus: 'pending_cod',
                status: 'pending',
                statusHistory: [
                  {
                    status: 'pending',
                    message: `Group buy target (${gb.targetQuantity}) achieved! Order created automatically.`,
                    updatedAt: new Date(),
                  },
                ],
              },
            ],
            opts
          );

          participant.orderCode = orderCode;
          achievedOrders.push(orderCode);

          await Notification.create(
            [
              {
                userId: participant.userId || null,
                customerEmail: participant.customerEmail,
                type: 'order',
                title: `Group Buy Achieved! Order ${orderCode} Created`,
                message: `${gb.title} hit ${gb.reservedQuantity}/${gb.targetQuantity}! Your order (${participant.quantity} units at $${gb.groupPrice.toFixed(2)}) is confirmed.`,
              },
            ],
            opts
          );
        }

        await Product.updateOne(
          { _id: prod._id },
          { $inc: { soldCount: gb.reservedQuantity } },
          opts
        );

        await Notification.create(
          [
            {
              farmerId: gb.farmerId,
              type: 'order',
              title: `Group Buy Target Achieved: ${gb.title}`,
              message: `${gb.participants.length} buyers reserved ${gb.reservedQuantity} units. ${achievedOrders.length} orders generated.`,
            },
          ],
          opts
        );
      }

      await gb.save(opts);

      return {
        ok: true,
        status: gb.status,
        reservedQuantity: gb.reservedQuantity,
        targetQuantity: gb.targetQuantity,
        achievedOrders,
        message:
          gb.status === 'achieved'
            ? `Group target achieved! Orders created (${achievedOrders.join(', ')}) and all participants notified.`
            : `Joined group buy! ${gb.reservedQuantity}/${gb.targetQuantity} reserved so far.`,
      };
    });

    return res.status(200).json(result);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

router.post('/group-buys/:id/leave', async (req, res) => {
  const auth = await authenticateOptional(req);
  const email = String(req.body?.customerEmail || auth?.user?.email || '')
    .trim()
    .toLowerCase();

  try {
    const result = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const gb = await GroupBuy.findById(req.params.id, null, opts);
      if (!gb) {
        throw Object.assign(new Error('Group buy not found.'), { statusCode: 404 });
      }
      if (gb.status !== 'open') {
        throw Object.assign(
          new Error('Cannot cancel participation after the group buy has closed or achieved its target.'),
          { statusCode: 400 }
        );
      }

      const idx = gb.participants.findIndex(
        (p) =>
          (auth?.user?._id && p.userId?.toString() === auth.user._id.toString()) ||
          (email && p.customerEmail === email)
      );
      if (idx === -1) {
        throw Object.assign(new Error('No active reservation found for your account in this group buy.'), {
          statusCode: 404,
        });
      }

      const removed = gb.participants[idx];
      gb.participants.splice(idx, 1);
      gb.reservedQuantity = Math.max(0, gb.reservedQuantity - removed.quantity);
      await gb.save(opts);

      const prod = await Product.findByIdAndUpdate(
        gb.productId,
        { $inc: { stock: removed.quantity, reservedStock: -removed.quantity } },
        { new: true, ...opts }
      );
      if (prod) {
        await StockHistory.create(
          [
            {
              productId: prod._id,
              farmerId: prod.farmerId,
              productName: prod.name,
              previousStock: prod.stock - removed.quantity,
              newStock: prod.stock,
              change: removed.quantity,
              reason: `Group buy reservation cancelled by ${removed.customerName}`,
            },
          ],
          opts
        );
      }

      return {
        ok: true,
        reservedQuantity: gb.reservedQuantity,
        message: 'Group buy reservation cancelled and stock released.',
      };
    });

    return res.json(result);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

router.patch(
  '/group-buys/:id/cancel',
  requireAuth,
  requireRole('farmer', 'admin'),
  async (req, res) => {
    const reason = String(req.body?.reason || 'Pool cancelled or closed by grower/admin.').trim();
    try {
      const result = await runWithOptionalTransaction(async (session) => {
        const opts = session ? { session } : {};
        const gb = await GroupBuy.findById(req.params.id, null, opts);
        if (!gb) {
          throw Object.assign(new Error('Group buy not found.'), { statusCode: 404 });
        }
        if (req.user.role === 'farmer') {
          const profile = await FarmerProfile.findOne({ userId: req.user._id }).lean();
          if (!profile || gb.farmerId.toString() !== profile.farmerId.toString()) {
            throw Object.assign(new Error('You can only close your own Harvest Pool.'), {
              statusCode: 403,
            });
          }
        }
        if (gb.status !== 'open') {
          throw Object.assign(new Error(`Cannot cancel a pool already marked "${gb.status}".`), {
            statusCode: 400,
          });
        }

        const releasedQty = gb.reservedQuantity || 0;
        gb.status = 'cancelled';
        gb.cancellationReason = reason;
        gb.closedAt = new Date();
        for (const p of gb.participants) {
          p.refundStatus = 'not_charged';
        }
        await gb.save(opts);

        if (releasedQty > 0) {
          const prod = await Product.findByIdAndUpdate(
            gb.productId,
            { $inc: { stock: releasedQty, reservedStock: -releasedQty } },
            { new: true, ...opts }
          );
          if (prod) {
            await Product.updateOne(
              { _id: prod._id, reservedStock: { $lt: 0 } },
              { $set: { reservedStock: 0 } },
              opts
            );
            await StockHistory.create(
              [
                {
                  productId: prod._id,
                  farmerId: prod.farmerId,
                  productName: prod.name,
                  previousStock: prod.stock - releasedQty,
                  newStock: prod.stock,
                  change: releasedQty,
                  reason: `Harvest Pool cancelled (${gb.title}) — stock released`,
                },
              ],
              opts
            );
          }
        }

        for (const p of gb.participants) {
          await Notification.create(
            [
              {
                userId: p.userId || null,
                customerEmail: p.customerEmail,
                type: 'order',
                title: `Harvest Pool Cancelled: ${gb.title}`,
                message: `${reason} Your reserved quantity (${p.quantity}) was released with no charge.`,
              },
            ],
            opts
          );
        }

        return {
          ok: true,
          status: 'cancelled',
          releasedQuantity: releasedQty,
          message: `Harvest Pool cancelled; ${releasedQty} reserved units released back to stock.`,
        };
      });

      return res.json(result);
    } catch (err) {
      return res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
);

// ============================================================================
// PAYMENT MANAGEMENT MODULE (UPI, Card, Net Banking, COD + Test Gateway)
// ============================================================================
router.post('/payments/create-intent', async (req, res) => {
  const { items = [], couponCode = '', paymentMethod = 'upi', maskedSummary = '' } = req.body || {};
  const auth = await authenticateOptional(req);

  if (!['upi', 'card', 'netbanking', 'cod', 'test_gateway'].includes(paymentMethod)) {
    return res.status(400).json({ error: 'Unsupported payment method selected.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart items are required to initiate payment.' });
  }

  let subtotal = 0;
  for (const item of items) {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const product = await Product.findById(item.productId).lean();
    if (!product || product.stock < qty) {
      return res.status(400).json({
        error: product
          ? `Insufficient stock for ${product.name} (${product.stock} available).`
          : 'One or more products were not found.',
      });
    }
    subtotal = Number((subtotal + product.price * qty).toFixed(2));
  }

  let discountAmount = 0;
  try {
    const c = await computeCouponDiscount(couponCode, subtotal);
    discountAmount = c.discountAmount;
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const deliveryFee = calculateDeliveryFee(subtotal);
  const amount = Number(Math.max(0.5, subtotal + deliveryFee - discountAmount).toFixed(2));
  const intentCode = `PI-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const isLive = isPaymentGatewayConfigured();

  // Never store raw card numbers or CVV; store only non-sensitive masked token summary
  const safeSummary =
    String(maskedSummary || '').replace(/\d{12,19}/g, '••••').slice(0, 60) ||
    `${paymentMethod.toUpperCase()} Tokenized Session`;

  await PaymentIntent.create({
    intentCode,
    userId: auth?.user?._id || null,
    customerEmail: auth?.user?.email || '',
    amount,
    paymentMethod,
    provider: isLive ? process.env.PAYMENT_GATEWAY_PROVIDER : 'test_gateway',
    mode: isLive ? 'live' : 'test',
    maskedSummary: safeSummary,
    status: 'requires_confirmation',
    signatureHash: computeGatewaySignature(intentCode, amount),
  });

  return res.status(201).json({
    ok: true,
    paymentIntentId: intentCode,
    amount,
    paymentMethod,
    mode: isLive ? 'live' : 'test',
    gatewaySignature: computeGatewaySignature(intentCode, amount),
    status: 'requires_confirmation',
  });
});

router.post('/payments/verify', async (req, res) => {
  const { paymentIntentId, gatewaySignature = '', simulateFailure = false } = req.body || {};
  const intent = await PaymentIntent.findOne({
    intentCode: String(paymentIntentId || '').trim(),
  });

  if (!intent) {
    return res.status(404).json({ error: 'Payment session not found.' });
  }

  if (simulateFailure) {
    intent.status = 'failed';
    intent.failureReason = 'Test payment declined by simulated bank authorization.';
    await intent.save();
    return res.status(402).json({
      ok: false,
      status: 'failed',
      error: intent.failureReason,
    });
  }

  const expectedSig = computeGatewaySignature(intent.intentCode, intent.amount);
  if (gatewaySignature && gatewaySignature !== expectedSig) {
    intent.status = 'failed';
    intent.failureReason = 'Gateway signature mismatch.';
    await intent.save();
    return res.status(400).json({ error: 'Payment gateway signature verification failed.' });
  }

  if (intent.status !== 'succeeded') {
    intent.status = 'succeeded';
    intent.transactionRef = `${intent.mode === 'live' ? 'TXN' : 'TEST-TXN'}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    intent.confirmedAt = new Date();
    await intent.save();

    if (intent.userId) {
      await Notification.create({
        userId: intent.userId,
        customerEmail: intent.customerEmail,
        type: 'payment',
        title: `Payment Confirmed (${intent.transactionRef})`,
        message: `Your ${intent.paymentMethod.toUpperCase()} payment of $${intent.amount.toFixed(2)} was verified.`,
      });
    }
  }

  return res.json({
    ok: true,
    paymentIntentId: intent.intentCode,
    status: intent.status,
    transactionId: intent.transactionRef,
    mode: intent.mode,
  });
});

router.post('/payments/confirm-test', async (req, res, next) => {
  // Backward-compatible alias that forwards directly to /payments/verify
  req.url = '/payments/verify';
  return router.handle(req, res, next);
});

router.get('/payments/history', requireAuth, async (req, res) => {
  const intents = await PaymentIntent.find({
    $or: [{ userId: req.user._id }, { customerEmail: req.user.email }],
  })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  res.json({
    payments: intents.map((p) => ({
      id: p._id.toString(),
      intentCode: p.intentCode,
      orderCode: p.orderCode,
      amount: p.amount,
      paymentMethod: p.paymentMethod,
      mode: p.mode,
      maskedSummary: p.maskedSummary,
      status: p.status,
      refundStatus: p.refundStatus,
      transactionId: p.transactionRef,
      failureReason: p.failureReason,
      confirmedAt: p.confirmedAt,
      createdAt: p.createdAt,
    })),
  });
});

// ============================================================================
// ORDER TRACKING & DELIVERY MODULE (6 Stages + Leaflet Regional Coordinates)
// ============================================================================
router.get('/tracking/:orderCode', async (req, res) => {
  const order = await Order.findOne({ orderCode: req.params.orderCode.trim() })
    .populate('items.farmerId', 'name farmName location verified avatarUrl rating')
    .lean();

  if (!order) {
    return res.status(404).json({ error: 'No order found with that Order ID.' });
  }

  const primaryFarmer = order.items?.[0]?.farmerId || null;
  const farmHubCoords = resolveRegionalCoords(primaryFarmer?.location || '');
  const liveLocationConfigured = Boolean(process.env.LIVE_LOCATION_WEBHOOK_URL?.trim());

  res.json({
    tracking: {
      orderCode: order.orderCode,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      transactionId: order.transactionId,
      refundStatus: order.refundStatus,
      customerName: order.customerName,
      deliveryAddress: order.deliveryAddress,
      estimatedDeliveryAt:
        order.estimatedDeliveryAt ||
        new Date(new Date(order.createdAt).getTime() + 18 * 60 * 60 * 1000),
      deliveryPartner: order.deliveryPartner?.name ? order.deliveryPartner : null,
      statusHistory: order.statusHistory || [],
      items: (order.items || []).map((it) => ({
        name: it.name,
        quantity: it.quantity,
        unit: it.unit,
        unitPrice: it.unitPrice,
        lineTotal: it.lineTotal,
        imageUrl: it.imageUrl,
      })),
      totalAmount: order.totalAmount,
      farmerPayout: order.farmerPayout,
      farmerDetails: primaryFarmer
        ? {
            name: primaryFarmer.name,
            farmName: primaryFarmer.farmName,
            location: primaryFarmer.location,
            verified: Boolean(primaryFarmer.verified),
            avatarUrl: primaryFarmer.avatarUrl,
            rating: primaryFarmer.rating,
          }
        : null,
      mapData: {
        liveLocationConfigured,
        farmHubCoords,
        note: liveLocationConfigured
          ? 'Live GPS coordinates synced from configured delivery webhook.'
          : 'Displaying regional farm hub reference marker (real-time driver GPS sharing is not configured).',
      },
      createdAt: order.createdAt,
    },
  });
});

router.patch(
  '/tracking/:orderCode/delivery',
  requireAuth,
  requireRole('admin', 'farmer'),
  async (req, res) => {
    const order = await Order.findOne({ orderCode: req.params.orderCode.trim() });
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (req.user.role === 'farmer') {
      const profile = await FarmerProfile.findOne({ userId: req.user._id }).lean();
      const ownsItem = order.items.some(
        (it) => it.farmerId.toString() === profile?.farmerId?.toString()
      );
      if (!ownsItem) {
        return res.status(403).json({ error: 'You cannot update another farm’s delivery.' });
      }
    }

    const { partnerName, partnerPhone, vehicleType, estimatedDeliveryAt, status } = req.body || {};

    if (partnerName) {
      order.deliveryPartner = {
        name: String(partnerName).trim(),
        phone: String(partnerPhone || '').trim(),
        vehicleType: String(vehicleType || 'Chilled Van').trim(),
        assignedAt: new Date(),
      };
    }

    if (estimatedDeliveryAt) {
      const dt = new Date(estimatedDeliveryAt);
      if (!Number.isNaN(dt.getTime())) order.estimatedDeliveryAt = dt;
    }

    if (status && ['out_for_delivery', 'completed'].includes(status)) {
      if (status === 'out_for_delivery' && !['ready_for_pickup', 'preparing', 'accepted'].includes(order.status)) {
        return res.status(400).json({ error: `Cannot mark out_for_delivery from ${order.status}.` });
      }
      order.status = status;
      const msg =
        status === 'out_for_delivery'
          ? `Order is out for delivery${order.deliveryPartner?.name ? ` with ${order.deliveryPartner.name}` : ''}.`
          : 'Order delivered and completed!';

      order.statusHistory.push({ status, message: msg, updatedAt: new Date() });

      if (status === 'completed') {
        for (const item of order.items) {
          await Product.updateOne(
            { _id: item.productId },
            { $inc: { reservedStock: -item.quantity } }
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

      await Notification.create({
        userId: order.userId || null,
        customerEmail: order.customerEmail,
        type: 'order',
        title: `Order ${order.orderCode}: ${status.replaceAll('_', ' ')}`,
        message: msg,
      });
    }

    await order.save();
    return res.json({
      ok: true,
      status: order.status,
      deliveryPartner: order.deliveryPartner,
    });
  }
);

// ============================================================================
// UNIFIED NOTIFICATIONS & COMPLAINT MANAGEMENT MODULE
// ============================================================================
router.get('/notifications', requireAuth, async (req, res) => {
  const orConditions = [
    { userId: req.user._id },
    { customerEmail: req.user.email },
    { targetRole: 'all' },
    { targetRole: req.user.role },
  ];

  if (req.user.role === 'farmer') {
    const profile = await FarmerProfile.findOne({ userId: req.user._id }).lean();
    if (profile?.farmerId) {
      orConditions.push({ farmerId: profile.farmerId });
    }
  }

  const list = await Notification.find({ $or: orConditions })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.json({
    notifications: list.map((n) => ({
      id: n._id.toString(),
      type: n.type,
      title: n.title,
      message: n.message,
      isRead: Boolean(n.isRead),
      createdAt: n.createdAt,
    })),
    unreadCount: list.filter((n) => !n.isRead).length,
  });
});

router.patch('/notifications/read', requireAuth, async (req, res) => {
  const { notificationId } = req.body || {};
  const orConditions = [{ userId: req.user._id }, { customerEmail: req.user.email }];
  if (req.user.role === 'farmer') {
    const profile = await FarmerProfile.findOne({ userId: req.user._id }).lean();
    if (profile?.farmerId) orConditions.push({ farmerId: profile.farmerId });
  }

  if (notificationId) {
    await Notification.updateOne(
      { _id: notificationId, $or: orConditions },
      { $set: { isRead: true } }
    );
  } else {
    await Notification.updateMany({ $or: orConditions }, { $set: { isRead: true } });
  }

  res.json({ ok: true });
});

router.get('/notifications/preferences', requireAuth, async (req, res) => {
  const userDoc = await User.findById(req.user._id).select('notificationPreferences').lean();
  res.json({
    preferences: userDoc?.notificationPreferences || {
      orderUpdates: true,
      harvestAlerts: true,
      rescueDeals: true,
      groupBuys: true,
    },
  });
});

router.patch('/notifications/preferences', requireAuth, async (req, res) => {
  const body = req.body || {};
  const nextPrefs = {
    orderUpdates: Boolean(body.orderUpdates ?? true),
    harvestAlerts: Boolean(body.harvestAlerts ?? true),
    rescueDeals: Boolean(body.rescueDeals ?? true),
    groupBuys: Boolean(body.groupBuys ?? true),
  };

  await User.updateOne({ _id: req.user._id }, { $set: { notificationPreferences: nextPrefs } });
  res.json({ ok: true, preferences: nextPrefs, message: 'Notification preferences saved.' });
});

router.get('/complaints', requireAuth, async (req, res) => {
  const rows = await Complaint.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    complaints: rows.map((c) => ({
      id: c._id.toString(),
      referenceId: c.referenceId,
      category: c.category,
      orderCode: c.orderCode,
      description: c.description,
      supportingImageUrl: c.supportingImageUrl,
      status: c.status,
      adminResolutionNote: c.adminResolutionNote,
      resolvedAt: c.resolvedAt,
      createdAt: c.createdAt,
    })),
  });
});

router.post(
  '/complaints/upload-image',
  requireAuth,
  (req, res, next) => {
    uploadImage.single('image')(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      return next();
    });
  },
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'Select a JPG, PNG, or WebP image file.' });
    }
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({
        error:
          'Cloudinary credentials are not configured. You can paste a supporting image URL instead.',
      });
    }
    try {
      const url = await uploadBufferToCloudinary(
        req.file.buffer,
        'farm-fresh-fair-price/complaints'
      );
      return res.status(201).json({ ok: true, url });
    } catch {
      return res.status(502).json({ error: 'Image upload failed.' });
    }
  }
);

router.post('/complaints', requireAuth, async (req, res) => {
  const { category, orderCode = '', description, supportingImageUrl = '' } = req.body || {};
  const validCategories = [
    'Product Quality',
    'Delivery Delay',
    'Payment / Refund',
    'Pricing Discrepancy',
    'Farmer / Account Issue',
    'Other',
  ];

  if (!validCategories.includes(category)) {
    return res.status(400).json({ error: 'Please select a valid complaint category.' });
  }
  if (!description || String(description).trim().length < 10) {
    return res.status(400).json({ error: 'Complaint description must be at least 10 characters.' });
  }

  const referenceId = `CMP-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const created = await Complaint.create({
    referenceId,
    userId: req.user._id,
    userName: req.user.name,
    userEmail: req.user.email,
    userRole: req.user.role,
    category,
    orderCode: String(orderCode).trim(),
    description: String(description).trim(),
    supportingImageUrl: String(supportingImageUrl).trim(),
    status: 'open',
  });

  await Notification.create({
    targetRole: 'admin',
    type: 'complaint',
    title: `New Complaint ${referenceId} (${category})`,
    message: `${req.user.name} submitted a complaint: "${String(description).trim().slice(0, 80)}"`,
  });

  return res.status(201).json({
    ok: true,
    referenceId: created.referenceId,
    complaint: {
      id: created._id.toString(),
      referenceId: created.referenceId,
      status: created.status,
    },
    message: `Complaint ${referenceId} logged. Our support & admin team will review it promptly.`,
  });
});

// ============================================================================
// ADVANCED AI: PLANT DISEASE DETECTION PROXY (Python FastAPI)
// ============================================================================
router.post(
  '/ai/plant-disease',
  requireAuth,
  (req, res, next) => {
    uploadImage.single('leaf')(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      return next();
    });
  },
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a crop-leaf image (JPG, PNG, WebP).' });
    }

    const aiUrl = process.env.AI_PRICE_SERVICE_URL || 'http://127.0.0.1:8001';
    try {
      const form = new FormData();
      const blob = new Blob([req.file.buffer], { type: req.file.mimetype });
      form.append('leaf', blob, req.file.originalname || 'leaf.jpg');

      const aiRes = await fetch(`${aiUrl}/analyze-leaf`, {
        method: 'POST',
        body: form,
      });

      const body = await aiRes.json().catch(() => ({}));
      if (!aiRes.ok) {
        return res.status(aiRes.status).json({
          error: body.detail || 'Plant disease screening failed.',
        });
      }

      return res.json(body);
    } catch {
      return res.status(503).json({
        error:
          'Python FastAPI AI service is not currently reachable on port 8001. Start the AI service to analyze leaf images.',
      });
    }
  }
);

export default router;
