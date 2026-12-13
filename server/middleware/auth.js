import { verifyJwtToken } from '../auth.js';
import { RevokedToken, User } from '../models.js';

export function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export async function authenticateOptional(req) {
  const token = extractBearerToken(req);
  if (!token) return null;
  const decoded = verifyJwtToken(token);
  if (!decoded || !decoded.jti || !decoded.sub) return null;

  const revoked = await RevokedToken.findOne({ jti: decoded.jti }).lean();
  if (revoked) return null;

  const user = await User.findById(decoded.sub).select('-passwordHash').lean();
  if (!user) return null;

  return {
    user: {
      ...user,
      id: user._id.toString(),
    },
    tokenClaims: decoded,
  };
}

export async function requireAuth(req, res, next) {
  try {
    const result = await authenticateOptional(req);
    if (!result) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    req.user = result.user;
    req.tokenClaims = result.tokenClaims;
    return next();
  } catch {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'You do not have permission to access this resource.',
      });
    }
    return next();
  };
}
