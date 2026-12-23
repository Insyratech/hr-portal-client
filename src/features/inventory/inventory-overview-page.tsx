'use client';

import Link from 'next/link';
import { useMemo } from 'react';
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
import { CHART, chartTooltipStyle } from '@/features/reports/chart-theme';
import { useAppSelector } from '@/store/hooks';
import {
  useGetInventoryAlertsQuery,
  useGetInventoryOverviewQuery,
  useGetInventoryReportsQuery,
} from '@/store/api/api';
import { PERMISSIONS } from '@/types/permissions';
import type { InventoryAlertKind } from '@/types/api';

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

  const { data, isLoading, isError } = useGetInventoryOverviewQuery(undefined, {
    skip: !canView,
  });
  const {
    data: reportsData,
    isLoading: reportsLoading,
    isError: reportsError,
  } = useGetInventoryReportsQuery({ period: 'month' }, { skip: !canView });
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
            : 'Stock, usage, spend, and alerts at a glance. This month’s charts update from live lots and issues.'}
      </p>

      <div className="mb-8 grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(
          [
            ['Active lots', kpiValue(Boolean(counts), counts?.activeLots ?? 0), '/inventory/lots'],
            ['Catalog', kpiValue(Boolean(counts), counts?.catalogItems ?? 0), '/inventory/catalog'],
            ['Plastic', kpiValue(Boolean(counts), counts?.plasticStock ?? 0), '/inventory/plastic'],
            ['Open alerts', kpiValue(!alertsLoading && !alertsError, alerts.length), '/inventory/alerts'],
            [
              'Spend this month',
              kpiValue(Boolean(reports), reports ? formatInr(reports.spend.total) : '—'),
              '/inventory/reports',
            ],
            [
              'Issues this month',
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
          <Meta>This month</Meta>
          <div className="mt-4 h-56">
            {reportsLoading ? (
              <p className="text-sm text-muted">Loading spend…</p>
            ) : reportsError ? (
              <p className="text-sm text-muted">Unable to load spend.</p>
            ) : spendChart.length === 0 ? (
              <p className="text-sm text-muted">No purchase spend recorded this month.</p>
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
          <Meta>Issues this month</Meta>
          <div className="mt-4 h-56">
            {reportsLoading ? (
              <p className="text-sm text-muted">Loading usage…</p>
            ) : reportsError ? (
              <p className="text-sm text-muted">Unable to load usage.</p>
            ) : usageChart.length === 0 ? (
              <p className="text-sm text-muted">No issue movements this month.</p>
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
          <Meta>Who issued stock this month</Meta>
          <div className="mt-4 h-56">
            {reportsLoading ? (
              <p className="text-sm text-muted">Loading usage…</p>
            ) : reportsError ? (
              <p className="text-sm text-muted">Unable to load usage.</p>
            ) : employeeChart.length === 0 ? (
              <p className="text-sm text-muted">No employee issues this month.</p>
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
