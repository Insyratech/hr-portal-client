'use client';

import { useMemo } from 'react';
import { useWorkNavGroups } from '@/components/layout/employee-work-sidebar';
import { useQmsNavItems } from '@/features/qms/use-qms-access';
import {
  buildAccessibleSearchCatalog,
  filterAccessibleSearchCatalog,
  type AccessibleSearchEntry,
} from '@/features/search/accessible-search-catalog';
import { useMyProjectNavItems } from '@/features/work/my-projects';
import { useAppSelector } from '@/store/hooks';

export function useAccessibleSearchCatalog(query: string): {
  catalog: AccessibleSearchEntry[];
  matches: AccessibleSearchEntry[];
} {
  const roles = useAppSelector((state) => state.auth.user?.roles ?? []);
  const qmsItems = useQmsNavItems();
  const myProjectItems = useMyProjectNavItems();
  const { workItems } = useWorkNavGroups();

  const catalog = useMemo(
    () =>
      buildAccessibleSearchCatalog({
        roles,
        qmsItems,
        myProjectItems,
        workItems,
      }),
    [roles, qmsItems, myProjectItems, workItems],
  );

  const matches = useMemo(
    () => filterAccessibleSearchCatalog(catalog, query),
    [catalog, query],
  );

  return { catalog, matches };
}
