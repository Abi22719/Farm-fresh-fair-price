import crypto from 'node:crypto';
import express from 'express';
import {
  ALLOWED_AGRICULTURAL_CATEGORIES,
  checkLoginRateLimit,
  clearFailedLogins,
  createJwtToken,
  getRedirectPathForRole,
  hashPassword,
  hashToken,
  isEmailGatewayConfigured,
  isOtpConfigured,
  isValidEmail,
  isValidMobile,
  normalizeEmail,
  normalizeMobile,
  recordFailedLogin,
  validatePasswordStrength,
  verifyPassword,
} from '../auth.js';
import { requireAuth } from '../middleware/auth.js';
import {
  Farmer,
  FarmerProfile,
  Notification,
  OtpVerification,
  PasswordReset,
  RevokedToken,
  User,
} from '../models.js';

const router = express.Router();

function sanitizeUser(userDoc, farmerProfile = null) {
  return {
    id: (userDoc.id || userDoc._id).toString(),
    name: userDoc.name,
    mobileNumber: userDoc.mobileNumber,
    email: userDoc.email,
    role: userDoc.role,
    address: userDoc.address,
    mobileVerified: Boolean(userDoc.mobileVerified),
    createdAt: userDoc.createdAt,
    farmerProfile: farmerProfile
      ? {
          id: farmerProfile._id.toString(),
          farmerId: farmerProfile.farmerId.toString(),
          farmName: farmerProfile.farmName,
          farmLocation: farmerProfile.farmLocation,
          farmingExperience: farmerProfile.farmingExperience,
          productCategories: farmerProfile.productCategories || [],
          verificationStatus: farmerProfile.verificationStatus,
        }
      : null,
  };
}

router.get('/config', (_req, res) => {
  res.json({
    otpEnabled: isOtpConfigured(),
    emailGatewayConfigured: isEmailGatewayConfigured(),
    passwordMinLength: 8,
    allowedCategories: ALLOWED_AGRICULTURAL_CATEGORIES,
  });
});

router.post('/otp/send', async (req, res) => {
  if (!isOtpConfigured()) {
    return res.status(400).json({
      error: 'Mobile OTP verification is not configured on this server.',
    });
  }

  const mobileNumber = normalizeMobile(req.body?.mobileNumber);
  if (!isValidMobile(mobileNumber)) {
    return res.status(400).json({ error: 'Please enter a valid 10–15 digit mobile number.' });
  }

  const existing = await User.findOne({ mobileNumber }).lean();
  if (existing) {
    return res.status(409).json({
      error: 'An account with this mobile number is already registered.',
    });
  }

  const otpCode = String(crypto.randomInt(100000, 1000000));
  const otpHash = await hashPassword(otpCode);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  try {
    const webhookResponse = await fetch(process.env.SMS_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.SMS_WEBHOOK_API_KEY
          ? { Authorization: `Bearer ${process.env.SMS_WEBHOOK_API_KEY}` }
          : {}),
      },
      body: JSON.stringify({
        to: mobileNumber,
        message: `Your Farm Fresh Fair Price verification code is ${otpCode}. Valid for 10 minutes.`,
      }),
    });

    if (!webhookResponse.ok) {
      return res.status(502).json({
        error: 'Unable to dispatch SMS verification code right now. Please try again.',
      });
    }
  } catch {
    return res.status(502).json({
      error: 'SMS verification service is temporarily unreachable.',
    });
  }

  await OtpVerification.deleteMany({ mobileNumber, verified: false });
  await OtpVerification.create({
    mobileNumber,
    purpose: 'register',
    otpHash,
    expiresAt,
  });

  return res.json({
    ok: true,
    expiresInSeconds: 600,
    message: 'Verification code sent to your mobile number.',
  });
});

