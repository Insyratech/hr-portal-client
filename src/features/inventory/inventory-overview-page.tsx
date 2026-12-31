'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '@/components/layout/page-header';
import { Meta } from '@/components/layout/meta';
import { useTheme } from '@/components/theme-provider';
import { formatInr } from '@/features/finance/finance-procurement-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  INVENTORY_PERIOD_OPTIONS,
  inventoryMonthRange,
  queryFromPeriodSelection,
  type InventoryReportQuery,
} from '@/features/inventory/inventory-report-range';
import { CHART, chartTooltipStyle } from '@/features/reports/chart-theme';
import { useAppSelector } from '@/store/hooks';
import {
  useGetInventoryAlertsQuery,
  useGetInventoryOverviewQuery,
  useGetInventoryReportsQuery,
} from '@/store/api/api';
import { PERMISSIONS } from '@/types/permissions';
import type { InventoryAlertKind, InventoryReportPeriod } from '@/types/api';

const QUICK_LINKS = [
  { href: '/inventory/receive', label: 'Receive stock' },
  { href: '/inventory/lots', label: 'Lots' },
  { href: '/inventory/catalog', label: 'Catalog' },
  { href: '/inventory/scan', label: 'Scan' },
  { href: '/inventory/alerts', label: 'Alerts' },
  { href: '/inventory/reports', label: 'Reports' },
  { href: '/inventory/lab-recipes', label: 'Lab recipes' },
  { href: '/inventory/log', label: 'Log' },
] as const;

type PeriodSelection = InventoryReportPeriod | 'last_month';

const ALERT_KIND_LABEL: Record<InventoryAlertKind, string> = {
  expiry: 'Expiry',
  reorder: 'Reorder',
  velocity: 'Velocity',
};

function topRows<T>(rows: T[], limit = 6): T[] {
  return rows.slice(0, limit);
}

function shortLabel(value: string): string {
  return value.length > 18 ? `${value.slice(0, 17)}…` : value;
}

