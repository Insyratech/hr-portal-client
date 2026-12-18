'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { isGeneralManager, isHrManager, isSuperAdmin } from '@/features/auth/role-access';
import { useAccessibleSearchCatalog } from '@/features/search/use-accessible-search-catalog';
import { PERMISSIONS } from '@/types/permissions';
import { useLazyGetEmployeesQuery } from '@/store/api/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setCommandPaletteOpen } from '@/store/slices/ui-slice';

const FEATURE_LIMIT = 12;
const EMPLOYEE_LIMIT = 6;

export function CommandPalette() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const open = useAppSelector((state) => state.ui.commandPaletteOpen);
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const roles = useAppSelector((state) => state.auth.user?.roles ?? []);
  const directoryBase = isSuperAdmin(roles)
    ? '/super-admin/employees'
    : isHrManager(roles)
      ? '/hr/employees'
      : isGeneralManager(roles)
        ? '/gm/employees'
        : null;
  const canSearchEmployees =
    Boolean(directoryBase) &&
    (permissions.includes(PERMISSIONS.USERS_VIEW) || permissions.includes(PERMISSIONS.USERS_MANAGE));

  const [query, setQuery] = useState('');
  const [searchEmployees, { data: employeeData, isFetching: employeesFetching }] =
    useLazyGetEmployeesQuery();
  const { matches: featureMatches } = useAccessibleSearchCatalog(query);

  const trimmed = query.trim();
  const featureResults = useMemo(
    () => featureMatches.slice(0, FEATURE_LIMIT),
    [featureMatches],
  );
  const employees = employeeData?.data ?? [];
  const employeeResults = useMemo(
    () => (canSearchEmployees && trimmed ? employees.slice(0, EMPLOYEE_LIMIT) : []),
    [canSearchEmployees, employees, trimmed],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        dispatch(setCommandPaletteOpen(true));
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open || !canSearchEmployees || !trimmed) return;

    const handle = window.setTimeout(() => {
      void searchEmployees({ q: trimmed });
    }, 200);

    return () => window.clearTimeout(handle);
  }, [canSearchEmployees, open, searchEmployees, trimmed]);

  function closeAndGo(href: string) {
    dispatch(setCommandPaletteOpen(false));
    router.push(href);
  }

  const showEmpty =
    trimmed.length > 0 &&
    featureResults.length === 0 &&
    employeeResults.length === 0 &&
    !employeesFetching;

  return (
    <Dialog open={open} onOpenChange={(next) => dispatch(setCommandPaletteOpen(next))}>
      <DialogContent className="max-w-lg">
        <DialogTitle>Search</DialogTitle>
        <Input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search pages, features…"
          className="mt-4"
          aria-label="Search pages and features"
        />
        <ul className="mt-4 max-h-80 overflow-y-auto">
          {featureResults.length > 0 ? (
            <>
              <li className="px-2 pb-1 pt-1 text-[10px] uppercase tracking-[0.16em] text-muted">
                {trimmed ? 'Pages & features' : 'Your pages'}
              </li>
              {featureResults.map((entry) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className="flex items-start gap-2.5 rounded px-2 py-2 text-sm hover:bg-surface"
                    onClick={(event) => {
                      event.preventDefault();
                      closeAndGo(entry.href);
                    }}
                  >
                    <Icon name={entry.icon} className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                    <span className="min-w-0">
                      <span className="block font-medium">{entry.label}</span>
                      <span className="block truncate text-xs text-muted">{entry.section}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </>
          ) : null}

          {canSearchEmployees && trimmed ? (
            <>
              <li className="px-2 pb-1 pt-3 text-[10px] uppercase tracking-[0.16em] text-muted">
                Employees
              </li>
              {employeesFetching && employeeResults.length === 0 ? (
                <li className="px-2 py-2 text-sm text-muted">Searching employees…</li>
              ) : null}
              {employeeResults.map((employee) => {
                const href = `${directoryBase!}/${employee.id}`;
                return (
                  <li key={employee.id}>
                    <Link
                      href={href}
                      className="flex items-center gap-2.5 rounded px-2 py-2 text-sm hover:bg-surface"
                      onClick={(event) => {
                        event.preventDefault();
                        closeAndGo(href);
                      }}
                    >
                      <Icon name="user" className="h-3.5 w-3.5 shrink-0 opacity-70" />
                      <span className="min-w-0">
                        <span className="font-medium">{employee.fullName}</span>
                        <span className="ml-2 text-muted">{employee.employeeCode}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
              {!employeesFetching && employeeResults.length === 0 ? (
                <li className="px-2 py-2 text-sm text-muted">No employees match.</li>
              ) : null}
            </>
          ) : null}

          {showEmpty ? (
            <li className="px-2 py-2 text-sm text-muted">
              No pages or features match “{trimmed}”.
            </li>
          ) : null}

          {!trimmed && featureResults.length === 0 ? (
            <li className="px-2 py-2 text-sm text-muted">No pages available for your access.</li>
          ) : null}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
