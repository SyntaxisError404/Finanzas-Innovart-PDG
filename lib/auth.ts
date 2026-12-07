import crypto from 'crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'innovart_session';
export const DEFAULT_DASHBOARD_PASSWORD =
  process.env.DASHBOARD_PASSWORD || 'ArtInno!2026';

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  'innovart-gestion-finanzas-internal-hmac-key-2026';

export interface AuthSession {
  username: string;
  issuedAt: number;
}

function signPayload(payloadBase64: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadBase64)
    .digest('base64url');
}

export function createSessionToken(username: string): string {
  const payload: AuthSession = {
    username: username.trim(),
    issuedAt: Date.now(),
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const signature = signPayload(payloadBase64);
  return `${payloadBase64}.${signature}`;
}

export function verifySessionToken(token?: string | null): AuthSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadBase64, signature] = parts;
  if (!payloadBase64 || !signature) return null;

  const expectedSignature = signPayload(payloadBase64);
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);

  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadBase64, 'base64url').toString('utf8')
    ) as AuthSession;
    if (!parsed || typeof parsed.username !== 'string' || !parsed.username.trim()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function verifyDashboardPassword(inputPassword: string): boolean {
  const expectedBuf = Buffer.from(DEFAULT_DASHBOARD_PASSWORD, 'utf8');
  const providedBuf = Buffer.from(inputPassword, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
