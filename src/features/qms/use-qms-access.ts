'use client';

import { QMS_NAV, type NavItem } from '@/constants/nav';
import { useGetQmsMyAccessQuery } from '@/store/api/api';
import { useAppSelector } from '@/store/hooks';

/**
 * Assignment-based QMS portal access (department incharge and/or high-authority).
 * Not an ERP managerial hat — see Super Admin → QMS access.
 */
export function useQmsAccess() {
  const user = useAppSelector((state) => state.auth.user);
  const { data, isLoading, isError } = useGetQmsMyAccessQuery(undefined, { skip: !user });
  const access = data?.data;
  const hasPortalAccess = Boolean(access?.hasPortalAccess);

  return {
    access,
    hasPortalAccess,
    highAuthority: Boolean(access?.highAuthority),
    departments: access?.departments ?? [],
    isLoading: Boolean(user) && isLoading,
    isError,
  };
}

/** Nav items for the QMS section, or empty when the employee has no assignment. */
export function useQmsNavItems(): readonly NavItem[] {
  const { hasPortalAccess } = useQmsAccess();
  if (!hasPortalAccess) return [];
  return QMS_NAV;
}
