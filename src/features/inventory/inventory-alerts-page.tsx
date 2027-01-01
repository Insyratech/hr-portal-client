'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Meta } from '@/components/layout/meta';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import { useGetInventoryAlertLogQuery, useGetInventoryAlertsQuery } from '@/store/api/api';
import type { InventoryAlert, InventoryAlertLogEntry } from '@/types/api';

function kindLabel(kind: string): string {
  if (kind === 'expiry') return 'Expiry';
  if (kind === 'reorder') return 'Reorder';
  if (kind === 'velocity') return 'Velocity';
  return kind;
}

function priorityLabel(priority: InventoryAlert['priority']): string {
  if (priority === 'high') return 'High';
  if (priority === 'low') return 'Low';
  return '—';
}

function matchesAlertSearch(
  row: Pick<
    InventoryAlert,
    | 'alertKind'
    | 'title'
    | 'subjectCode'
    | 'catalogItemName'
    | 'catalogNumber'
    | 'categoryName'
    | 'locationName'
    | 'detail'
    | 'priority'
  >,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    kindLabel(row.alertKind),
    row.title,
    row.subjectCode,
    row.catalogItemName,
    row.catalogNumber,
    row.categoryName,
    row.locationName,
    row.detail,
    priorityLabel(row.priority),
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function InventoryAlertsPage() {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canView =
    permissions.includes(PERMISSIONS.INVENTORY_ALERTS_VIEW) ||
    permissions.includes(PERMISSIONS.INVENTORY_OVERVIEW_VIEW) ||
    permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, isLoading, isError } = useGetInventoryAlertsQuery(undefined, { skip: !canView });
  const { data: logData, isLoading: logLoading } = useGetInventoryAlertLogQuery(14, { skip: !canView });
  const [search, setSearch] = useState('');
  const alerts = data?.data ?? [];
  const log = logData?.data ?? [];
  const filteredAlerts = useMemo(
    () => alerts.filter((row) => matchesAlertSearch(row, search)),
    [alerts, search],
  );
  const filteredLog = useMemo(
    () => log.filter((row: InventoryAlertLogEntry) => matchesAlertSearch(row, search)),
    [log, search],
  );

  if (!canView) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Alerts" />
        <p className="text-sm text-muted">You need alerts view permission.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader kicker="Inventory" title="Alerts" />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Reorder alerts fire when a lot or pack is empty, or has less than 30% of the quantity received
        into it. Recent use sets the order priority: high use is ordered first, and low or no use is
        less urgent. Expiry and velocity still follow catalog lead days and velocity days. A daily job
        emails Inventory Managers once per lot or pack per kind.
      </p>

      <div className="mb-8 grid max-w-xl grid-cols-2 gap-3">
        <div className="rounded border border-border px-4 py-3">
          <Meta>Active now</Meta>
          <p className="mt-1 text-2xl font-medium tabular-nums">{alerts.length}</p>
        </div>
        <div className="rounded border border-border px-4 py-3">
          <Meta>Notified (14 days)</Meta>
          <p className="mt-1 text-2xl font-medium tabular-nums">{log.length}</p>
        </div>
      </div>

      {isError ? <p className="mb-4 text-sm">Unable to load alerts.</p> : null}

      <div className="mb-6 max-w-md space-y-2">
        <Label htmlFor="alerts-search">Search alerts</Label>
        <Input
          id="alerts-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Item, catalogue, code, location, priority…"
          autoComplete="off"
        />
        <p className="text-xs text-muted">
          Showing {filteredAlerts.length} of {alerts.length}
          {search.trim() ? ' matching' : ''} active alert{alerts.length === 1 ? '' : 's'}.
        </p>
      </div>

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-medium">Active alerts</h2>
        <DataTable
          columns={[
            { id: 'kind', header: 'Kind', cell: (row) => kindLabel(row.alertKind) },
            { id: 'priority', header: 'Priority', cell: (row) => priorityLabel(row.priority) },
            {
              id: 'title',
              header: 'Alert',
              cell: (row) => (
                <Link href={row.deepLink} className="underline-offset-2 hover:underline">
                  {row.title}
                </Link>
              ),
            },
            {
              id: 'catalogNumber',
              header: 'Catalogue no.',
              cell: (row) => row.catalogNumber?.trim() || '—',
            },
            { id: 'code', header: 'Code', cell: (row) => row.subjectCode || '—' },
            { id: 'location', header: 'Location', cell: (row) => row.locationName || '—' },
            { id: 'detail', header: 'Detail', cell: (row) => row.detail },
          ]}
          rows={filteredAlerts.map((row) => ({
            ...row,
            id: `${row.subjectType}:${row.subjectId}:${row.alertKind}`,
          }))}
          loading={isLoading}
          emptyTitle={search.trim() ? 'No matching alerts' : 'No active alerts'}
          emptyDescription={
            search.trim()
              ? 'Try a different search term.'
              : 'Stock levels and expiry dates are within the current thresholds.'
          }
        />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium">Recent notifications (deduped)</h2>
        <DataTable
          columns={[
            { id: 'date', header: 'Date', cell: (row) => row.alertDate },
            { id: 'kind', header: 'Kind', cell: (row) => kindLabel(row.alertKind) },
            { id: 'priority', header: 'Priority', cell: (row) => priorityLabel(row.priority) },
            {
              id: 'title',
              header: 'Alert',
              cell: (row) =>
                row.deepLink ? (
                  <Link href={row.deepLink} className="underline-offset-2 hover:underline">
                    {row.title}
                  </Link>
                ) : (
                  row.title
                ),
            },
            {
              id: 'catalogNumber',
              header: 'Catalogue no.',
              cell: (row) => row.catalogNumber?.trim() || '—',
            },
            { id: 'detail', header: 'Detail', cell: (row) => row.detail },
          ]}
          rows={filteredLog}
          loading={logLoading}
          emptyTitle={search.trim() ? 'No matching notifications' : 'No alert mail yet'}
          emptyDescription={
            search.trim()
              ? 'Try a different search term.'
              : 'After the daily job runs, claimed alerts appear here once per day per lot.'
          }
        />
      </section>
    </>
  );
}
