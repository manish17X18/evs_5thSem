import crypto from 'crypto';

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const AUTH_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Lightweight HMAC-SHA256 Role-Based Authentication Service (Viewer vs Admin).
 */
export class AuthService {
  login(username, password) {
    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      username.trim() !== ADMIN_USERNAME ||
      password !== ADMIN_PASSWORD
    ) {
      return null;
    }

    const payload = {
      username: ADMIN_USERNAME,
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto
      .createHmac('sha256', AUTH_SECRET)
      .update(encoded)
      .digest('base64url');

    return {
      token: `${encoded}.${sig}`,
      user: { username: payload.username, role: payload.role },
    };
  }

  verifyToken(token) {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', AUTH_SECRET)
      .update(encoded)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    try {
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      if (!payload || !payload.exp || Date.now() > payload.exp) {
        return null;
      }
      return { username: payload.username, role: payload.role };
    } catch {
      return null;
    }
  }
}

export function createRequireAdmin(authService) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const user = authService.verifyToken(token);
    if (!user || user.role !== 'admin') {
      return res.status(401).json({
        status: 'error',
        message: 'Admin authentication required for this action.',
      });
    }
    req.user = user;
    return next();
  };
}
