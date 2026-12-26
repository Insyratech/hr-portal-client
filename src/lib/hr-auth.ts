import { clientEnv } from '@/lib/env';
import type { ApiFailure, ApiSuccess } from '@/types/api';

const ACCESS_TOKEN_KEY = 'hrportal-access-token';
const REFRESH_TOKEN_KEY = 'hrportal-refresh-token';

export type HrAuthSession = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
  user: {
    authUserId: string;
    employeeId: string;
    email: string;
  };
};

function canUseStorage(): boolean {
  return typeof window !== 'undefined';
}

export function readHrAccessToken(): string | null {
  if (!canUseStorage()) return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function readHrRefreshToken(): string | null {
  if (!canUseStorage()) return null;
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function storeHrSession(session: Pick<HrAuthSession, 'accessToken' | 'refreshToken'>): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, session.accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, session.refreshToken);
}

export function storeHrAccessToken(accessToken: string): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
}

export function clearHrSession(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function postAuth<T>(path: string, body: unknown, accessToken?: string | null): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${clientEnv.apiUrl}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  let payload: ApiSuccess<T> | ApiFailure | null = null;
  try {
    payload = (await response.json()) as ApiSuccess<T> | ApiFailure;
  } catch {
    throw new Error('Unable to reach the sign-in service.');
  }
  if (!response.ok || !payload.success) {
    const message = payload && !payload.success ? payload.error.message : 'Request failed.';
    throw new Error(message);
  }
  return payload.data;
}

export async function loginWithPassword(email: string, password: string): Promise<HrAuthSession> {
  const session = await postAuth<HrAuthSession>('/api/v1/auth/login', { email, password });
  storeHrSession(session);
  return session;
}

export async function refreshHrSession(): Promise<HrAuthSession | null> {
  const refreshToken = readHrRefreshToken();
  if (!refreshToken) {
    return null;
  }

  try {
    const session = await postAuth<HrAuthSession>('/api/v1/auth/refresh', { refreshToken });
    storeHrSession(session);
    return session;
  } catch {
    clearHrSession();
    return null;
  }
}

export async function logoutHrSession(): Promise<void> {
  const refreshToken = readHrRefreshToken();
  try {
    await postAuth<{ signedOut: true }>('/api/v1/auth/logout', refreshToken ? { refreshToken } : {});
  } catch {
    // Local sign-out still proceeds if the API is unreachable.
  } finally {
    clearHrSession();
  }
}

export async function changeHrPassword(currentPassword: string, newPassword: string): Promise<HrAuthSession> {
  const session = await postAuth<HrAuthSession>(
    '/api/v1/auth/change-password',
    { currentPassword, newPassword },
    readHrAccessToken(),
  );
  storeHrSession(session);
  return session;
}

export async function resetHrPassword(token: string, newPassword: string): Promise<void> {
  await postAuth<{ reset: true }>('/api/v1/auth/reset-password', { token, newPassword });
}
