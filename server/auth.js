import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const BCRYPT_ROUNDS = 12;
const JWT_EXPIRES_IN = '7d';
const JWT_ISSUER = 'farm-fresh-fair-price';

// Ephemeral fallback secret generated per runtime if JWT_SECRET is not provided in env.
// Never hardcodes a literal secret in source code.
let runtimeSecret = null;

export function getJwtSecret() {
  const configured = process.env.JWT_SECRET || process.env.AUTH_SECRET;
  if (configured && configured.trim().length >= 32) {
    return configured.trim();
  }
  if (!runtimeSecret) {
    runtimeSecret = crypto.randomBytes(64).toString('hex');
  }
  return runtimeSecret;
}

export function isOtpConfigured() {
  return (
    process.env.OTP_ENABLED === 'true' &&
    Boolean(process.env.SMS_WEBHOOK_URL && process.env.SMS_WEBHOOK_URL.trim())
  );
}

export function isEmailGatewayConfigured() {
  return Boolean(process.env.EMAIL_WEBHOOK_URL && process.env.EMAIL_WEBHOOK_URL.trim());
}

export async function hashPassword(password) {
  return bcrypt.hash(String(password), BCRYPT_ROUNDS);
}

export async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  return bcrypt.compare(String(password), storedHash);
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function createJwtToken(user) {
  const jti = crypto.randomUUID();
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      jti,
    },
    getJwtSecret(),
    {
      expiresIn: JWT_EXPIRES_IN,
      issuer: JWT_ISSUER,
    }
  );
}

export function verifyJwtToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    return jwt.verify(token, getJwtSecret(), { issuer: JWT_ISSUER });
  } catch {
    return null;
  }
}

export function getRedirectPathForRole(role) {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'farmer') return '/dashboard/farmer';
  return '/dashboard/customer';
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizeMobile(mobile) {
  const cleaned = String(mobile || '').replace(/[\s\-().]/g, '');
  return cleaned;
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isValidMobile(mobile) {
  const normalized = normalizeMobile(mobile);
  return /^\+?[0-9]{10,15}$/.test(normalized);
}

export function validatePasswordStrength(password) {
  const value = String(password || '');
  if (value.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(value)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(value)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/[0-9]/.test(value)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(value)) {
    return 'Password must include at least one special character.';
  }
  return null;
}

export const ALLOWED_AGRICULTURAL_CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Grains',
  'Pulses',
  'Dairy',
];

// Simple in-memory brute-force protection keyed by IP + email
const loginAttempts = new Map();
const MAX_ATTEMPTS = 5;
const LOCK_WINDOW_MS = 10 * 60 * 1000;

export function checkLoginRateLimit(key) {
  const entry = loginAttempts.get(key);
  if (!entry) return { allowed: true };
  if (Date.now() > entry.resetAt) {
    loginAttempts.delete(key);
    return { allowed: true };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.resetAt - Date.now()) / 1000),
    };
  }
  return { allowed: true };
}

export function recordFailedLogin(key) {
  const existing = loginAttempts.get(key);
  const now = Date.now();
  if (!existing || now > existing.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOCK_WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

export function clearFailedLogins(key) {
  loginAttempts.delete(key);
}
