'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SELECT_CLASS } from '@/features/inventory/inventory-constants';
import { inventoryItemLotPath, inventoryItemPath } from '@/features/inventory/inventory-item-lot-path';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import {
  useCreateInventoryDnaSampleMutation,
  useGetInventoryDnaSampleLookupsQuery,
  useGetInventoryDnaSamplesQuery,
} from '@/store/api/api';
import type { InventoryDnaSample } from '@/types/api';

export function InventoryDnaSamplesPage() {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const toast = useToast();
  const lookups = useGetInventoryDnaSampleLookupsQuery(undefined, { skip: !canManage });
  const samples = useGetInventoryDnaSamplesQuery(undefined, {
    skip: !canManage,
    refetchOnMountOrArgChange: true,
  });
  const [createSample, { isLoading: saving }] = useCreateInventoryDnaSampleMutation();
  const [sampleId, setSampleId] = useState('');
  const [batch, setBatch] = useState('');
  const [concentration, setConcentration] = useState('');
  const [a260a280, setA260a280] = useState('');
  const [a260a230, setA260a230] = useState('');
  const [volumeUl, setVolumeUl] = useState('');
  const [locationId, setLocationId] = useState('');

  useEffect(() => {
    const fallback = lookups.data?.data.defaultLocationId ?? '';
    if (!locationId && fallback) setLocationId(fallback);
  }, [locationId, lookups.data?.data.defaultLocationId]);

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="DNA samples" />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const created = await createSample({
        sampleId: sampleId.trim(),
        batch: batch.trim(),
        concentration: concentration.trim(),
        a260a280: a260a280.trim(),
        a260a230: a260a230.trim(),
        volumeUl: volumeUl.trim(),
        locationId: locationId || undefined,
      }).unwrap();
      toast.success(`Saved sample ${created.data.sampleId} as ${created.data.labId}.`);
      setSampleId('');
      setConcentration('');
      setA260a280('');
      setA260a230('');
      setVolumeUl('');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to save this DNA sample.'));
    }
  }

  const catalogItemId = lookups.data?.data.catalogItemId;
  const columns: DataTableColumn<InventoryDnaSample>[] = [
    {
      id: 'sample',
      header: 'Sample',
      cell: (row) => (
        <Link href={`/inventory/lots/${row.id}`} className="underline-offset-2 hover:underline">
          {row.sampleId || '—'}
        </Link>
      ),
    },
    { id: 'batch', header: 'Batch', cell: (row) => row.batch || '—' },
    { id: 'labId', header: 'Lab ID', cell: (row) => row.labId },
    { id: 'vial', header: 'Vial', cell: (row) => String(row.lotSeq || '—') },
    {
      id: 'volume',
      header: 'Volume',
      cell: (row) =>
        row.volumeRecorded ? `${row.remainingQty} ${row.unit}` : 'Volume not recorded',
    },
    { id: 'location', header: 'Location', cell: (row) => row.locationName || '—' },
    { id: 'notes', header: 'Notes', cell: (row) => row.notes || '—' },
  ];

  return (
    <>
      <PageHeader
        kicker="Inventory"
        title="DNA samples"
        actions={
          catalogItemId ? (
            <Button asChild variant="outline">
              <Link href={inventoryItemPath(catalogItemId)}>Open DNA samples tree</Link>
            </Button>
          ) : null
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Enter one tube at a time. The sample is stored under DNA samples, grouped by batch. Leave
        volume blank if it has not been measured yet.
      </p>
      {lookups.isError ? (
        <p className="mb-4 text-sm">{apiErrorMessage(lookups.error, 'Unable to load sample entry.')}</p>
      ) : null}
      <form className="mb-8 grid max-w-3xl gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
        <div>
          <Label htmlFor="dna-sample-id">Sample ID</Label>
          <Input
            id="dna-sample-id"
            value={sampleId}
            onChange={(event) => setSampleId(event.target.value)}
            maxLength={64}
            required
          />
        </div>
        <div>
          <Label htmlFor="dna-batch">Batch</Label>
          <Input
            id="dna-batch"
            value={batch}
            onChange={(event) => setBatch(event.target.value)}
            maxLength={64}
            required
          />
        </div>
        <div>
          <Label htmlFor="dna-concentration">Concentration</Label>
          <Input
            id="dna-concentration"
            value={concentration}
            onChange={(event) => setConcentration(event.target.value)}
            inputMode="decimal"
          />
        </div>
        <div>
          <Label htmlFor="dna-a260-a280">A260/A280</Label>
          <Input
            id="dna-a260-a280"
            value={a260a280}
            onChange={(event) => setA260a280(event.target.value)}
            inputMode="decimal"
          />
        </div>
        <div>
          <Label htmlFor="dna-a260-a230">A260/A230</Label>
          <Input
            id="dna-a260-a230"
            value={a260a230}
            onChange={(event) => setA260a230(event.target.value)}
            inputMode="decimal"
          />
        </div>
        <div>
          <Label htmlFor="dna-volume">Volume (ul)</Label>
          <Input
            id="dna-volume"
            value={volumeUl}
            onChange={(event) => setVolumeUl(event.target.value)}
            inputMode="decimal"
          />
          <p className="mt-1 text-xs text-muted">Leave blank if the volume is not measured yet.</p>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="dna-location">Location</Label>
          <select
            id="dna-location"
            className={SELECT_CLASS}
            value={locationId}
            onChange={(event) => setLocationId(event.target.value)}
          >
            <option value="">-20° Freezer-1</option>
            {(lookups.data?.data.locations ?? []).map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={saving || lookups.isLoading}>
            {saving ? 'Saving…' : 'Save sample'}
          </Button>
        </div>
      </form>
      {samples.isError ? (
        <p className="mb-4 text-sm">{apiErrorMessage(samples.error, 'Unable to load DNA samples.')}</p>
      ) : null}
      <DataTable
        columns={columns}
        rows={samples.data?.data ?? []}
        loading={samples.isLoading}
        emptyTitle="No DNA samples yet"
        emptyDescription="Save a sample to add the first tube to the DNA samples tree."
      />
      {catalogItemId && batch.trim() ? (
        <p className="mt-4 text-sm">
          <Link
            href={inventoryItemLotPath(catalogItemId, batch.trim())}
            className="underline-offset-2 hover:underline"
          >
            Open this batch in the tree
          </Link>
        </p>
      ) : null}
    </>
  );
}
