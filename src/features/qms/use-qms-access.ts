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
    formDepartments: access?.formDepartments ?? access?.departments ?? [],
    isLoading: Boolean(user) && isLoading,
    isError,
  };
}

/** Forms are available to every signed-in employee. Other QMS pages stay assignment-based. */
export function useQmsNavItems(): readonly NavItem[] {
  const user = useAppSelector((state) => state.auth.user);
  const { hasPortalAccess } = useQmsAccess();
  if (!user) return [];
  if (hasPortalAccess) return QMS_NAV;
  return QMS_NAV.filter((item) => item.href === '/qms/forms');
}