export function InventoryOverviewPage() {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canView = permissions.includes(PERMISSIONS.INVENTORY_OVERVIEW_VIEW);
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const tooltip = chartTooltipStyle(isDark);
  const axisStroke = isDark ? '#737373' : '#a3a3a3';
  const gridStroke = isDark ? '#262626' : '#e5e5e5';
  const monthDefaults = useMemo(() => inventoryMonthRange(0), []);
  const [selection, setSelection] = useState<PeriodSelection>('month');
  const [customFrom, setCustomFrom] = useState(monthDefaults.from);
  const [customTo, setCustomTo] = useState(monthDefaults.to);
  const [applied, setApplied] = useState<InventoryReportQuery>({ period: 'month' });

  const { data, isLoading, isError } = useGetInventoryOverviewQuery(undefined, {
    skip: !canView,
  });
  const {
    data: reportsData,
    isLoading: reportsLoading,
    isError: reportsError,
    isFetching: reportsFetching,
  } = useGetInventoryReportsQuery(applied, { skip: !canView });
  const {
    data: alertsData,
    isLoading: alertsLoading,
    isError: alertsError,
  } = useGetInventoryAlertsQuery(undefined, { skip: !canView });

  const overview = data?.data;
  const counts = overview?.counts;
  const reports = reportsData?.data;
  const alerts = alertsData?.data ?? [];

  const spendChart = useMemo(
    () =>
      topRows(reports?.spend.byCategory ?? []).map((row) => ({
        name: row.name,
        amount: row.amount,
      })),
    [reports],
  );
  const usageChart = useMemo(
    () =>
      topRows(reports?.usage.byCatalogItem ?? []).map((row) => ({
        name: row.name,
        issues: row.issueCount,
      })),
    [reports],
  );
  const consumedRows = reports?.usage.byCatalogItem ?? [];
  const periodLabel = reports?.range.label ?? 'this month';
  const employeeChart = useMemo(
    () =>
      topRows(reports?.usage.byEmployee ?? []).map((row) => ({
        name: row.name,
        issues: row.issueCount,
      })),
    [reports],
  );
  const alertKindChart = useMemo(() => {
    const countsByKind: Record<InventoryAlertKind, number> = {
      expiry: 0,
      reorder: 0,
      velocity: 0,
    };
    for (const alert of alerts) {
      countsByKind[alert.alertKind] += 1;
    }
    return (Object.keys(ALERT_KIND_LABEL) as InventoryAlertKind[]).map((kind) => ({
      name: ALERT_KIND_LABEL[kind],
      count: countsByKind[kind],
    }));
  }, [alerts]);

  if (!canView) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Overview" />
        <p className="max-w-2xl text-sm text-muted">
          You need inventory overview permission to open this workspace.
        </p>
      </>
    );
  }

  const kpiValue = (ready: boolean, value: string | number) => (ready ? value : '—');

  return (
    <>
      <PageHeader kicker="Inventory" title={overview?.title ?? 'Overview'} />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        {isLoading
          ? 'Loading inventory workspace…'
          : isError
            ? 'Unable to load inventory overview.'
            : 'Stock, usage, spend, and alerts at a glance. Charts follow the selected period.'}
      </p>

      <form
        className="mb-8 flex max-w-3xl flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setApplied(queryFromPeriodSelection(selection, customFrom, customTo));
        }}
      >
        <div className="min-w-[10rem]">
          <Label htmlFor="inv-overview-period">Period</Label>
          <select
            id="inv-overview-period"
            className="mt-1 flex h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
            value={selection}
            onChange={(event) => setSelection(event.target.value as PeriodSelection)}
          >
            {INVENTORY_PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {selection === 'custom' ? (
          <>
            <div>
              <Label htmlFor="inv-overview-from">From</Label>
              <Input
                id="inv-overview-from"
                type="date"
                className="mt-1"
                value={customFrom}
                onChange={(event) => setCustomFrom(event.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="inv-overview-to">To</Label>
              <Input
                id="inv-overview-to"
                type="date"
                className="mt-1"
                value={customTo}
                onChange={(event) => setCustomTo(event.target.value)}
                required
              />
            </div>
          </>
        ) : null}
        <Button type="submit" disabled={reportsFetching}>
          {reportsFetching ? 'Loading…' : 'Apply period'}
        </Button>
      </form>

      <div className="mb-8 grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(
          [
            ['Active lots', kpiValue(Boolean(counts), counts?.activeLots ?? 0), '/inventory/lots'],
            ['Catalog', kpiValue(Boolean(counts), counts?.catalogItems ?? 0), '/inventory/catalog'],
            ['Plastic', kpiValue(Boolean(counts), counts?.plasticStock ?? 0), '/inventory/plastic'],
            ['Open alerts', kpiValue(!alertsLoading && !alertsError, alerts.length), '/inventory/alerts'],
            [
              'Spend in period',
              kpiValue(Boolean(reports), reports ? formatInr(reports.spend.total) : '—'),
              '/inventory/reports',
            ],
            [
              'Issues in period',
              kpiValue(Boolean(reports), reports?.usage.issueCount ?? 0),
              '/inventory/log',
            ],
          ] as const
        ).map(([label, value, href]) => (
          <Link
            key={label}
            href={href}
            className="rounded border border-border px-4 py-3 transition-colors hover:bg-surface"
          >
            <p className="text-2xl font-medium tabular-nums">{value}</p>
            <p className="text-xs text-muted">{label}</p>
          </Link>
        ))}
      </div>

      <div className="mb-10 grid gap-6 lg:grid-cols-2">
        <section className="rounded border border-border p-4">
          <h2 className="text-sm font-medium">Spend by category</h2>
          <Meta>{periodLabel}</Meta>
          <div className="mt-4 h-56">
            {reportsLoading ? (
              <p className="text-sm text-muted">Loading spend…</p>
            ) : reportsError ? (
              <p className="text-sm text-muted">Unable to load spend.</p>
            ) : spendChart.length === 0 ? (
              <p className="text-sm text-muted">No purchase spend recorded in this period.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={spendChart} margin={{ top: 8, right: 8, left: 0, bottom: 28 }}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke={axisStroke}
                    tick={{ fill: axisStroke, fontSize: 11 }}
                    interval={0}
                    tickFormatter={shortLabel}
                  />
                  <YAxis stroke={axisStroke} tick={{ fill: axisStroke, fontSize: 11 }} />
                  <Tooltip {...tooltip} formatter={(value) => formatInr(Number(value ?? 0))} />
                  <Bar dataKey="amount" fill={CHART.teal} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded border border-border p-4">
          <h2 className="text-sm font-medium">Usage by item</h2>
          <Meta>Issues in {periodLabel}</Meta>
          <div className="mt-4 h-56">
            {reportsLoading ? (
              <p className="text-sm text-muted">Loading usage…</p>
            ) : reportsError ? (
              <p className="text-sm text-muted">Unable to load usage.</p>
            ) : usageChart.length === 0 ? (
              <p className="text-sm text-muted">No issue movements in this period.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={usageChart} margin={{ top: 8, right: 8, left: 0, bottom: 28 }}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke={axisStroke}
                    tick={{ fill: axisStroke, fontSize: 11 }}
                    interval={0}
                    tickFormatter={shortLabel}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke={axisStroke}
                    tick={{ fill: axisStroke, fontSize: 11 }}
                  />
                  <Tooltip {...tooltip} />
                  <Bar dataKey="issues" fill={CHART.sky} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded border border-border p-4">
          <h2 className="text-sm font-medium">Usage by person</h2>
          <Meta>Who issued stock in {periodLabel}</Meta>
          <div className="mt-4 h-56">
            {reportsLoading ? (
              <p className="text-sm text-muted">Loading usage…</p>
            ) : reportsError ? (
              <p className="text-sm text-muted">Unable to load usage.</p>
            ) : employeeChart.length === 0 ? (
              <p className="text-sm text-muted">No employee issues in this period.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={employeeChart} margin={{ top: 8, right: 8, left: 0, bottom: 28 }}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke={axisStroke}
                    tick={{ fill: axisStroke, fontSize: 11 }}
                    interval={0}
                    tickFormatter={shortLabel}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke={axisStroke}
                    tick={{ fill: axisStroke, fontSize: 11 }}
                  />
                  <Tooltip {...tooltip} />
                  <Bar dataKey="issues" fill={CHART.violet} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded border border-border p-4">
          <h2 className="text-sm font-medium">Alerts by type</h2>
          <Meta>Open expiry, reorder, and velocity</Meta>
          <div className="mt-4 h-56">
            {alertsLoading ? (
              <p className="text-sm text-muted">Loading alerts…</p>
            ) : alertsError ? (
              <p className="text-sm text-muted">Unable to load alerts.</p>
            ) : alerts.length === 0 ? (
              <p className="text-sm text-muted">No open alerts to chart.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={alertKindChart} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke={axisStroke}
                    tick={{ fill: axisStroke, fontSize: 11 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke={axisStroke}
                    tick={{ fill: axisStroke, fontSize: 11 }}
                  />
                  <Tooltip {...tooltip} />
                  <Bar dataKey="count" fill={CHART.amber} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <section className="mb-10 max-w-3xl">
        <h2 className="text-sm font-medium">Most consumed items</h2>
        <Meta>Ranked by issue count, with quantity consumed in {periodLabel}</Meta>
        <div className="mt-3">
          {reportsLoading ? (
            <p className="text-sm text-muted">Loading consumption…</p>
          ) : reportsError ? (
            <p className="text-sm text-muted">Unable to load consumption.</p>
          ) : consumedRows.length === 0 ? (
            <p className="text-sm text-muted">No stock was issued in this period.</p>
          ) : (
            <ul className="divide-y divide-border rounded border border-border">
              {consumedRows.slice(0, 10).map((row) => (
                <li key={row.id} className="flex items-baseline justify-between gap-3 px-4 py-3 text-sm">
                  <span className="font-medium">{row.name}</span>
                  <span className="shrink-0 text-muted">
                    {row.qty} {row.unit} · {row.issueCount} issue{row.issueCount === 1 ? '' : 's'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mb-10 max-w-3xl">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">Open alerts</h2>
            <Meta>Expiry, reorder, and velocity</Meta>
          </div>
          <Link href="/inventory/alerts" className="text-sm text-muted hover:text-foreground">
            View all
          </Link>
        </div>
        {alertsLoading ? (
          <p className="text-sm text-muted">Loading alerts…</p>
        ) : alertsError ? (
          <p className="text-sm text-muted">Unable to load alerts.</p>
        ) : alerts.length === 0 ? (
          <p className="text-sm text-muted">No active alerts. Stock and expiry are within thresholds.</p>
        ) : (
          <ul className="space-y-2">
            {alerts.slice(0, 6).map((alert) => (
              <li key={`${alert.subjectType}:${alert.subjectId}:${alert.alertKind}`}>
                <Link
                  href={alert.deepLink || '/inventory/alerts'}
                  className="block rounded border border-border px-4 py-3 text-sm transition-colors hover:bg-surface"
                >
                  <span className="font-medium">{alert.title}</span>
                  <span className="mt-1 block text-xs text-muted">{alert.detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="max-w-3xl">
        <h2 className="mb-3 text-sm font-medium">Quick actions</h2>
        <div className="flex flex-wrap gap-2">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded border border-border px-3 py-2 text-sm transition-colors hover:bg-surface"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
