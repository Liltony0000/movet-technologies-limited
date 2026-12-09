import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import {
  claimAdminCredential,
  getCustomerAuthById,
  getStoredAdminCredential,
} from './db.ts';
import type { CustomerProfile } from '../src/types.ts';

const configuredTokenSecret = (process.env.ADMIN_SESSION_SECRET || '').trim();
const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);

if (isVercel && configuredTokenSecret.length < 32) {
  throw new Error('ADMIN_SESSION_SECRET must be configured with at least 32 characters on Vercel.');
}

const TOKEN_SECRET =
  configuredTokenSecret.length >= 32
    ? configuredTokenSecret
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 8;
const CUSTOMER_TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export interface AuthenticatedCustomerRequest extends Request {
  customer?: CustomerProfile;
}

export function hashPasswordWithSalt(passcode: string, saltHex: string): Buffer {
  return crypto.scryptSync(passcode, saltHex, 64);
}

export function createPasswordRecord(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasswordWithSalt(password, salt).toString('hex');
  return { salt, hash };
}

export function verifyPasswordRecord(
  password: string,
  salt: string,
  storedHashHex: string
): boolean {
  const derived = hashPasswordWithSalt(password, salt);
  const storedBuf = Buffer.from(storedHashHex, 'hex');
  if (derived.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, storedBuf);
}

function signPayload(payloadObj: Record<string, unknown>): string {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySignedPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig);
  const sigBufB = Buffer.from(expectedSig);
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<
      string,
      unknown
    >;
    if (typeof parsed.exp !== 'number' || Date.now() >= parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminAuthStatus(): Promise<{
  envConfigured: boolean;
  claimed: boolean;
}> {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  const stored = await getStoredAdminCredential();
  return {
    envConfigured: envPass.length > 0,
    claimed: stored !== null,
  };
}

export async function claimFirstRunPasscode(passcode: string): Promise<boolean> {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) {
    return false;
  }
  const { salt, hash } = createPasswordRecord(passcode);
  return claimAdminCredential(salt, hash);
}

export async function verifyAdminPasscode(passcode: string): Promise<boolean> {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) {
    const a = crypto.createHash('sha256').update(passcode).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const stored = await getStoredAdminCredential();
  if (!stored) {
    return false;
  }
  return verifyPasswordRecord(passcode, stored.salt, stored.passwordHash);
}

export function issueAdminToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  return {
    token: signPayload({ role: 'admin', exp: expiresAt }),
    expiresAt,
  };
}

export function verifyAdminToken(token: string): boolean {
  const parsed = verifySignedPayload(token);
  return Boolean(parsed && parsed.role === 'admin');
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Administrator authentication required' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Admin session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}

export function issueCustomerToken(
  customer: CustomerProfile,
  sessionVersion = 0
): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + CUSTOMER_TOKEN_TTL_MS;
  return {
    token: signPayload({
      role: 'customer',
      sub: customer.id,
      ver: sessionVersion,
      exp: expiresAt,
    }),
    expiresAt,
  };
}

export async function extractOptionalCustomer(req: Request): Promise<CustomerProfile | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parsed = verifySignedPayload(token);
  if (
    !parsed ||
    parsed.role !== 'customer' ||
    typeof parsed.sub !== 'number' ||
    typeof parsed.ver !== 'number'
  ) {
    return null;
  }
  const record = await getCustomerAuthById(parsed.sub);
  if (!record || record.sessionVersion !== parsed.ver) {
    return null;
  }
  return record.profile;
}

export async function requireCustomerAuth(
  req: AuthenticatedCustomerRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const customer = await extractOptionalCustomer(req);
    if (!customer) {
      res.status(401).json({ error: 'Customer sign-in required.' });
      return;
    }
    req.customer = customer;
    next();
  } catch (error) {
    console.error('Failed to validate customer session:', error);
    res.status(500).json({ error: 'Unable to verify customer session.' });
  }
}
