import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_DATABASE } from '../src/data/seedData.ts';
import type { StoreDatabase } from '../src/types/store.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : IN_MEMORY_SESSION_SECRET;
}

export function ensureDirectories(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function readDatabase(): StoreDatabase {
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const initial = structuredClone(INITIAL_DATABASE);
    writeDatabase(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
    return {
      products: Array.isArray(parsed.products) ? parsed.products : INITIAL_DATABASE.products,
      categories: Array.isArray(parsed.categories) ? parsed.categories : INITIAL_DATABASE.categories,
      orders: Array.isArray(parsed.orders) ? parsed.orders : INITIAL_DATABASE.orders,
      settings: parsed.settings ? parsed.settings : INITIAL_DATABASE.settings,
      newsletterSubscribers: Array.isArray(parsed.newsletterSubscribers)
        ? parsed.newsletterSubscribers
        : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
    };
  } catch {
    const initial = structuredClone(INITIAL_DATABASE);
    writeDatabase(initial);
    return initial;
  }
}

export function writeDatabase(db: StoreDatabase): void {
  ensureDirectories();
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function pushActivity(db: StoreDatabase, message: string): void {
  db.activityLog.unshift({
    id: `act-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    message,
    timestamp: new Date().toISOString(),
  });
  if (db.activityLog.length > 50) {
    db.activityLog = db.activityLog.slice(0, 50);
  }
}

interface StoredAdminCredential {
  salt: string;
  hash: string;
  createdAt: string;
}

function readStoredCredential(): StoredAdminCredential | null {
  ensureDirectories();
  if (!fs.existsSync(AUTH_FILE)) {
    return null;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf-8')) as StoredAdminCredential;
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function constantTimeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAdminAuthMeta(): {
  envManaged: boolean;
  configured: boolean;
  requiresSetup: boolean;
} {
  const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
  if (envPass.length > 0) {
    return { envManaged: true, configured: true, requiresSetup: false };
  }
  const stored = readStoredCredential();
  if (stored) {
    return { envManaged: false, configured: true, requiresSetup: false };
  }
  return { envManaged: false, configured: false, requiresSetup: true };
}

export function setupInitialAdminPasscode(passcode: string): boolean {
  const meta = getAdminAuthMeta();
  if (!meta.requiresSetup) {
    return false;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(passcode, salt);
  const payload: StoredAdminCredential = {
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };
  ensureDirectories();
  fs.writeFileSync(AUTH_FILE, JSON.stringify(payload, null, 2), 'utf-8');
  return true;
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
  if (envPass.length > 0) {
    return constantTimeCompare(passcode, envPass);
  }
  const stored = readStoredCredential();
  if (!stored) return false;
  const candidate = hashPassword(passcode, stored.salt);
  return constantTimeCompare(candidate, stored.hash);
}

export function issueAdminToken(): string {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + 12 * 60 * 60 * 1000;
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = Buffer.from(JSON.stringify({ role: 'admin', issuedAt, expiresAt, nonce })).toString(
    'base64url',
  );
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token: string | undefined): boolean {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  if (!constantTimeCompare(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      expiresAt?: number;
    };
    if (decoded.role !== 'admin') return false;
    if (!decoded.expiresAt || Date.now() > decoded.expiresAt) return false;
    return true;
  } catch {
    return false;
  }
}
