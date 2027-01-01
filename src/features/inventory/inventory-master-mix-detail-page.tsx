'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { SELECT_CLASS } from '@/features/inventory/inventory-constants';
import { displayManufacturerLot } from '@/features/inventory/inventory-lot-display';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import {
  useAllotInventoryMasterMixVialMutation,
  useGetInventoryMasterMixEmployeeOptionsQuery,
  useGetInventoryMasterMixLotQuery,
} from '@/store/api/api';
import type { InventoryMasterMixVial } from '@/types/api';

export function InventoryMasterMixDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const toast = useToast();
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, isLoading, isError } = useGetInventoryMasterMixLotQuery(id, {
    skip: !canManage || !id,
    refetchOnMountOrArgChange: true,
  });
  const { data: employeesData } = useGetInventoryMasterMixEmployeeOptionsQuery(undefined, {
    skip: !canManage,
  });
  const [allotVial, { isLoading: allotting }] = useAllotInventoryMasterMixVialMutation();
  const [vialId, setVialId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const lot = data?.data;
  const freezerVials = (lot?.vials ?? []).filter((vial) => vial.inFreezer);

  async function onAllot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lot || !vialId || !employeeId) {
      toast.error('Choose the vial and the employee.');
      return;
    }
    try {
      await allotVial({ id: lot.id, vialId, employeeId }).unwrap();
      setVialId('');
      setEmployeeId('');
      toast.success('Vial allotted and moved to the 4°C refrigerator.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to allot the vial.'));
    }
  }

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Master mix" />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  const columns: DataTableColumn<InventoryMasterMixVial>[] = [
    {
      id: 'vial',
      header: 'Vial',
      cell: (row) => (
        <Link href={`/inventory/lots/${row.id}`} className="underline-offset-2 hover:underline">
          Vial {row.lotSeq}
        </Link>
      ),
    },
    { id: 'vialLabId', header: 'Vial Lab ID', cell: (row) => row.vialLabId || '—' },
    {
      id: 'assigned',
      header: 'Assigned to',
      cell: (row) =>
        row.assignedEmployeeName
          ? `${row.assignedEmployeeName}${row.assignedEmployeeCode ? ` · ${row.assignedEmployeeCode}` : ''}`
          : 'Unassigned',
    },
    {
      id: 'volume',
      header: 'Volume left',
      cell: (row) => `${row.remainingQty} / ${row.receivedQty} ${row.unit}`,
    },
    { id: 'location', header: 'Location', cell: (row) => row.locationName || '—' },
    {
      id: 'place',
      header: 'Place',
      cell: (row) => (row.inFreezer ? 'Freezer' : row.assignedEmployeeId ? 'Refrigerator' : '—'),
    },
    { id: 'status', header: 'Status', cell: (row) => row.status },
  ];

  return (
    <>
      <PageHeader
        kicker="Inventory"
        title={lot ? `${lot.catalogItemName} · ${lot.labId}` : 'Master mix lot'}
        actions={
          <Button asChild variant="outline">
            <Link href="/inventory/master-mix">Back to master mix</Link>
          </Button>
        }
      />
      {isError ? <p className="mb-4 text-sm">Unable to load this master mix lot.</p> : null}
      {isLoading ? <p className="text-sm text-muted">Loading…</p> : null}
      {lot ? (
        <div className="space-y-6">
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-muted">Lab ID</dt>
              <dd>{lot.labId}</dd>
            </div>
            <div>
              <dt className="text-muted">Lot / batch</dt>
              <dd>{displayManufacturerLot(lot.manufacturerLot)}</dd>
            </div>
            <div>
              <dt className="text-muted">Freezer vials</dt>
              <dd>{lot.freezerVialCount}</dd>
            </div>
            <div>
              <dt className="text-muted">Allotted vials with stock</dt>
              <dd>{lot.allottedVialCount}</dd>
            </div>
          </dl>

          <form
            onSubmit={(event) => void onAllot(event)}
            className="grid max-w-3xl gap-3 rounded border border-border p-4 sm:grid-cols-3"
          >
            <div className="space-y-2">
              <Label htmlFor="allot-vial">Freezer vial</Label>
              <select
                id="allot-vial"
                className={SELECT_CLASS}
                value={vialId}
                onChange={(event) => setVialId(event.target.value)}
              >
                <option value="">Select vial</option>
                {freezerVials.map((vial) => (
                  <option key={vial.id} value={vial.id}>
                    Vial {vial.lotSeq} · {vial.remainingQty} {vial.unit}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="allot-employee">Employee</Label>
              <select
                id="allot-employee"
                className={SELECT_CLASS}
                value={employeeId}
                onChange={(event) => setEmployeeId(event.target.value)}
              >
                <option value="">Select employee</option>
                {(employeesData?.data ?? []).map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullName} · {employee.employeeCode}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={allotting || freezerVials.length === 0}>
                {allotting ? 'Allotting…' : 'Allot vial'}
              </Button>
            </div>
          </form>

          <DataTable
            columns={columns}
            rows={lot.vials}
            loading={false}
            emptyTitle="No vials in this lot"
            emptyDescription="Receive vials for this master mix lot to see them here."
          />
        </div>
      ) : null}
    </>
  );
}
