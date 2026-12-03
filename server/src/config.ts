import dotenv from 'dotenv';
import path from 'node:path';

// Load server/.env (falls back silently to defaults — demo mode needs none).
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const bool = (v: string | undefined, fallback = false) =>
  v === undefined || v === '' ? fallback : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
const int = (v: string | undefined, fallback: number) => {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
};

export type AppMode = 'demo' | 'live';
export type PaymentProvider = 'simulated' | 'razorpay-test';

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  port: int(process.env.PORT, 4000),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:4173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  /** demo = seeded in-memory dataset + simulated payments. */
  mode: (process.env.APP_MODE === 'live' ? 'live' : 'demo') as AppMode,
  databaseUrl: process.env.DATABASE_URL?.trim() || '',

  auth: {
    jwtSecret: process.env.JWT_SECRET || 'railseva-dev-secret-change-me',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    bcryptRounds: int(process.env.BCRYPT_ROUNDS, 10),
    otpEnabled: bool(process.env.OTP_ENABLED, false),
  },

  payments: {
    provider: (process.env.PAYMENT_PROVIDER === 'razorpay-test'
      ? 'razorpay-test'
      : 'simulated') as PaymentProvider,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
    convenienceFee: { SL: int(process.env.CONVENIENCE_FEE_SL, 20), AC: int(process.env.CONVENIENCE_FEE_AC, 40) },
    gstPercent: int(process.env.GST_PERCENT, 5),
  },

  notifications: {
    emailProvider: process.env.EMAIL_PROVIDER || 'console',
    smsProvider: process.env.SMS_PROVIDER || 'console',
    from: process.env.EMAIL_FROM || 'no-reply@railseva.demo',
    smtp: {
      host: process.env.SMTP_HOST || '',
      port: int(process.env.SMTP_PORT, 587),
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
    msg91: { authKey: process.env.MSG91_AUTH_KEY || '', senderId: process.env.MSG91_SENDER_ID || 'RAILSV' },
  },

  /** Authorised railway data provider. Empty = demo data only. */
  railwayApi: {
    baseUrl: process.env.RAILWAY_API_BASE_URL || '',
    key: process.env.RAILWAY_API_KEY || '',
    provider: process.env.RAILWAY_API_PROVIDER || '',
    get configured() {
      return Boolean(process.env.RAILWAY_API_BASE_URL && process.env.RAILWAY_API_KEY);
    },
  },

  seed: {
    adminEmail: process.env.SEED_ADMIN_EMAIL || 'admin@railseva.demo',
    adminPassword: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
    userEmail: process.env.SEED_DEMO_USER_EMAIL || 'nitin@example.com',
    userPassword: process.env.SEED_DEMO_USER_PASSWORD || 'Demo@12345',
  },
};

/** True when data is generated rather than fetched from a real provider. */
export const isDemoData = !config.railwayApi.configured;
