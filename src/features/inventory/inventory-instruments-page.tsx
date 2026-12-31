'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import {
  useCreateInventoryInstrumentMutation,
  useGetInventoryInstrumentsQuery,
  useUpdateInventoryInstrumentMutation,
} from '@/store/api/api';
import type { InventoryInstrument } from '@/types/api';

export function InventoryInstrumentsPage() {
  const toast = useToast();
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, isLoading, isError } = useGetInventoryInstrumentsQuery(undefined, { skip: !canManage });
  const [createInstrument, createState] = useCreateInventoryInstrumentMutation();
  const [updateInstrument] = useUpdateInventoryInstrumentMutation();
  const [search, setSearch] = useState('');
  const rows = data?.data ?? [];
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((row) =>
      [row.description, row.make, row.idNo, row.status, row.notes].join(' ').toLowerCase().includes(query),
    );
  }, [rows, search]);

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await createInstrument({
        description: String(form.get('description') ?? ''),
        make: String(form.get('make') ?? ''),
        idNo: String(form.get('idNo') ?? ''),
        calibrationDue: String(form.get('calibrationDue') ?? '') || undefined,
        notes: String(form.get('notes') ?? ''),
      }).unwrap();
      event.currentTarget.reset();
      toast.success('Instrument added.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to add the instrument.'));
    }
  }

  async function toggleStatus(row: InventoryInstrument) {
    try {
      await updateInstrument({
        id: row.id,
        status: row.status === 'active' ? 'inactive' : 'active',
      }).unwrap();
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to update the instrument.'));
    }
  }

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Instruments" />
        <p className="text-sm text-muted">You need lot manage permission to maintain instruments.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader kicker="Inventory" title="Instruments" />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Laboratory instruments used on Assay QC worksheets. Description, make, and ID No. are copied
        onto the form when an instrument is selected.
      </p>
      <form className="mb-6 grid gap-3 rounded border border-border p-4 sm:grid-cols-2 lg:grid-cols-5" onSubmit={onCreate}>
        <div>
          <Label htmlFor="description">Description</Label>
          <Input id="description" name="description" required />
        </div>
        <div>
          <Label htmlFor="make">Make</Label>
          <Input id="make" name="make" />
        </div>
        <div>
          <Label htmlFor="idNo">ID No.</Label>
          <Input id="idNo" name="idNo" required />
        </div>
        <div>
          <Label htmlFor="calibrationDue">Calibration due</Label>
          <Input id="calibrationDue" name="calibrationDue" type="date" />
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={createState.isLoading}>
            {createState.isLoading ? 'Adding…' : 'Add instrument'}
          </Button>
        </div>
      </form>
      <div className="mb-4 max-w-md space-y-2">
        <Label htmlFor="instrument-search">Search instruments</Label>
        <Input
          id="instrument-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Description, make, ID No."
        />
      </div>
      {isError ? <p className="mb-4 text-sm">Unable to load instruments.</p> : null}
      <DataTable
        columns={[
          { id: 'description', header: 'Description', cell: (row) => row.description },
          { id: 'make', header: 'Make', cell: (row) => row.make || '—' },
          { id: 'idNo', header: 'ID No.', cell: (row) => row.idNo },
          { id: 'calibrationDue', header: 'Calibration due', cell: (row) => row.calibrationDue || '—' },
          { id: 'status', header: 'Status', cell: (row) => row.status },
          {
            id: 'action',
            header: 'Action',
            cell: (row) => (
              <Button type="button" size="sm" variant="outline" onClick={() => void toggleStatus(row)}>
                {row.status === 'active' ? 'Deactivate' : 'Activate'}
              </Button>
            ),
          },
        ]}
        rows={filtered}
        loading={isLoading}
        emptyTitle="No instruments"
        emptyDescription="Add laboratory instruments so they can be selected on QC forms."
      />
    </>
  );
}
