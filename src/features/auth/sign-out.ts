import { unregisterWebPush } from '@/features/notifications/web-push-bootstrap';
import { logoutHrSession } from '@/lib/hr-auth';
import { isSupabaseBrowserConfigured } from '@/lib/env';
import { clearPasswordAuth } from '@/lib/session-policy';
import { getSupabaseBrowserClient } from '@/lib/supabase';
import type { AppDispatch } from '@/store/store';
import { clearSession } from '@/store/slices/auth-slice';
import { clearPermissions } from '@/store/slices/permissions-slice';

/** Clears the HR session, leftover Supabase storage session, Redux auth, and web-push registration. */
export async function performSignOut(dispatch: AppDispatch): Promise<void> {
  await unregisterWebPush(dispatch);
  await logoutHrSession();

  if (isSupabaseBrowserConfigured()) {
    try {
      await getSupabaseBrowserClient().auth.signOut();
    } catch {
      // Storage still uses Supabase; auth no longer depends on this session.
    }
  }

  clearPasswordAuth();
  dispatch(clearPermissions());
  dispatch(clearSession());
}