router.post('/otp/verify', async (req, res) => {
  if (!isOtpConfigured()) {
    return res.status(400).json({
      error: 'Mobile OTP verification is not configured on this server.',
    });
  }

  const mobileNumber = normalizeMobile(req.body?.mobileNumber);
  const otpCode = String(req.body?.otpCode || '').trim();

  if (!isValidMobile(mobileNumber) || !/^\d{6}$/.test(otpCode)) {
    return res.status(400).json({ error: 'Valid mobile number and 6-digit code are required.' });
  }

  const record = await OtpVerification.findOne({
    mobileNumber,
    purpose: 'register',
  }).sort({ createdAt: -1 });

  if (!record || record.expiresAt.getTime() < Date.now()) {
    return res.status(400).json({ error: 'Verification code is invalid or has expired.' });
  }

  if (record.attempts >= 5) {
    return res.status(429).json({
      error: 'Too many failed verification attempts. Please request a new code.',
    });
  }

  const matches = await verifyPassword(otpCode, record.otpHash);
  if (!matches) {
    record.attempts += 1;
    await record.save();
    return res.status(400).json({ error: 'Verification code is invalid or has expired.' });
  }

  const rawProofToken = crypto.randomBytes(32).toString('hex');
  record.verified = true;
  record.verificationTokenHash = hashToken(rawProofToken);
  await record.save();

  return res.json({
    ok: true,
    otpVerificationToken: rawProofToken,
    message: 'Mobile number verified.',
  });
});

async function handleRegistration(req, res, forcedRole = null) {
  const {
    fullName,
    mobileNumber,
    email,
    password,
    confirmPassword,
    role: bodyRole,
    address,
    farmName,
    farmLocation,
    farmingExperience,
    productCategories,
    otpVerificationToken,
  } = req.body || {};

  const requestedRole = forcedRole || String(bodyRole || 'customer').trim().toLowerCase();
  if (!['customer', 'farmer'].includes(requestedRole)) {
    return res.status(400).json({ error: 'Invalid registration role selected.' });
  }

  const cleanName = String(fullName || '').trim();
  const cleanEmail = normalizeEmail(email);
  const cleanMobile = normalizeMobile(mobileNumber);
  const cleanAddress = String(address || '').trim();

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
  }
  if (!isValidMobile(cleanMobile)) {
    return res.status(400).json({ error: 'Please provide a valid 10–15 digit mobile number.' });
  }
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  const passwordIssue = validatePasswordStrength(password);
  if (passwordIssue) {
    return res.status(400).json({ error: passwordIssue });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Password and confirm password do not match.' });
  }
  if (cleanAddress.length < 5) {
    return res.status(400).json({ error: 'Please provide your complete address.' });
  }

  let cleanFarmName = '';
  let cleanFarmLocation = '';
  let yearsExp = 0;
  let validCategories = [];

  if (requestedRole === 'farmer') {
    cleanFarmName = String(farmName || '').trim();
    cleanFarmLocation = String(farmLocation || '').trim();
    yearsExp = Number(farmingExperience);

    if (cleanFarmName.length < 2) {
      return res.status(400).json({ error: 'Farm name is required for farmer accounts.' });
    }
    if (cleanFarmLocation.length < 2) {
      return res.status(400).json({ error: 'Farm location is required for farmer accounts.' });
    }
    if (!Number.isFinite(yearsExp) || yearsExp < 0 || yearsExp > 80) {
      return res.status(400).json({ error: 'Please enter valid farming experience (0–80 years).' });
    }
    const rawCats = Array.isArray(productCategories)
      ? productCategories
      : String(productCategories || '')
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);

    validCategories = rawCats.filter((c) => ALLOWED_AGRICULTURAL_CATEGORIES.includes(c));
    if (validCategories.length === 0) {
      return res.status(400).json({
        error: 'Select at least one agricultural product category.',
      });
    }
  }

  let mobileVerified = false;
  if (isOtpConfigured()) {
    if (!otpVerificationToken) {
      return res.status(400).json({
        error: 'Mobile OTP verification is required before completing registration.',
      });
    }
    const proofHash = hashToken(otpVerificationToken);
    const otpRecord = await OtpVerification.findOne({
      mobileNumber: cleanMobile,
      verificationTokenHash: proofHash,
      verified: true,
    }).sort({ createdAt: -1 });

    if (!otpRecord || otpRecord.expiresAt.getTime() < Date.now()) {
      return res.status(400).json({
        error: 'Mobile verification has expired. Please verify your mobile number again.',
      });
    }
    mobileVerified = true;
  }

  const duplicate = await User.findOne({
    $or: [{ email: cleanEmail }, { mobileNumber: cleanMobile }],
  }).lean();

  if (duplicate) {
    if (duplicate.email === cleanEmail) {
      return res.status(409).json({
        error: 'An account with this email address already exists.',
      });
    }
    return res.status(409).json({
      error: 'An account with this mobile number already exists.',
    });
  }

  const passwordHash = await hashPassword(password);

  try {
    const newUser = await User.create({
      name: cleanName,
      mobileNumber: cleanMobile,
      email: cleanEmail,
      passwordHash,
      role: requestedRole,
      address: cleanAddress,
      mobileVerified,
    });

    let farmerProfile = null;
    if (requestedRole === 'farmer') {
      const farmerDoc = await Farmer.create({
        name: cleanName,
        farmName: cleanFarmName,
        location: cleanFarmLocation,
        region: cleanFarmLocation,
        specialty: validCategories.join(', '),
        yearsFarming: Math.floor(yearsExp),
        story: `Direct partner grower specializing in ${validCategories.join(', ').toLowerCase()} from ${cleanFarmLocation}.`,
        avatarUrl: '/images/farmer-1.jpg',
        verified: false,
        rating: 5.0,
        totalHarvests: 0,
        fairSharePct: 88,
        badges: ['New Partner Farm'],
      });

      farmerProfile = await FarmerProfile.create({
        userId: newUser._id,
        farmerId: farmerDoc._id,
        farmName: cleanFarmName,
        farmLocation: cleanFarmLocation,
        farmingExperience: Math.floor(yearsExp),
        productCategories: validCategories,
        verificationStatus: 'pending',
      });

      await Notification.create({
        farmerId: farmerDoc._id,
        type: 'system',
        title: `Welcome to Farm Fresh Fair Price, ${cleanFarmName}!`,
        message: 'Publish your first harvest listing or schedule an upcoming harvest in your calendar.',
      });
    }

    if (mobileVerified) {
      await OtpVerification.deleteMany({ mobileNumber: cleanMobile });
    }

    const userPayload = {
      id: newUser._id.toString(),
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
    };
    const token = createJwtToken(userPayload);

    return res.status(201).json({
      user: sanitizeUser(newUser, farmerProfile),
      token,
      redirectTo: getRedirectPathForRole(newUser.role),
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        error: 'An account with this email or mobile number already exists.',
      });
    }
    return res.status(500).json({ error: 'Unable to complete registration. Please try again.' });
  }
}

