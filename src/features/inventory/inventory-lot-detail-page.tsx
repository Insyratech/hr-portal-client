'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Meta } from '@/components/layout/meta';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import {
  formatQtyChips,
  lotAdjustUnitChoices,
  SELECT_CLASS,
} from '@/features/inventory/inventory-constants';
import { displayManufacturerLot } from '@/features/inventory/inventory-lot-display';
import {
  inventoryItemLotPath,
  inventoryItemPath,
} from '@/features/inventory/inventory-item-lot-path';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import {
  useAdjustInventoryLotMutation,
  useGetInventoryLotExpenseQuery,
  useGetInventoryLotMovementsQuery,
  useGetInventoryLotQuery,
  useLazyGetInventoryLotDocumentPdfQuery,
  useRecordInventoryKitReactionsMutation,
  useTransferInventoryLotInsideLabMutation,
  useUpdateInventoryCatalogItemMutation,
  useUpdateInventoryLotIdentityMutation,
} from '@/store/api/api';
import { formatIstDateTime } from '@/lib/ist-format';
import {
  createPdfPreviewUrl,
  reservePdfPreviewWindow,
  revokePdfPreviewUrl,
  showPdfPreview,
} from '@/lib/open-pdf-preview';

export function InventoryLotDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const toast = useToast();
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const canAdjust = permissions.includes(PERMISSIONS.INVENTORY_LOTS_ADJUST);
  const canEditCatalog = permissions.includes(PERMISSIONS.INVENTORY_CATALOG_MANAGE);
  const { data, isLoading, isError, error } = useGetInventoryLotQuery(id, {
    skip: !canManage || !id,
  });
  const { data: movementsData, isLoading: movementsLoading } = useGetInventoryLotMovementsQuery(
    id,
    {
      skip: !canManage || !id,
    },
  );
  const { data: expenseData } = useGetInventoryLotExpenseQuery(id, { skip: !canManage || !id });
  const [adjustLot, { isLoading: adjusting }] = useAdjustInventoryLotMutation();
  const [transferLot, { isLoading: transferring }] = useTransferInventoryLotInsideLabMutation();
  const [updateCatalog, { isLoading: updatingCatalog }] = useUpdateInventoryCatalogItemMutation();
  const [updateIdentity, { isLoading: updatingIdentity }] = useUpdateInventoryLotIdentityMutation();
  const [recordReactions, { isLoading: recordingReactions }] =
    useRecordInventoryKitReactionsMutation();
  const [loadDocument] = useLazyGetInventoryLotDocumentPdfQuery();
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustUnit, setAdjustUnit] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [identityOpen, setIdentityOpen] = useState(false);
  const lot = data?.data;
  const expense = expenseData?.data;
  const canTransfer =
    lot != null &&
    lot.status === 'active' &&
    lot.remainingQty > 0 &&
    lot.centralQrKind === 'stock_room';

  async function onAdjust(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lot) return;
    const form = new FormData(event.currentTarget);
    try {
      await adjustLot({
        id: lot.id,
        body: {
          remainingQty: Number(form.get('remainingQty') ?? 0),
          notes: String(form.get('notes') ?? '').trim(),
          unit: adjustUnit || lot.unit,
        },
      }).unwrap();
      setAdjustOpen(false);
      toast.success('Lot stock adjusted.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to adjust lot.'));
    }
  }

  async function onEditItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lot || updatingCatalog) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    if (!name) {
      toast.error('Name is required.');
      return;
    }
    try {
      await updateCatalog({
        id: lot.catalogItemId,
        body: {
          name,
          brandName: String(form.get('brandName') ?? '').trim(),
          catalogNumber: String(form.get('catalogNumber') ?? '').trim(),
          casNumber: String(form.get('casNumber') ?? '').trim(),
        },
      }).unwrap();
      setEditOpen(false);
      toast.success('Item details updated.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to update item details.'));
    }
  }

  async function onIdentity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lot || updatingIdentity) return;
    const form = new FormData(event.currentTarget);
    const manufacturerLot = String(form.get('manufacturerLot') ?? '').trim();
    const internalCode = String(form.get('internalCode') ?? '').trim();
    try {
      await updateIdentity({ id: lot.id, body: { manufacturerLot, internalCode } }).unwrap();
      setIdentityOpen(false);
      toast.success('Lot details saved.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to save the manufacturer lot.'));
    }
  }

  async function onTransfer() {
    if (!lot) return;
    if (
      !window.confirm(
        `Transfer “${lot.catalogItemName} · ${lot.lotCode}” from Stock room to Inside lab?\n\nQuantity stays the same. Unit consumption happens only in Inside lab.`,
      )
    ) {
      return;
    }
    try {
      const result = await transferLot({ id: lot.id }).unwrap();
      toast.success(
        `Transferred to ${result.data.toArea} (${result.data.lot.remainingQty} ${result.data.lot.unit}).`,
      );
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to transfer lot.'));
    }
  }

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Lot" />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  if (isLoading) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Lot" />
        <p className="text-sm text-muted">Loading…</p>
      </>
    );
  }

  if (isError || !lot) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Lot" />
        <p className="text-sm">
          {isError ? apiErrorMessage(error, 'Lot not found.') : 'Lot not found.'}
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/inventory/lots">Back to items</Link>
        </Button>
      </>
    );
  }

  const usedQty = Math.max(0, lot.receivedQty - lot.remainingQty);
  const volumeRecorded = lot.volumeRecorded !== false;

  return (
    <>
      <DelayedLoadingOverlay
        active={
          adjusting || transferring || updatingCatalog || updatingIdentity || recordingReactions
        }
      />
      <PageHeader
        kicker="Inventory"
        title={lot.labId || lot.lotCode}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={inventoryItemPath(lot.catalogItemId)}>Open item</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={inventoryItemLotPath(lot.catalogItemId, lot.manufacturerLot)}>
                Open lot
              </Link>
            </Button>
            {lot.masterMixLotId ? (
              <Button asChild variant="outline">
                <Link href={`/inventory/master-mix/${lot.masterMixLotId}`}>
                  Open master mix lot
                </Link>
              </Button>
            ) : null}
            {canManage ? (
              <Button type="button" variant="outline" onClick={() => setIdentityOpen(true)}>
                Edit lot
              </Button>
            ) : null}
            {canManage &&
            (lot.categoryCode.trim().toUpperCase() === 'KITS' ||
              lot.categoryName.trim().toLowerCase() === 'kits') &&
            lot.unit.trim().toLowerCase() !== 'reactions' ? (
              <Button type="button" variant="outline" onClick={() => setReactionsOpen(true)}>
                Record reactions
              </Button>
            ) : null}
            {canEditCatalog ? (
              <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>
                Edit item
              </Button>
            ) : null}
            {canTransfer ? (
              <Button
                type="button"
                variant="outline"
                disabled={transferring}
                onClick={() => void onTransfer()}
              >
                Transfer to Inside lab
              </Button>
            ) : null}
            {canAdjust ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAdjustUnit(lot?.unit ?? '');
                  setAdjustOpen(true);
                }}
              >
                Adjust stock
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href="/inventory/lots">All items</Link>
            </Button>
          </div>
        }
      />

      <p className="mb-6 max-w-2xl text-sm text-muted">
        One physical bottle. Chemicals/reagents stay in Stock room until transferred to Inside lab
        for unit consumption.
      </p>

      <section className="mb-8 max-w-3xl">
        <Meta>Stock on hand</Meta>
        <div className="mt-3 rounded border border-border px-5 py-5">
          <p className="text-3xl font-medium tabular-nums tracking-tight">
            {volumeRecorded ? (
              <>
                {lot.remainingQty}{' '}
                <span className="text-base font-normal text-muted">{lot.unit}</span>
              </>
            ) : (
              'Volume not recorded'
            )}
          </p>
          <p className="mt-2 text-sm text-muted">
            {volumeRecorded
              ? 'Remaining of this bottle. Unit is the catalog measuring unit used when the lot was received.'
              : 'This tube is in stock. Enter the measured volume before it can be transferred or used.'}
          </p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Received</dt>
              <dd className="mt-0.5 text-sm tabular-nums">
                {volumeRecorded ? `${lot.receivedQty} ${lot.unit}` : 'Volume not recorded'}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Used / adjusted out</dt>
              <dd className="mt-0.5 text-sm tabular-nums">
                {volumeRecorded ? `${usedQty} ${lot.unit}` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Status</dt>
              <dd className="mt-0.5 text-sm capitalize">{lot.status}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mb-8 grid max-w-3xl gap-3 sm:grid-cols-2">
        <div className="rounded border border-border px-4 py-3">
          <Meta>Item</Meta>
          <p className="mt-1 text-sm font-medium">{lot.catalogItemName}</p>
          <dl className="mt-2 space-y-1 text-xs text-muted">
            <div className="flex gap-2">
              <dt className="shrink-0">Lab ID</dt>
              <dd className="text-foreground">{lot.labId || lot.lotCode}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">Lot number</dt>
              <dd className="text-foreground">{displayManufacturerLot(lot.manufacturerLot)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">Internal code</dt>
              <dd className="text-foreground">{lot.internalCode?.trim() || '—'}</dd>
            </div>
            {lot.notes?.trim() ? (
              <div className="flex gap-2">
                <dt className="shrink-0">Notes</dt>
                <dd className="text-foreground">{lot.notes}</dd>
              </div>
            ) : null}
            <div className="flex gap-2">
              <dt className="shrink-0">Batch number</dt>
              <dd className="text-foreground">{lot.batchNumber?.trim() || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">Vial</dt>
              <dd className="text-foreground">{lot.lotSeq || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">Catalogue no.</dt>
              <dd className="text-foreground">{lot.catalogNumber?.trim() || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">Brand</dt>
              <dd className="text-foreground">{lot.brandName?.trim() || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">CAS</dt>
              <dd className="text-foreground">{lot.casNumber?.trim() || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">Category</dt>
              <dd className="text-foreground">
                {lot.categoryName} · {lot.locationName} ({lot.locationCode})
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-muted">
            {lot.origin === 'prep' ? 'Prepared' : 'Mfg'} {lot.purchaseDate}
            {lot.expiryDate ? ` · Expiry ${lot.expiryDate}` : ''}
            {lot.openedOn ? ` · Opened ${lot.openedOn}` : ''}
          </p>
        </div>
        <div className="rounded border border-border px-4 py-3">
          <Meta>Supplier</Meta>
          <p className="mt-1 text-sm">
            {lot.supplierName || '—'} ({lot.supplierType})
          </p>
          <p className="text-xs text-muted">
            {lot.origin === 'prep' ? 'Prep completed' : 'Purchased'} {lot.purchaseDate}
          </p>
        </div>
        <div className="rounded border border-border px-4 py-3">
          <Meta>Storage area</Meta>
          <p className="mt-1 text-sm">{lot.centralQrName || '—'}</p>
          <p className="text-xs text-muted capitalize">
            {lot.centralQrKind === 'stock_room'
              ? 'Not consumed here — transfer to Inside lab first.'
              : lot.centralQrKind === 'inside_lab'
                ? 'Unit consumption via Inside lab work.'
                : lot.centralQrKind
                  ? lot.centralQrKind.replace('_', ' ')
                  : 'No usage area attached.'}
          </p>
        </div>
        <div className="rounded border border-border px-4 py-3">
          <Meta>Kiosk chips</Meta>
          <p className="mt-1 text-sm">
            {lot.qtyChips.length ? formatQtyChips(lot.qtyChips) : '—'}{' '}
            <span className="text-muted">{lot.unit}</span>
          </p>
          <p className="text-xs text-muted">Quick amounts when consuming from Inside lab.</p>
        </div>
        <div className="rounded border border-border px-4 py-3">
          <Meta>Expiry & origin</Meta>
          <p className="mt-1 text-sm">{lot.expiryDate ?? 'No expiry set'}</p>
          <p className="text-xs text-muted capitalize">Origin: {lot.origin}</p>
        </div>
        <div className="rounded border border-border px-4 py-3 sm:col-span-2">
          <Meta>Receive details</Meta>
          <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Manufacturing date</dt>
              <dd>{lot.manufacturedOn || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Packing date</dt>
              <dd>{lot.packedOn || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Molecular formula</dt>
              <dd>{lot.molecularFormula || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Molecular weight</dt>
              <dd>{lot.molecularWeight || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Purity</dt>
              <dd>{lot.purity || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Physical state</dt>
              <dd>{lot.physicalState || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Packing box</dt>
              <dd>{lot.packingBox || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Storage condition</dt>
              <dd>{lot.storageCondition || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Storage location</dt>
              <dd>{lot.storageLocation || '—'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">Storage guideline</dt>
              <dd>{lot.storageGuideline || '—'}</dd>
            </div>
          </dl>
          {lot.sdsUrl || lot.coaUrl || lot.tdsUrl ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {lot.sdsUrl ? (
                <Button type="button" variant="outline" size="sm" asChild>
                  <a href={lot.sdsUrl} target="_blank" rel="noreferrer">
                    SDS link
                  </a>
                </Button>
              ) : null}
              {lot.coaUrl ? (
                <Button type="button" variant="outline" size="sm" asChild>
                  <a href={lot.coaUrl} target="_blank" rel="noreferrer">
                    COA link
                  </a>
                </Button>
              ) : null}
              {lot.tdsUrl ? (
                <Button type="button" variant="outline" size="sm" asChild>
                  <a href={lot.tdsUrl} target="_blank" rel="noreferrer">
                    TDS link
                  </a>
                </Button>
              ) : null}
            </div>
          ) : null}
          {(lot.documents ?? []).length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {(lot.documents ?? []).map((document) => (
                <Button
                  key={document.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const previewWindow = reservePdfPreviewWindow();
                    if (!previewWindow) {
                      toast.error('Allow pop-ups to preview this PDF.');
                      return;
                    }
                    void loadDocument({ id: lot.id, kind: document.kind })
                      .unwrap()
                      .then((result) => {
                        const previewUrl = createPdfPreviewUrl(result.data.contentBase64);
                        showPdfPreview(previewWindow, previewUrl);
                        revokePdfPreviewUrl(previewUrl);
                      })
                      .catch((cause: unknown) => {
                        previewWindow.close();
                        toast.error(apiErrorMessage(cause, 'Unable to open the PDF.'));
                      });
                  }}
                >
                  {document.kind.toUpperCase()} · {document.fileName}
                </Button>
              ))}
            </div>
          ) : lot.sdsUrl || lot.coaUrl || lot.tdsUrl ? null : (
            <p className="mt-3 text-xs text-muted">No SDS, COA, or TDS link or PDF.</p>
          )}
        </div>
        {(lot.kitComponents ?? []).length ? (
          <div className="rounded border border-border px-4 py-3 sm:col-span-2">
            <Meta>Kit components</Meta>
            <ul className="mt-2 space-y-2 text-sm">
              {(lot.kitComponents ?? []).map((component) => (
                <li key={component.id}>
                  <p className="font-medium">{component.name}</p>
                  <p className="text-xs text-muted">
                    {[
                      component.mkuId && `MKU ${component.mkuId}`,
                      component.refId && `REF ${component.refId}`,
                      component.catalogueId && `Catalogue ${component.catalogueId}`,
                      component.lotNumber && `Lot ${component.lotNumber}`,
                      component.batchNumber && `Batch ${component.batchNumber}`,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'No component IDs recorded'}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="rounded border border-border px-4 py-3 sm:col-span-2">
          <Meta>Expense</Meta>
          <p className="mt-1 text-sm tabular-nums">
            Purchase {lot.totalCost.toFixed(2)} · Components{' '}
            {(lot.componentCostTotal ?? 0).toFixed(2)}
            {expense ? (
              <>
                {' '}
                · Reportable{' '}
                <span className="font-medium">{expense.reportableExpense.toFixed(2)}</span>
              </>
            ) : null}
          </p>
          <p className="mt-1 text-xs text-muted">
            {expense?.note ??
              (lot.origin === 'prep'
                ? 'Lab-made: reportable spend is component cost only.'
                : 'Purchased lot: reportable spend is the entered purchase cost.')}
          </p>
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-sm font-medium">Movement ledger</h2>
        <p className="mb-3 text-xs text-muted">
          Every receive, transfer, issue (consumption), and adjustment for this bottle.
        </p>
        <DataTable
          columns={[
            {
              id: 'when',
              header: 'When',
              cell: (row) => formatIstDateTime(row.createdAt),
            },
            { id: 'type', header: 'Type', cell: (row) => row.movementType },
            {
              id: 'qty',
              header: 'Qty',
              cell: (row) => `${row.qty} ${row.unit}`,
            },
            {
              id: 'balance',
              header: 'Balance',
              cell: (row) => `${row.qtyBefore} → ${row.qtyAfter}`,
            },
            {
              id: 'who',
              header: 'Employee',
              cell: (row) => row.employeeName ?? '—',
            },
            { id: 'notes', header: 'Notes', cell: (row) => row.notes || '—' },
          ]}
          rows={movementsData?.data ?? []}
          loading={movementsLoading}
          emptyTitle="No movements yet"
          emptyDescription="After receive, the first ledger row appears here. Issues from the scan card show next."
        />
      </section>

      <Dialog open={reactionsOpen} onOpenChange={setReactionsOpen}>
        <DialogContent>
          <DialogTitle>Record kit reactions</DialogTitle>
          <DialogDescription>
            This kit is still counted as a whole kit. Enter the reactions it contains so Inside lab
            use can deduct reactions.
          </DialogDescription>
          <form
            className="mt-4 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const reactions = Number(form.get('reactions'));
              void recordReactions({ id: lot.id, reactions })
                .unwrap()
                .then(() => {
                  setReactionsOpen(false);
                  toast.success('Kit reactions recorded.');
                })
                .catch((cause: unknown) => {
                  toast.error(apiErrorMessage(cause, 'Unable to record kit reactions.'));
                });
            }}
          >
            <div>
              <Label htmlFor="kit-reactions">Reactions in this kit</Label>
              <Input
                id="kit-reactions"
                name="reactions"
                type="number"
                min={0.0001}
                step="any"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReactionsOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={recordingReactions}>
                {recordingReactions ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={identityOpen} onOpenChange={setIdentityOpen}>
        <DialogContent>
          <DialogTitle>Manufacturer lot</DialogTitle>
          <DialogDescription>
            Record the lot or batch number from the box. Leave it blank to store NA. Lab ID stays
            the internal id for this vial.
          </DialogDescription>
          <form key={lot.id + lot.updatedAt} className="mt-4 space-y-4" onSubmit={onIdentity}>
            <div>
              <Label htmlFor="edit-manufacturer-lot">Lot / batch number</Label>
              <Input
                id="edit-manufacturer-lot"
                name="manufacturerLot"
                defaultValue={
                  displayManufacturerLot(lot.manufacturerLot) === 'NA' ? '' : lot.manufacturerLot
                }
                maxLength={64}
                placeholder="NA if no lot is printed"
              />
            </div>
            <div>
              <Label htmlFor="edit-internal-code">Internal code</Label>
              <Input
                id="edit-internal-code"
                name="internalCode"
                defaultValue={lot.internalCode ?? ''}
                maxLength={64}
                placeholder="Lab-made code, if any"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIdentityOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updatingIdentity}>
                {updatingIdentity ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogTitle>Edit item details</DialogTitle>
          <DialogDescription>
            Updates the catalog item for this lot (name, brand, catalogue number, CAS). Changes
            apply everywhere this item is used.
          </DialogDescription>
          <form
            key={lot.catalogItemId + lot.updatedAt}
            className="mt-4 space-y-4"
            onSubmit={onEditItem}
          >
            <div>
              <Label htmlFor="edit-lot-name">Name</Label>
              <Input id="edit-lot-name" name="name" defaultValue={lot.catalogItemName} required />
            </div>
            <div>
              <Label htmlFor="edit-lot-catalogNumber">Catalogue number</Label>
              <Input
                id="edit-lot-catalogNumber"
                name="catalogNumber"
                defaultValue={lot.catalogNumber ?? ''}
                maxLength={128}
                placeholder="e.g. A9539 / CAT-123"
              />
            </div>
            <div>
              <Label htmlFor="edit-lot-brandName">Brand name</Label>
              <Input
                id="edit-lot-brandName"
                name="brandName"
                defaultValue={lot.brandName ?? ''}
                maxLength={128}
                placeholder="e.g. Sigma / Thermo"
              />
            </div>
            <div>
              <Label htmlFor="edit-lot-casNumber">CAS number</Label>
              <Input
                id="edit-lot-casNumber"
                name="casNumber"
                defaultValue={lot.casNumber ?? ''}
                maxLength={64}
                placeholder="e.g. 7647-14-5"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updatingCatalog}>
                {updatingCatalog ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogTitle>
            {volumeRecorded ? 'Adjust remaining stock' : 'Record measured volume'}
          </DialogTitle>
          <DialogDescription>
            {volumeRecorded
              ? 'Use for leakage, recount, or a wrong unit. Reason is required and written to the ledger. Changing the unit keeps the quantity numbers and updates the unit label.'
              : 'Enter the volume now measured on this tube. That amount becomes the received and remaining quantity.'}
          </DialogDescription>
          <form className="mt-4 space-y-4" onSubmit={onAdjust}>
            <div>
              <Label htmlFor="adjust-unit">Unit</Label>
              <select
                id="adjust-unit"
                className={SELECT_CLASS}
                value={adjustUnit || lot.unit}
                onChange={(event) => setAdjustUnit(event.target.value)}
              >
                {lotAdjustUnitChoices(lot.unit).map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="remainingQty">
                {volumeRecorded
                  ? `New remaining qty (${adjustUnit || lot.unit})`
                  : `Measured volume (${adjustUnit || lot.unit})`}
              </Label>
              <Input
                id="remainingQty"
                name="remainingQty"
                type="number"
                min={volumeRecorded ? 0 : 0.0001}
                max={volumeRecorded ? lot.receivedQty : undefined}
                step="any"
                defaultValue={volumeRecorded ? lot.remainingQty : ''}
                required
              />
            </div>
            <div>
              <Label htmlFor="notes">Reason</Label>
              <Input id="notes" name="notes" required placeholder="Leakage / recount" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={adjusting}>
                {adjusting ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
