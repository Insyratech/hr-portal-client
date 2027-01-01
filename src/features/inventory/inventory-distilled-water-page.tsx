'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiErrorMessage } from '@/lib/api-error';
import { formatIstDateTime } from '@/lib/ist-format';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import { useGetInventoryDistilledWaterQuery } from '@/store/api/api';
import type { InventoryDistilledWaterBatch } from '@/types/api';

function matchesSearch(row: InventoryDistilledWaterBatch, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [
    row.labCode,
    row.employeeName,
    row.employeeCode,
    String(row.amountMl),
    String(row.ph),
    String(row.tds),
  ]
    .join(' ')
    .toLowerCase()
    .includes(q);
}

export function InventoryDistilledWaterPage() {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, isLoading, isError, error } = useGetInventoryDistilledWaterQuery(undefined, {
    skip: !canManage,
  });
  const [search, setSearch] = useState('');
  const rows = useMemo(
    () => (data?.data ?? []).filter((row) => matchesSearch(row, search)),
    [data?.data, search],
  );

  if (!canManage) {
    return (
      <div>
        <PageHeader kicker="Inventory" title="Distilled water" />
        <p className="mt-4 text-sm text-muted">You do not have permission to view distilled water records.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader kicker="Inventory" title="Distilled water" />
      <p className="text-sm text-muted">
        Autoclaved distilled water recorded from the Distilled water QR. Amounts are stored in mL.
      </p>
      <div className="max-w-sm">
        <Label htmlFor="distilled-water-search">Search</Label>
        <Input
          id="distilled-water-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Lab code, employee, pH, or TDS"
        />
      </div>
      {isError ? (
        <p className="text-sm text-danger">
          {apiErrorMessage(error, 'Unable to load distilled water records.')}
        </p>
      ) : (
        <DataTable
          loading={isLoading}
          rows={rows}
          emptyTitle="No distilled water records"
          emptyDescription="Batches appear here after someone submits the Distilled water QR."
          columns={[
            {
              id: 'lab',
              header: 'Lab code',
              cell: (row) => (
                <Link href={`/inventory/lots/${row.lotId}`} className="underline-offset-2 hover:underline">
                  {row.labCode}
                </Link>
              ),
            },
            {
              id: 'amount',
              header: 'Amount',
              cell: (row) => (
                <div>
                  <p>{row.amountMl} mL</p>
                  <p className="text-xs text-muted">
                    Entered {row.amountEntered} {row.amountUnit}
                  </p>
                </div>
              ),
            },
            { id: 'ph', header: 'pH', cell: (row) => row.ph },
            { id: 'tds', header: 'TDS', cell: (row) => row.tds },
            {
              id: 'prepared',
              header: 'Prepared',
              cell: (row) => formatIstDateTime(row.preparedAt),
            },
            {
              id: 'who',
              header: 'Recorded by',
              cell: (row) => (
                <div>
                  <p>{row.employeeName || '—'}</p>
                  <p className="text-xs text-muted">{row.employeeCode}</p>
                </div>
              ),
            },
            {
              id: 'left',
              header: 'Remaining',
              cell: (row) => `${row.remainingQty} ${row.unit}`,
            },
          ]}
        />
      )}
    </div>
  );
}
