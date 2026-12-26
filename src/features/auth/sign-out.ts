import { unregisterWebPush } from '@/features/notifications/web-push-bootstrap';
import { logoutHrSession } from '@/lib/hr-auth';
import { clearPasswordAuth } from '@/lib/session-policy';
import type { AppDispatch } from '@/store/store';
import { clearSession } from '@/store/slices/auth-slice';
import { clearPermissions } from '@/store/slices/permissions-slice';

/** Clears the HR session, Redux auth, and web-push registration. */
export async function performSignOut(dispatch: AppDispatch): Promise<void> {
  await unregisterWebPush(dispatch);
  await logoutHrSession();
  clearPasswordAuth();
  dispatch(clearPermissions());
  dispatch(clearSession());
}