router.post('/register', (req, res) => handleRegistration(req, res, null));
router.post('/register/customer', (req, res) => handleRegistration(req, res, 'customer'));
router.post('/register/farmer', (req, res) => handleRegistration(req, res, 'farmer'));

async function handleLogin(req, res, expectedPortalRole = null) {
  const cleanEmail = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || '');

  if (!isValidEmail(cleanEmail) || !password) {
    return res.status(400).json({ error: 'Valid email address and password are required.' });
  }

  const rateKey = `${req.ip || 'local'}:${cleanEmail}`;
  const rateCheck = checkLoginRateLimit(rateKey);
  if (!rateCheck.allowed) {
    return res.status(429).json({
      error: `Too many failed sign-in attempts. Please wait ${rateCheck.retryAfterSeconds} seconds and try again.`,
    });
  }

  const userDoc = await User.findOne({ email: cleanEmail });
  if (!userDoc) {
    recordFailedLogin(rateKey);
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const passwordValid = await verifyPassword(password, userDoc.passwordHash);
  if (!passwordValid) {
    recordFailedLogin(rateKey);
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  clearFailedLogins(rateKey);

  if (userDoc.status === 'suspended') {
    return res.status(403).json({
      error: 'This account is currently suspended. Please contact platform support.',
    });
  }

  if (expectedPortalRole && userDoc.role !== expectedPortalRole) {
    const portalLabel =
      expectedPortalRole.charAt(0).toUpperCase() + expectedPortalRole.slice(1);
    return res.status(403).json({
      error: `This portal is for ${portalLabel} accounts. Please sign in through the ${userDoc.role} login portal.`,
      actualRole: userDoc.role,
    });
  }

  const farmerProfile =
    userDoc.role === 'farmer'
      ? await FarmerProfile.findOne({ userId: userDoc._id })
      : null;

  const token = createJwtToken({
    id: userDoc._id.toString(),
    email: userDoc.email,
    name: userDoc.name,
    role: userDoc.role,
  });

  return res.json({
    user: sanitizeUser(userDoc, farmerProfile),
    token,
    redirectTo: getRedirectPathForRole(userDoc.role),
  });
}

router.post('/login', (req, res) => handleLogin(req, res, null));
router.post('/login/customer', (req, res) => handleLogin(req, res, 'customer'));
router.post('/login/farmer', (req, res) => handleLogin(req, res, 'farmer'));
router.post('/login/admin', (req, res) => handleLogin(req, res, 'admin'));

router.post('/logout', requireAuth, async (req, res) => {
  const { jti, exp } = req.tokenClaims || {};
  if (jti) {
    await RevokedToken.updateOne(
      { jti },
      { $setOnInsert: { jti, expiresAt: exp || Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 } },
      { upsert: true }
    );
  }
  return res.json({ ok: true, message: 'Signed out successfully.' });
});

router.get('/me', requireAuth, async (req, res) => {
  const farmerProfile =
    req.user.role === 'farmer'
      ? await FarmerProfile.findOne({ userId: req.user._id })
      : null;

  return res.json({
    user: sanitizeUser(req.user, farmerProfile),
    redirectTo: getRedirectPathForRole(req.user.role),
  });
});

router.post('/forgot-password', async (req, res) => {
  const cleanEmail = normalizeEmail(req.body?.email);
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const genericMessage =
    'If an account exists for that email address, password reset instructions have been sent.';

  const user = await User.findOne({ email: cleanEmail });
  if (!user) {
    return res.json({ ok: true, message: genericMessage });
  }

  const rawResetToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawResetToken);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await PasswordReset.deleteMany({ userId: user._id });
  await PasswordReset.create({
    userId: user._id,
    tokenHash,
    expiresAt,
    used: false,
  });

  if (isEmailGatewayConfigured()) {
    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:5173';
    const resetLink = `${baseUrl}/reset-password?token=${rawResetToken}`;
    try {
      await fetch(process.env.EMAIL_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.EMAIL_WEBHOOK_API_KEY
            ? { Authorization: `Bearer ${process.env.EMAIL_WEBHOOK_API_KEY}` }
            : {}),
        },
        body: JSON.stringify({
          to: user.email,
          subject: 'Reset your Farm Fresh Fair Price password',
          text: `Hello ${user.name}, reset your password within 15 minutes: ${resetLink}`,
        }),
      });
    } catch {
      // Do not leak delivery errors
    }
  }

  return res.json({
    ok: true,
    emailDispatched: isEmailGatewayConfigured(),
    message: genericMessage,
  });
});

router.post('/reset-password', async (req, res) => {
  const rawToken = String(req.body?.token || '').trim();
  const password = String(req.body?.password || '');
  const confirmPassword = String(req.body?.confirmPassword || '');

  if (!rawToken) {
    return res.status(400).json({ error: 'Reset token is required.' });
  }

  const passwordIssue = validatePasswordStrength(password);
  if (passwordIssue) {
    return res.status(400).json({ error: passwordIssue });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Password and confirm password do not match.' });
  }

  const record = await PasswordReset.findOne({
    tokenHash: hashToken(rawToken),
    used: false,
  });

  if (!record || record.expiresAt.getTime() < Date.now()) {
    return res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
  }

  const newHash = await hashPassword(password);
  await User.updateOne({ _id: record.userId }, { $set: { passwordHash: newHash } });
  record.used = true;
  await record.save();

  return res.json({
    ok: true,
    message: 'Your password has been updated. You can now sign in.',
  });
});

export default router;
