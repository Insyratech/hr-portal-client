'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  clearPasswordAuth,
  shouldRequirePasswordReauth,
  touchPasswordAuthIfMissing,
} from '@/lib/session-policy';
import { clearHrSession, readHrAccessToken, refreshHrSession } from '@/lib/hr-auth';
import { unregisterWebPush } from '@/features/notifications/web-push-bootstrap';
import { performSignOut } from '@/features/auth/sign-out';
import { api } from '@/store/api/api';
import { useAppDispatch } from '@/store/hooks';
import { clearSession, setAccessToken, setHydrated, setSession } from '@/store/slices/auth-slice';
import { clearPermissions, setPermissions } from '@/store/slices/permissions-slice';
import type { Permission } from '@/types/permissions';

export function SessionBootstrap() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    let hadSession = false;

    async function expirePasswordSession(): Promise<void> {
      if (hadSession) {
        void unregisterWebPush(dispatch);
      }
      clearPasswordAuth();
      await performSignOut(dispatch);
      hadSession = false;
      router.replace('/login?reason=credential_expired');
    }

    async function applyAccessToken(accessToken: string | null): Promise<void> {
      if (!accessToken) {
        if (hadSession) {
          void unregisterWebPush(dispatch);
        }
        dispatch(clearPermissions());
        dispatch(clearSession());
        hadSession = false;
        return;
      }

      if (shouldRequirePasswordReauth()) {
        await expirePasswordSession();
        return;
      }
      touchPasswordAuthIfMissing();

      dispatch(setAccessToken(accessToken));
      const result = await dispatch(api.endpoints.getMe.initiate(undefined, { forceRefetch: true }));
      if (cancelled) {
        return;
      }

      if ('data' in result && result.data?.success) {
        const me = result.data.data;
        const latestAccessToken = readHrAccessToken() ?? accessToken;
        dispatch(
          setSession({
            accessToken: latestAccessToken,
            user: {
              employeeId: me.employeeId,
              authUserId: me.authUserId,
              name: me.fullName,
              email: me.email,
              roles: me.roles,
            },
          }),
        );
        dispatch(setPermissions(me.permissions as Permission[]));
        hadSession = true;
        return;
      }

      if (hadSession) {
        void unregisterWebPush(dispatch);
      }
      dispatch(clearPermissions());
      dispatch(clearSession());
      hadSession = false;
    }

    async function restoreSession(): Promise<void> {
      const stored = readHrAccessToken();
      if (stored) {
        await applyAccessToken(stored);
        if (!cancelled && hadSession) {
          dispatch(setHydrated(true));
          return;
        }
      }

      const refreshed = await refreshHrSession();
      if (cancelled) {
        return;
      }
      if (!refreshed) {
        clearHrSession();
      }
      await applyAccessToken(refreshed?.accessToken ?? null);
      if (!cancelled) {
        dispatch(setHydrated(true));
      }
    }

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, [dispatch, router]);

  return null;
}
