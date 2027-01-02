'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusMessage } from '@/components/ui/status-message';
import { InventoryCatalogItemPicker } from '@/features/inventory/inventory-catalog-item-picker';
import { formatInventoryVialLabel } from '@/features/inventory/inventory-lot-label';
import { isMasterMixLotName } from '@/features/inventory/inventory-master-mix';
import { displayManufacturerLot } from '@/features/inventory/inventory-lot-display';
import { InventoryPublicAddItemDialog } from '@/features/inventory/inventory-public-add-item';
import { DistilledWaterScanCard } from '@/features/inventory/inventory-public-distilled-water';
import {
  DistilledWaterBottleSelect,
  isDistilledWaterChoice,
} from '@/features/inventory/inventory-distilled-water-bottle-select';
import { InventorySearchSelect } from '@/features/inventory/inventory-search-select';
import type { InventorySearchOption } from '@/features/inventory/inventory-search';
import {
  MANUAL_PROTOCOL_UNITS,
  MANUAL_WORK_TYPE_VALUE,
  SELECT_CLASS,
  humanizeLocationType,
  type ManualProtocolUnit,
} from '@/features/inventory/inventory-constants';
import { computeGelComponents, formatGelPercentLabel } from '@/features/inventory/gel-chart';
import { apiErrorMessage } from '@/lib/api-error';
import {
  createPdfPreviewUrl,
  reservePdfPreviewWindow,
  revokePdfPreviewUrl,
  showPdfPreview,
} from '@/lib/open-pdf-preview';
import {
  useGetInventoryPublicLabCatalogQuery,
  useGetInventoryPublicDistilledWaterStockQuery,
  useGetInventoryPublicLabGelChartQuery,
  useGetInventoryPublicLabRecipesQuery,
  useGetInventoryPublicKitsQuery,
  useGetInventoryPublicPcrStockQuery,
  useGetInventoryPublicPcrTestingTypesQuery,
  useGetInventoryPublicScanQuery,
  useGetInventoryStorageGuideCatalogQuery,
  useGetInventoryStorageGuideLocationsQuery,
  useIssueInventoryPublicPlasticBatchMutation,
  useIssueInventoryPublicScanMutation,
  useLazyGetInventoryPublicRecipeSopQuery,
  useSubmitInventoryPublicLabManualUsageMutation,
  useSubmitInventoryPublicLabUsageMutation,
  useTransferInventoryPublicInsideLabMutation,
} from '@/store/api/api';
import type {
  InventoryEmployeeOption,
  InventoryLabRecipe,
  InventoryPublicCentralCard,
  InventoryPublicCentralLabCard,
  InventoryPublicCentralLotItem,
  InventoryPublicLotScanCard,
  InventoryPublicStationCard,
  InventoryPublicStationItem,
  InventoryPublicAddItemResult,
  InventoryPublicStorageGuideCard,
  InventoryUserAddedRole,
} from '@/types/api';

function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

function OfflineBanner({ online }: { online: boolean }) {
  if (online) return null;
  return (
    <div className="mb-4 rounded border border-border bg-surface px-3 py-2 text-sm">
      <p className="font-medium">You are offline</p>
      <p className="mt-1 text-muted">
        Connect to lab Wi‑Fi, then refresh. Usage is not recorded while offline — do not assume
        stock was deducted.
      </p>
    </div>
  );
}

/**
 * Public usage card: lot (measured) or station (plastic picker).
 * No ERP login and no IM usage grant required — pick an active employee and submit.
 */
export function InventoryPublicScanPage() {
  const params = useParams<{ token: string }>();
  const token = decodeURIComponent(params.token ?? '');
  const online = useOnlineStatus();
  const { data, isLoading, isError, error, refetch, isFetching } = useGetInventoryPublicScanQuery(
    token,
    { skip: !token, refetchOnMountOrArgChange: true },
  );
  const payload = data?.data;

  if (!token) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="text-lg font-medium">Invalid scan</h1>
        <p className="mt-2 text-sm text-muted">This QR link is incomplete.</p>
        <p className="mt-4 text-sm">
          <Link href="/scan" className="underline-offset-2 hover:underline">
            Open camera scanner
          </Link>
        </p>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <OfflineBanner online={online} />
        <p className="text-sm text-muted">Loading stock card…</p>
      </main>
    );
  }

  if (isError || !payload) {
    const offlineFail = !online;
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <OfflineBanner online={online} />
        <h1 className="text-lg font-medium">
          {offlineFail ? 'Cannot reach inventory' : 'Unknown QR'}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {offlineFail
            ? 'This device has no network. Reconnect and try again — nothing was recorded.'
            : apiErrorMessage(error, 'This label is invalid or no longer available.')}
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <button
            type="button"
            className="underline-offset-2 hover:underline"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            Retry
          </button>
          <Link href="/scan" className="underline-offset-2 hover:underline">
            Scan another label
          </Link>
        </div>
      </main>
    );
  }

  if (payload.kind === 'central_lab') {
    return (
      <LabScanCard token={token} card={payload} online={online} onDone={() => void refetch()} />
    );
  }

  if (payload.kind === 'storage_guide') {
    return <StorageGuideScanCard token={token} card={payload} online={online} />;
  }

  if (payload.kind === 'distilled_water') {
    return <DistilledWaterScanCard token={token} card={payload} online={online} />;
  }

  if (payload.kind === 'central') {
    return (
      <CentralScanCard token={token} card={payload} online={online} onDone={() => void refetch()} />
    );
  }

  if (payload.kind === 'station') {
    return (
      <StationScanCard token={token} card={payload} online={online} onDone={() => void refetch()} />
    );
  }

  return <LotScanCard token={token} card={payload} online={online} onDone={() => void refetch()} />;
}

function StorageGuideScanCard({
  token,
  card,
  online,
}: {
  token: string;
  card: InventoryPublicStorageGuideCard;
  online: boolean;
}) {
  const [catalogItemId, setCatalogItemId] = useState('');
  const [addingItem, setAddingItem] = useState(false);
  const {
    data: catalogData,
    isLoading: loadingCatalog,
    isError: catalogError,
    error: catalogErrorCause,
    refetch: refetchCatalog,
  } = useGetInventoryStorageGuideCatalogQuery(token, {
    skip: !token,
    refetchOnMountOrArgChange: true,
  });
  const {
    data: lookupData,
    isFetching: loadingLocations,
    isError: locationsError,
    error: locationsErrorCause,
  } = useGetInventoryStorageGuideLocationsQuery(
    { token, catalogItemId },
    { skip: !token || !catalogItemId, refetchOnMountOrArgChange: true },
  );

  const catalogItems = catalogData?.data ?? [];
  const lookup = lookupData?.data;
  const locations = lookup?.locations ?? [];

  return (
    <main className="mx-auto min-h-screen max-w-md bg-background px-4 py-8">
      <OfflineBanner online={online} />
      <p className="text-xs uppercase tracking-[0.2em] text-meta">Lab inventory</p>
      <h1 className="mt-2 text-xl font-medium">{card.name}</h1>
      <p className="mt-1 text-sm text-muted">{card.message}</p>

      <div className="mt-8 space-y-5">
        {loadingCatalog ? (
          <p className="text-sm text-muted">Loading catalog…</p>
        ) : catalogError ? (
          <div className="space-y-2">
            <StatusMessage tone="danger">
              {apiErrorMessage(catalogErrorCause, 'Unable to load catalog.')}
            </StatusMessage>
            <button
              type="button"
              className="text-sm underline-offset-2 hover:underline"
              onClick={() => void refetchCatalog()}
            >
              Retry
            </button>
          </div>
        ) : (
          <InventoryCatalogItemPicker
            id="storage-guide-catalog"
            label="1. Material (name or catalogue no.)"
            value={catalogItemId}
            onChange={setCatalogItemId}
            catalogItems={catalogItems}
            emptyLabel="Search and select material"
            notFoundLabel="Not found? Add item"
            onNotFound={() => setAddingItem(true)}
          />
        )}

        <InventoryPublicAddItemDialog
          token={token}
          role="storage_guide"
          employeeId=""
          employees={[]}
          open={addingItem}
          onClose={() => setAddingItem(false)}
          onAdded={(result: InventoryPublicAddItemResult) => {
            setCatalogItemId(result.catalogItemId);
            void refetchCatalog();
          }}
        />

        {catalogItemId ? (
          <div>
            <p className="text-sm font-medium">2. Locations with remaining stock</p>
            {loadingLocations ? (
              <p className="mt-2 text-sm text-muted">Looking up shelves…</p>
            ) : locationsError ? (
              <div className="mt-2">
                <StatusMessage tone="danger">
                  {apiErrorMessage(locationsErrorCause, 'Unable to load locations.')}
                </StatusMessage>
              </div>
            ) : locations.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                No active stock found for this material at any shelf yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {locations.map((row) => (
                  <li
                    key={`${row.locationId}-${row.stockKind}-${row.unit}`}
                    className="py-3 text-sm"
                  >
                    <p className="font-medium">{row.locationName}</p>
                    <p className="mt-0.5 text-muted">
                      {row.locationCode}
                      {row.locationType ? ` · ${humanizeLocationType(row.locationType)}` : ''}
                      {row.usageAreaName ? ` · ${row.usageAreaName}` : ''}
                    </p>
                    <p className="mt-1 tabular-nums">
                      {row.remainingQty} {row.unit}
                      <span className="text-muted">
                        {' '}
                        remaining
                        {row.containerCount > 1
                          ? ` · ${row.containerCount} ${row.stockKind === 'box' ? 'pack lines' : 'lots'}`
                          : ''}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {lookup && !loadingLocations && !locationsError ? (
              <p className="mt-3 text-xs text-muted">
                {lookup.catalogItemName}
                {lookup.catalogNumber ? ` (${lookup.catalogNumber})` : ''}
                {lookup.categoryName ? ` · ${lookup.categoryName}` : ''}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <p className="mt-8 text-sm">
        <Link href="/scan" className="underline-offset-2 hover:underline">
          Scan another label
        </Link>
      </p>
    </main>
  );
}

function InventoryEmployeeSelect({
  id,
  employees,
  value,
  onChange,
  emptyLabel,
}: {
  id: string;
  employees: InventoryEmployeeOption[];
  value: string;
  onChange: (value: string) => void;
  emptyLabel: string;
}) {
  const options = useMemo(
    () =>
      employees.map((employee) => ({
        value: employee.id,
        name: employee.fullName,
        label: `${employee.fullName} (${employee.employeeCode})`,
      })),
    [employees],
  );
  return (
    <InventorySearchSelect
      id={id}
      label="Employee"
      value={value}
      onChange={onChange}
      options={options}
      emptyLabel={emptyLabel}
      searchPlaceholder="Search employee name or ID…"
    />
  );
}

function InventoryPackSelect({
  index,
  items,
  value,
  takenElsewhere,
  onChange,
  onNotFound,
}: {
  index: number;
  items: InventoryPublicStationItem[];
  value: string;
  takenElsewhere: Set<string>;
  onChange: (value: string) => void;
  onNotFound?: () => void;
}) {
  return (
    <InventorySearchSelect
      label={`Item ${index + 1}`}
      value={value}
      onChange={onChange}
      searchPlaceholder="Search name, short name, size, or brand…"
      notFoundLabel="Not found? Add item"
      onNotFound={onNotFound}
      options={items.map((item) => ({
        value: item.id,
        name: item.itemName,
        size: item.sizeLabel,
        label: `${item.itemName} · ${item.sizeLabel}${
          item.manufacturer ? ` · ${item.manufacturer}` : ''
        } (${item.boxesOnHand} ${item.unit})`,
        searchTerms: [item.stockCode, ...(item.searchTerms ?? [])],
        disabled: takenElsewhere.has(item.id),
      }))}
    />
  );
}

function recipeSearchOption(
  recipe: InventoryLabRecipe,
  withVolume: boolean,
): InventorySearchOption {
  return {
    value: recipe.id,
    name: recipe.name,
    label: `${recipe.name}${
      withVolume && recipe.finalVolumeValue != null
        ? ` (${recipe.finalVolumeValue} ${recipe.finalVolumeUnit || 'ul'})`
        : ''
    }`,
    searchTerms: [
      recipe.outputCatalogItemName,
      recipe.sopTitle,
      ...(recipe.components ?? []).flatMap((component) => [
        component.name,
        component.catalogItemName,
      ]),
    ],
  };
}

function LotScanCard({
  token,
  card,
  online,
  onDone,
}: {
  token: string;
  card: InventoryPublicLotScanCard | Omit<InventoryPublicLotScanCard, 'kind'>;
  online: boolean;
  onDone: () => void;
}) {
  const [issue, { isLoading: submitting }] = useIssueInventoryPublicScanMutation();
  const [employeeId, setEmployeeId] = useState('');
  const [qty, setQty] = useState<number | null>(null);
  const [customQty, setCustomQty] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedQty = useMemo(() => {
    if (customQty.trim()) {
      const parsed = Number(customQty);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return qty;
  }, [customQty, qty]);

  async function onSubmit() {
    setError(null);
    setSuccess(null);
    if (!online) {
      setError(
        'You are offline. Connect to the network before submitting — usage was not recorded.',
      );
      return;
    }
    if (!employeeId) {
      setError('Select your name.');
      return;
    }
    if (selectedQty == null || selectedQty <= 0) {
      setError('Choose a quantity.');
      return;
    }
    try {
      const result = await issue({
        token,
        body: { employeeId, qty: selectedQty },
      }).unwrap();
      setSuccess(
        `Recorded ${result.data.qtyIssued} ${result.data.unit} for ${result.data.employeeName}. Remaining ${result.data.remainingQty} ${result.data.unit}.`,
      );
      setQty(null);
      setCustomQty('');
      onDone();
    } catch (cause) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setError(
          'You are offline. Connect to the network before submitting — usage was not recorded.',
        );
        return;
      }
      setError(apiErrorMessage(cause, 'Unable to submit usage.'));
    }
  }

  const depleted =
    card.volumeRecorded !== false && (card.status === 'depleted' || card.remainingQty <= 0);
  const issueDisabled = Boolean(card.issueDisabled);

  return (
    <main className="mx-auto min-h-screen max-w-md bg-background px-4 py-8">
      <OfflineBanner online={online} />
      <p className="text-xs uppercase tracking-[0.2em] text-meta">Lab inventory</p>
      <h1 className="mt-2 text-xl font-medium">{card.itemName}</h1>
      <p className="mt-1 text-sm text-muted">{card.categoryName}</p>
      <dl className="mt-4 grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted">Lab ID</dt>
        <dd>{card.labId || card.lotCode}</dd>
        <dt className="text-muted">Lot</dt>
        <dd>{displayManufacturerLot(card.manufacturerLot)}</dd>
        <dt className="text-muted">Internal code</dt>
        <dd>{card.internalCode?.trim() || '—'}</dd>
        <dt className="text-muted">Vial</dt>
        <dd>{card.lotSeq ? String(card.lotSeq) : '—'}</dd>
        <dt className="text-muted">Cat. no.</dt>
        <dd>{card.catalogNumber?.trim() || '—'}</dd>
        <dt className="text-muted">Expiry</dt>
        <dd>{card.expiryDate || '—'}</dd>
        <dt className="text-muted">Opened</dt>
        <dd>{card.openedOn || '—'}</dd>
        <dt className="text-muted">{card.madeLabel ?? 'Mfg'}</dt>
        <dd>{card.madeOn || '—'}</dd>
        <dt className="text-muted">Store</dt>
        <dd>{card.locationName}</dd>
      </dl>
      <p className="mt-4 text-2xl font-medium tabular-nums">
        {card.volumeRecorded === false ? (
          'Volume not recorded'
        ) : (
          <>
            {card.remainingQty}{' '}
            <span className="text-sm font-normal text-muted">{card.unit} left</span>
          </>
        )}
      </p>

      {issueDisabled ? (
        <div className="mt-6 space-y-3">
          <StatusMessage tone="danger">
            {card.issueDisabledMessage ??
              'Bottle QRs no longer record usage. Scan a usage area QR instead.'}
          </StatusMessage>
          <p className="text-sm">
            <Link href="/scan" className="underline-offset-2 hover:underline">
              Open camera scanner
            </Link>
          </p>
        </div>
      ) : depleted ? (
        <p className="mt-6 text-sm text-danger">This lot is empty.</p>
      ) : (
        <div className="mt-8 space-y-5">
          <div>
            <Label htmlFor="employeeId">1. Your name</Label>
            <InventoryEmployeeSelect
              id="employeeId"
              employees={card.employees}
              value={employeeId}
              onChange={setEmployeeId}
              emptyLabel="Select employee"
            />
          </div>

          <div>
            <Label>2. Quantity ({card.unit})</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {card.qtyChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className={`rounded border px-3 py-2 text-sm tabular-nums ${
                    qty === chip && !customQty.trim()
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border bg-background'
                  }`}
                  onClick={() => {
                    setQty(chip);
                    setCustomQty('');
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>
            <div className="mt-3">
              <Label htmlFor="customQty">Or enter amount</Label>
              <Input
                id="customQty"
                type="number"
                min={0.0001}
                step="any"
                value={customQty}
                onChange={(event) => {
                  setCustomQty(event.target.value);
                  setQty(null);
                }}
                placeholder={`Max ${card.remainingQty}`}
              />
            </div>
          </div>

          {error ? <StatusMessage tone="danger">{error}</StatusMessage> : null}
          {success ? <StatusMessage tone="success">{success}</StatusMessage> : null}

          <Button
            type="button"
            className="w-full"
            disabled={submitting || !online}
            onClick={() => void onSubmit()}
          >
            {submitting ? 'Submitting…' : '3. Submit'}
          </Button>
          <p className="text-xs text-muted">
            No login needed. Pick your name and quantity — usage is recorded against that employee.
          </p>
          <p className="text-xs text-muted">
            <Link href="/scan" className="underline-offset-2 hover:underline">
              Scan another label with camera
            </Link>
          </p>
        </div>
      )}
    </main>
  );
}

type DraftPlasticLine = {
  key: string;
  plasticStockId: string;
  boxes: number | null;
  custom: string;
};

function emptyPlasticLine(): DraftPlasticLine {
  return { key: crypto.randomUUID(), plasticStockId: '', boxes: null, custom: '' };
}

function StationScanCard({
  token,
  card,
  online,
  onDone,
}: {
  token: string;
  card: InventoryPublicStationCard;
  online: boolean;
  onDone: () => void;
}) {
  const [issueBatch, { isLoading: submitting }] = useIssueInventoryPublicPlasticBatchMutation();
  const [employeeId, setEmployeeId] = useState('');
  const [lines, setLines] = useState<DraftPlasticLine[]>([emptyPlasticLine()]);
  const [addingLineKey, setAddingLineKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function updateLine(key: string, patch: Partial<DraftPlasticLine>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  }

  async function onSubmit() {
    setError(null);
    setSuccess(null);
    if (!online) {
      setError(
        'You are offline. Connect to the network before submitting — usage was not recorded.',
      );
      return;
    }
    if (!employeeId) {
      setError('Select your name.');
      return;
    }
    const parsed = lines.map((line) => {
      const custom = line.custom.trim();
      const boxes = custom ? Math.trunc(Number(custom)) : line.boxes;
      return { plasticStockId: line.plasticStockId, boxes };
    });
    if (parsed.some((line) => !line.plasticStockId)) {
      setError('Choose an item on every row, or remove the empty row.');
      return;
    }
    if (
      parsed.some((line) => line.boxes == null || !Number.isFinite(line.boxes) || line.boxes <= 0)
    ) {
      setError('Enter how many packs for each item.');
      return;
    }
    const ids = parsed.map((line) => line.plasticStockId);
    if (new Set(ids).size !== ids.length) {
      setError('Each item can be entered once. Combine the packs on one row.');
      return;
    }
    try {
      const result = await issueBatch({
        token,
        body: {
          employeeId,
          lines: parsed.map((line) => ({
            plasticStockId: line.plasticStockId,
            boxes: line.boxes as number,
          })),
        },
      }).unwrap();
      const summary = result.data.lines
        .map((line) => `${line.boxesIssued} ${line.unit} of ${line.itemName} (${line.sizeLabel})`)
        .join('; ');
      setSuccess(`Recorded for ${result.data.employeeName}: ${summary}.`);
      setLines([emptyPlasticLine()]);
      onDone();
    } catch (cause) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setError(
          'You are offline. Connect to the network before submitting — usage was not recorded.',
        );
        return;
      }
      setError(apiErrorMessage(cause, 'Unable to submit usage.'));
      onDone();
    }
  }

  const empty = card.items.length === 0;

  return (
    <main className="mx-auto min-h-screen max-w-md bg-background px-4 py-8">
      <OfflineBanner online={online} />
      <p className="text-xs uppercase tracking-[0.2em] text-meta">
        {card.categoryName || 'Station'}
      </p>
      <h1 className="mt-2 text-xl font-medium">{card.stationName}</h1>
      <dl className="mt-4 grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted">Store</dt>
        <dd>{card.locationName}</dd>
        <dt className="text-muted">QR</dt>
        <dd>One code for this room</dd>
      </dl>
      <p className="mt-3 text-sm text-muted">Add every item you take, then submit once.</p>

      {empty ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-danger">No plastic packs left at this station.</p>
          <button
            type="button"
            className="text-sm underline-offset-2 hover:underline"
            onClick={() => setAddingLineKey(lines[0]?.key ?? 'new')}
          >
            Not found? Add item
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          <div>
            <Label htmlFor="employeeId">1. Your name</Label>
            <InventoryEmployeeSelect
              id="employeeId"
              employees={card.employees}
              value={employeeId}
              onChange={setEmployeeId}
              emptyLabel="Select employee"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <Label>2. Items</Label>
              <button
                type="button"
                className="text-sm underline-offset-2 hover:underline"
                onClick={() =>
                  setLines((current) =>
                    current.length >= 12 ? current : [...current, emptyPlasticLine()],
                  )
                }
              >
                Add item
              </button>
            </div>
            {lines.map((line, index) => {
              const selected = card.items.find((item) => item.id === line.plasticStockId);
              const takenElsewhere = new Set(
                lines
                  .filter((other) => other.key !== line.key && other.plasticStockId)
                  .map((other) => other.plasticStockId),
              );
              return (
                <div key={line.key} className="space-y-3 rounded border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted">Item {index + 1}</p>
                    {lines.length > 1 ? (
                      <button
                        type="button"
                        className="text-xs underline-offset-2 hover:underline"
                        onClick={() =>
                          setLines((current) => current.filter((item) => item.key !== line.key))
                        }
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <InventoryPackSelect
                    index={index}
                    items={card.items}
                    value={line.plasticStockId}
                    takenElsewhere={takenElsewhere}
                    onChange={(plasticStockId) =>
                      updateLine(line.key, { plasticStockId, boxes: null, custom: '' })
                    }
                    onNotFound={() => setAddingLineKey(line.key)}
                  />
                  {selected ? (
                    <>
                      <div className="flex flex-wrap gap-2">
                        {selected.qtyChips.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            className={`rounded border px-3 py-2 text-sm tabular-nums ${
                              line.boxes === chip && !line.custom.trim()
                                ? 'border-foreground bg-foreground text-background'
                                : 'border-border bg-background'
                            }`}
                            onClick={() => updateLine(line.key, { boxes: chip, custom: '' })}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        value={line.custom}
                        onChange={(event) =>
                          updateLine(line.key, { custom: event.target.value, boxes: null })
                        }
                        placeholder={`Packs, max ${selected.boxesOnHand}`}
                      />
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>

          {error ? <StatusMessage tone="danger">{error}</StatusMessage> : null}
          {success ? <StatusMessage tone="success">{success}</StatusMessage> : null}

          <Button
            type="button"
            className="w-full"
            disabled={submitting || !online}
            onClick={() => void onSubmit()}
          >
            {submitting ? 'Submitting…' : '3. Submit all'}
          </Button>
          <p className="text-xs text-muted">
            No login needed. One name covers every item on this visit.
          </p>
          <p className="text-xs text-muted">
            <Link href="/scan" className="underline-offset-2 hover:underline">
              Scan another label with camera
            </Link>
          </p>
        </div>
      )}
      <InventoryPublicAddItemDialog
        token={token}
        role="plastic"
        employeeId={employeeId}
        employees={card.employees}
        open={Boolean(addingLineKey)}
        onClose={() => setAddingLineKey(null)}
        onAdded={(result) => {
          const plasticStockId = result.plasticStockId ?? '';
          if (!plasticStockId) return;
          setLines((current) => {
            if (!current.length) return [{ ...emptyPlasticLine(), plasticStockId }];
            const key =
              addingLineKey && current.some((line) => line.key === addingLineKey)
                ? addingLineKey
                : current[0]!.key;
            return current.map((line) =>
              line.key === key ? { ...line, plasticStockId, boxes: null, custom: '' } : line,
            );
          });
          onDone();
        }}
      />
    </main>
  );
}

function CentralScanCard({
  token,
  card,
  online,
  onDone,
}: {
  token: string;
  card: InventoryPublicCentralCard;
  online: boolean;
  onDone: () => void;
}) {
  const [transferLot, { isLoading: transferringLot }] =
    useTransferInventoryPublicInsideLabMutation();
  const [issueBatch, { isLoading: issuingPlastic }] = useIssueInventoryPublicPlasticBatchMutation();
  const [employeeId, setEmployeeId] = useState('');
  const [mode, setMode] = useState<'transfer' | 'box'>(card.lots.length > 0 ? 'transfer' : 'box');
  const [lotId, setLotId] = useState('');
  const [lines, setLines] = useState<DraftPlasticLine[]>([emptyPlasticLine()]);
  const [addingLot, setAddingLot] = useState(false);
  const [addingLineKey, setAddingLineKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedLot: InventoryPublicCentralLotItem | undefined = card.lots.find(
    (lot) => lot.id === lotId,
  );

  const empty = card.lots.length === 0 && card.plasticItems.length === 0;
  const submitting = transferringLot || issuingPlastic;
  const showTransfer =
    card.centralKind === 'stock_room' &&
    (mode === 'transfer' || card.plasticItems.length === 0) &&
    card.lots.length > 0;

  function updateLine(key: string, patch: Partial<DraftPlasticLine>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  }

  async function onSubmitTransfer() {
    setError(null);
    setSuccess(null);
    if (!online) {
      setError(
        'You are offline. Connect to the network before submitting — transfer was not recorded.',
      );
      return;
    }
    if (!employeeId) {
      setError('Select your name.');
      return;
    }
    if (!lotId) {
      setError('Select a chemical or reagent lot to transfer.');
      return;
    }
    try {
      const result = await transferLot({
        token,
        body: { employeeId, lotId },
      }).unwrap();
      setSuccess(
        `Transferred ${result.data.itemName} (${result.data.lotCode}) ${result.data.fromArea} → ${result.data.toArea}. On hand ${result.data.remainingQty} ${result.data.unit}.`,
      );
      setLotId('');
      onDone();
    } catch (cause) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setError(
          'You are offline. Connect to the network before submitting — transfer was not recorded.',
        );
        return;
      }
      setError(apiErrorMessage(cause, 'Unable to transfer lot.'));
    }
  }

  async function onSubmitPlastic() {
    setError(null);
    setSuccess(null);
    if (!online) {
      setError(
        'You are offline. Connect to the network before submitting — usage was not recorded.',
      );
      return;
    }
    if (!employeeId) {
      setError('Select your name.');
      return;
    }
    const parsed = lines.map((line) => {
      const custom = line.custom.trim();
      const boxes = custom ? Math.trunc(Number(custom)) : line.boxes;
      return { plasticStockId: line.plasticStockId, boxes };
    });
    if (parsed.some((line) => !line.plasticStockId)) {
      setError('Choose an item on every row, or remove the empty row.');
      return;
    }
    if (
      parsed.some((line) => line.boxes == null || !Number.isFinite(line.boxes) || line.boxes <= 0)
    ) {
      setError('Enter how many packs for each item.');
      return;
    }
    const ids = parsed.map((line) => line.plasticStockId);
    if (new Set(ids).size !== ids.length) {
      setError('Each item can be entered once. Combine the packs on one row.');
      return;
    }
    try {
      const result = await issueBatch({
        token,
        body: {
          employeeId,
          lines: parsed.map((line) => ({
            plasticStockId: line.plasticStockId,
            boxes: line.boxes!,
          })),
        },
      }).unwrap();
      const summary = result.data.lines
        .map((line) => `${line.boxesIssued} ${line.unit} · ${line.itemName}`)
        .join('; ');
      setSuccess(`Recorded for ${result.data.employeeName}: ${summary}`);
      setLines([emptyPlasticLine()]);
      onDone();
    } catch (cause) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setError(
          'You are offline. Connect to the network before submitting — usage was not recorded.',
        );
        return;
      }
      setError(apiErrorMessage(cause, 'Unable to submit usage.'));
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md bg-background px-4 py-8">
      <OfflineBanner online={online} />
      <p className="text-xs uppercase tracking-[0.2em] text-meta">Lab inventory</p>
      <h1 className="mt-2 text-xl font-medium">{card.name}</h1>
      <p className="mt-1 text-sm text-muted">
        {card.centralKind === 'stock_room'
          ? 'Stock room — take out plastic packs, or transfer chemicals/reagents to Inside lab'
          : 'Stationery take-out'}
      </p>

      {empty ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-muted">Nothing is attached to this usage area yet.</p>
          {card.centralKind === 'stock_room' ? (
            <button
              type="button"
              className="block text-sm underline-offset-2 hover:underline"
              onClick={() => setAddingLot(true)}
            >
              Not found? Add item
            </button>
          ) : null}
          <button
            type="button"
            className="block text-sm underline-offset-2 hover:underline"
            onClick={() => setAddingLineKey(lines[0]?.key ?? 'new')}
          >
            Not found? Add pack item
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          <div>
            <Label htmlFor="central-employee">1. Your name</Label>
            <InventoryEmployeeSelect
              id="central-employee"
              employees={card.employees}
              value={employeeId}
              onChange={setEmployeeId}
              emptyLabel="Select employee"
            />
          </div>

          {card.centralKind === 'stock_room' && card.lots.length === 0 ? (
            <button
              type="button"
              className="text-sm underline-offset-2 hover:underline"
              onClick={() => setAddingLot(true)}
            >
              Not found? Add item
            </button>
          ) : null}

          {card.centralKind === 'stock_room' &&
          card.lots.length > 0 &&
          card.plasticItems.length > 0 ? (
            <div className="flex gap-2">
              <button
                type="button"
                className={`rounded border px-3 py-2 text-sm ${
                  mode === 'transfer'
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-background'
                }`}
                onClick={() => setMode('transfer')}
              >
                Transfer to Inside lab
              </button>
              <button
                type="button"
                className={`rounded border px-3 py-2 text-sm ${
                  mode === 'box'
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-background'
                }`}
                onClick={() => setMode('box')}
              >
                Plastic packs
              </button>
            </div>
          ) : null}

          {showTransfer ? (
            <>
              <div>
                <Label htmlFor="central-lot">2. Chemical / reagent lot</Label>
                <InventorySearchSelect
                  id="central-lot"
                  label="Chemical / reagent lot"
                  value={lotId}
                  onChange={setLotId}
                  emptyLabel="Select lot"
                  searchPlaceholder="Search name, short name, lot, brand, or size…"
                  notFoundLabel="Not found? Add item"
                  onNotFound={() => setAddingLot(true)}
                  options={card.lots.map((lot) => ({
                    value: lot.id,
                    name: lot.itemName,
                    label: `${lot.itemName} · ${lot.lotCode} (${lot.remainingQty} ${lot.unit})`,
                    searchTerms: [
                      lot.catalogNumber,
                      lot.categoryName,
                      `${lot.remainingQty} ${lot.unit}`,
                      ...(lot.searchTerms ?? []),
                    ],
                  }))}
                />
                <p className="mt-1 text-xs text-muted">
                  Moves the whole lot to Inside lab. Quantity is not consumed here.
                </p>
              </div>
              {selectedLot ? (
                <p className="text-sm text-muted">
                  Will transfer {selectedLot.remainingQty} {selectedLot.unit} on hand to Inside lab.
                </p>
              ) : null}
              {error ? <StatusMessage tone="danger">{error}</StatusMessage> : null}
              {success ? <StatusMessage tone="success">{success}</StatusMessage> : null}
              <Button
                type="button"
                className="w-full"
                disabled={submitting || !online}
                onClick={() => void onSubmitTransfer()}
              >
                {submitting ? 'Transferring…' : 'Transfer to Inside lab'}
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <Label>2. Items</Label>
                  <button
                    type="button"
                    className="text-sm underline-offset-2 hover:underline"
                    onClick={() =>
                      setLines((current) =>
                        current.length >= 12 ? current : [...current, emptyPlasticLine()],
                      )
                    }
                  >
                    Add item
                  </button>
                </div>
                {lines.map((line, index) => {
                  const selected: InventoryPublicStationItem | undefined = card.plasticItems.find(
                    (item) => item.id === line.plasticStockId,
                  );
                  const takenElsewhere = new Set(
                    lines
                      .filter((other) => other.key !== line.key && other.plasticStockId)
                      .map((other) => other.plasticStockId),
                  );
                  return (
                    <div key={line.key} className="space-y-3 rounded border border-border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-muted">Item {index + 1}</p>
                        {lines.length > 1 ? (
                          <button
                            type="button"
                            className="text-xs underline-offset-2 hover:underline"
                            onClick={() =>
                              setLines((current) => current.filter((item) => item.key !== line.key))
                            }
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                      <InventoryPackSelect
                        index={index}
                        items={card.plasticItems}
                        value={line.plasticStockId}
                        takenElsewhere={takenElsewhere}
                        onChange={(plasticStockId) =>
                          updateLine(line.key, { plasticStockId, boxes: null, custom: '' })
                        }
                        onNotFound={() => setAddingLineKey(line.key)}
                      />
                      {selected ? (
                        <>
                          <div className="flex flex-wrap gap-2">
                            {selected.qtyChips.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                className={`rounded border px-3 py-2 text-sm tabular-nums ${
                                  line.boxes === chip && !line.custom.trim()
                                    ? 'border-foreground bg-foreground text-background'
                                    : 'border-border bg-background'
                                }`}
                                onClick={() => updateLine(line.key, { boxes: chip, custom: '' })}
                              >
                                {chip}
                              </button>
                            ))}
                          </div>
                          <Input
                            type="number"
                            min={1}
                            step={1}
                            value={line.custom}
                            onChange={(event) =>
                              updateLine(line.key, { custom: event.target.value, boxes: null })
                            }
                            placeholder={`Packs, max ${selected.boxesOnHand}`}
                          />
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {error ? <StatusMessage tone="danger">{error}</StatusMessage> : null}
              {success ? <StatusMessage tone="success">{success}</StatusMessage> : null}
              <Button
                type="button"
                className="w-full"
                disabled={submitting || !online}
                onClick={() => void onSubmitPlastic()}
              >
                {submitting ? 'Submitting…' : 'Submit all'}
              </Button>
            </>
          )}

          <p className="text-xs text-muted">
            <Link href="/scan" className="underline-offset-2 hover:underline">
              Scan another label with camera
            </Link>
          </p>
        </div>
      )}
      <InventoryPublicAddItemDialog
        token={token}
        role="stock_lot"
        employeeId={employeeId}
        employees={card.employees}
        open={addingLot}
        onClose={() => setAddingLot(false)}
        onAdded={(result) => {
          if (result.lotId) setLotId(result.lotId);
          setMode('transfer');
          onDone();
        }}
      />
      <InventoryPublicAddItemDialog
        token={token}
        role="plastic"
        employeeId={employeeId}
        employees={card.employees}
        open={Boolean(addingLineKey)}
        onClose={() => setAddingLineKey(null)}
        onAdded={(result) => {
          const plasticStockId = result.plasticStockId ?? '';
          if (!plasticStockId) return;
          setMode('box');
          setLines((current) => {
            if (!current.length) return [{ ...emptyPlasticLine(), plasticStockId }];
            const key =
              addingLineKey && current.some((line) => line.key === addingLineKey)
                ? addingLineKey
                : current[0]!.key;
            return current.map((line) =>
              line.key === key ? { ...line, plasticStockId, boxes: null, custom: '' } : line,
            );
          });
          onDone();
        }}
      />
    </main>
  );
}

function emptyManualComponent(): {
  key: string;
  catalogItemId: string;
  quantityValue: string;
  quantityUnit: ManualProtocolUnit;
  lotId: string;
} {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    catalogItemId: '',
    quantityValue: '',
    quantityUnit: 'ul',
    lotId: '',
  };
}

const PCR_MULTIPLEX_MIN_TARGETS = 2;
const PCR_MULTIPLEX_MAX_TARGETS = 20;
const PCR_MULTIPLEX_TARGETS = [
  ...Array.from({ length: PCR_MULTIPLEX_MAX_TARGETS }, (_, index) => `Target ${index + 1}`),
  'IC 225bp',
  'IC 100bp',
];

type PrimerRow = {
  key: string;
  target: string;
  lotId: string;
  quantityValue: string;
  quantityUnit: ManualProtocolUnit;
};

function emptyPrimerRow(target = ''): PrimerRow {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    target,
    lotId: '',
    quantityValue: '',
    quantityUnit: 'ul',
  };
}

function orderedPrimerTargets(targets: string[]) {
  return PCR_MULTIPLEX_TARGETS.filter((target) => targets.includes(target));
}

function primerRowsForTargets(current: PrimerRow[], targets: string[]) {
  const byTarget = new Map(current.map((row) => [row.target, row]));
  return targets.map((target) => byTarget.get(target) ?? emptyPrimerRow(target));
}

function pcrVialOptions(
  items: Array<{
    vials: Array<{
      lotId: string;
      labId: string;
      manufacturerLot: string;
      lotSeq: number;
      remainingQty: number;
      unit: string;
      catalogItemName: string;
    }>;
  }>,
) {
  return items.flatMap((item) =>
    item.vials.map((vial) => ({
      value: vial.lotId,
      name: vial.catalogItemName,
      label: `${vial.catalogItemName} · ${formatInventoryVialLabel(vial)} · ${vial.remainingQty} ${vial.unit}`,
      searchTerms: [vial.labId, vial.manufacturerLot, String(vial.lotSeq), vial.catalogItemName],
    })),
  );
}

function asManualUnit(value: string | null | undefined): ManualProtocolUnit {
  const normalized = (value ?? '').trim().toLowerCase();
  if (
    normalized === 'mg' ||
    normalized === 'g' ||
    normalized === 'ul' ||
    normalized === 'ml' ||
    normalized === 'l'
  ) {
    return normalized;
  }
  if (normalized === 'µl' || normalized === 'μl') return 'ul';
  return 'ul';
}

function isPcrMasterMixComponentName(name: string): boolean {
  return /master\s*mix/i.test(name.trim());
}

function isPcrWaterComponentName(name: string): boolean {
  return /nfw|nuclease|water|depc/i.test(name);
}

function isPcrPrimerComponentName(name: string): boolean {
  return /w\.?p\.?m|primer/i.test(name);
}

function isPcrTemplateComponentName(name: string): boolean {
  return /template|dna/i.test(name) && !/master\s*mix/i.test(name);
}

function LabScanCard({
  token,
  card,
  online,
  onDone,
}: {
  token: string;
  card: InventoryPublicCentralLabCard;
  online: boolean;
  onDone: () => void;
}) {
  const [submitUsage, { isLoading: submitting }] = useSubmitInventoryPublicLabUsageMutation();
  const [submitManual, { isLoading: submittingManual }] =
    useSubmitInventoryPublicLabManualUsageMutation();
  const [fetchSop, { isFetching: loadingSop }] = useLazyGetInventoryPublicRecipeSopQuery();
  const [employeeId, setEmployeeId] = useState('');
  const [activityId, setActivityId] = useState('');
  const [recipeId, setRecipeId] = useState('');
  const [howMany, setHowMany] = useState('1');
  const [gelPercent, setGelPercent] = useState('');
  const [gelVolumeMl, setGelVolumeMl] = useState('');
  const [outputQty, setOutputQty] = useState('');
  const [protocolName, setProtocolName] = useState('');
  const [manualComponents, setManualComponents] = useState([emptyManualComponent()]);
  const [masterMixVolume, setMasterMixVolume] = useState('10');
  const [masterMixUnit, setMasterMixUnit] = useState<ManualProtocolUnit>('ul');
  const [pcrTestingEnabled, setPcrTestingEnabled] = useState(false);
  const [pcrTestingTypeId, setPcrTestingTypeId] = useState('');
  const [masterMixCatalogItemId, setMasterMixCatalogItemId] = useState('');
  const [masterMixLotId, setMasterMixLotId] = useState('');
  const [nfwUsed, setNfwUsed] = useState<'yes' | 'no' | ''>('');
  const [nfwKind, setNfwKind] = useState<'nfw' | 'depc'>('nfw');
  const [nfwLotId, setNfwLotId] = useState('');
  const [nfwVolume, setNfwVolume] = useState('');
  const [nfwUnit, setNfwUnit] = useState<ManualProtocolUnit>('ul');
  const [primerUsed, setPrimerUsed] = useState<'yes' | 'no' | ''>('');
  const [primerAssay, setPrimerAssay] = useState<'singleplex' | 'multiplex' | ''>('');
  const [primerTargetCount, setPrimerTargetCount] = useState('');
  const [primerTargets, setPrimerTargets] = useState<string[]>([]);
  const [primerRows, setPrimerRows] = useState([emptyPrimerRow()]);
  const [dnaSource, setDnaSource] = useState<'inventory' | 'manual' | ''>('');
  const [dnaLotId, setDnaLotId] = useState('');
  const [dnaSampleName, setDnaSampleName] = useState('');
  const [dnaVolume, setDnaVolume] = useState('');
  const [dnaUnit, setDnaUnit] = useState<ManualProtocolUnit>('ul');
  const [usingKit, setUsingKit] = useState<'yes' | 'no' | ''>('');
  const [addRole, setAddRole] = useState<InventoryUserAddedRole | null>(null);
  const [addManualKey, setAddManualKey] = useState<string | null>(null);
  const [addPrimerKey, setAddPrimerKey] = useState<string | null>(null);
  const [kitLotId, setKitLotId] = useState('');
  const [kitReactions, setKitReactions] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [components, setComponents] = useState<
    Array<{
      key: string;
      name: string;
      quantityValue: string;
      quantityUnit: string;
      notes: string;
      catalogItemId: string | null;
      lotId: string;
    }>
  >([]);

  const isManual = activityId === MANUAL_WORK_TYPE_VALUE;
  const selectedActivity = card.activities.find((row) => row.id === activityId);
  const isMethod = selectedActivity?.usageMode === 'method';
  const isPcr = selectedActivity?.usageMode === 'pcr';
  const isGel = selectedActivity?.usageMode === 'gel';
  const isNx = isMethod;
  const allowsKit =
    selectedActivity?.usageMode === 'pcr' ||
    selectedActivity?.name.trim().toLowerCase() === 'dna extraction';
  const kitChoice = allowsKit ? usingKit : 'no';

  const { data: recipesData, isFetching: loadingRecipes } = useGetInventoryPublicLabRecipesQuery(
    activityId,
    { skip: !activityId || isGel || isManual || isPcr, refetchOnMountOrArgChange: true },
  );
  const recipes = recipesData?.data ?? [];
  const { data: gelChartData, isFetching: loadingGel } = useGetInventoryPublicLabGelChartQuery(
    activityId,
    { skip: !activityId || !isGel || isManual, refetchOnMountOrArgChange: true },
  );
  const {
    data: labCatalogData,
    isFetching: loadingLabCatalog,
    refetch: refetchLabCatalog,
  } = useGetInventoryPublicLabCatalogQuery(token, {
    skip: !token || !isManual,
    refetchOnMountOrArgChange: true,
  });
  const {
    data: distilledWaterStockData,
    isFetching: loadingDistilledWaterStock,
    isError: distilledWaterStockError,
  } = useGetInventoryPublicDistilledWaterStockQuery(token, {
    skip: !token,
    refetchOnMountOrArgChange: true,
  });
  const distilledWaterStock = distilledWaterStockData?.data;
  const { data: pcrTestsData, isFetching: loadingPcrTests } =
    useGetInventoryPublicPcrTestingTypesQuery(activityId, {
      skip: !activityId || !isPcr || !pcrTestingEnabled,
      refetchOnMountOrArgChange: true,
    });
  const {
    data: pcrStockData,
    isFetching: loadingPcrStock,
    refetch: refetchPcrStock,
  } = useGetInventoryPublicPcrStockQuery(
    { token, employeeId },
    {
      skip: !token || !isPcr || usingKit === 'yes',
      refetchOnMountOrArgChange: true,
    },
  );
  const {
    data: kitsData,
    isFetching: loadingKits,
    refetch: refetchKits,
  } = useGetInventoryPublicKitsQuery(
    { token, activityId },
    {
      skip: !token || !activityId || isManual || !allowsKit || usingKit !== 'yes',
      refetchOnMountOrArgChange: true,
    },
  );
  const insideKits = kitsData?.data ?? [];
  const selectedKit = insideKits.find((kit) => kit.lotId === kitLotId) ?? null;
  const kitReactionsNumber = Number(kitReactions);
  const pcrStock = pcrStockData?.data;
  const masterMixItems = (pcrStock?.masterMixItems ?? []).filter((item) => item.vials.length > 0);
  const masterMixVials = [
    ...masterMixItems
      .filter((item) => !masterMixCatalogItemId || item.id === masterMixCatalogItemId)
      .flatMap((item) => item.vials),
    ...(pcrStock?.masterMixItems ?? [])
      .flatMap((item) => item.vials)
      .filter(
        (vial) =>
          vial.userAdded &&
          (!masterMixCatalogItemId || vial.catalogItemId === masterMixCatalogItemId) &&
          !masterMixItems
            .filter((item) => !masterMixCatalogItemId || item.id === masterMixCatalogItemId)
            .some((item) => item.vials.some((row) => row.lotId === vial.lotId)),
      ),
  ];
  const waterItems = nfwKind === 'depc' ? (pcrStock?.depcItems ?? []) : (pcrStock?.nfwItems ?? []);
  const labCatalogItems = labCatalogData?.data ?? [];
  const pcrTestingTypes = pcrTestsData?.data ?? [];
  const selectedPcrTestingType = pcrTestingTypes.find((row) => row.id === pcrTestingTypeId) ?? null;
  const gelChart = gelChartData?.data;
  const selectedRecipe = recipes.find((recipe) => recipe.id === recipeId);
  const multiplier = Number(howMany);
  const multiplierOk = Number.isFinite(multiplier) && multiplier > 0;
  const selectedGelPercent = Number(gelPercent);
  const selectedGelVolume = Number(gelVolumeMl);
  const gelSelectionOk =
    Number.isFinite(selectedGelPercent) &&
    selectedGelPercent > 0 &&
    Number.isFinite(selectedGelVolume) &&
    selectedGelVolume > 0;

  useEffect(() => {
    setRecipeId('');
    setComponents([]);
    setOutputQty('');
    setHowMany('1');
    setGelPercent('');
    setGelVolumeMl('');
    setProtocolName('');
    setManualComponents([emptyManualComponent()]);
    setMasterMixVolume('10');
    setMasterMixUnit('ul');
    setPcrTestingEnabled(false);
    setPcrTestingTypeId('');
    setMasterMixCatalogItemId('');
    setMasterMixLotId('');
    setNfwUsed('');
    setNfwKind('nfw');
    setNfwLotId('');
    setNfwVolume('');
    setNfwUnit('ul');
    setPrimerUsed('');
    setPrimerAssay('');
    setPrimerTargetCount('');
    setPrimerTargets([]);
    setPrimerRows([emptyPrimerRow()]);
    setDnaSource('');
    setDnaLotId('');
    setDnaSampleName('');
    setDnaVolume('');
    setDnaUnit('ul');
    setUsingKit('');
    setKitLotId('');
    setKitReactions('1');
    setError(null);
    setSuccess(null);
    setWarning(null);
  }, [activityId]);

  useEffect(() => {
    if (!isPcr || pcrTestingEnabled) return;
    setMasterMixVolume('10');
    setMasterMixUnit('ul');
  }, [isPcr, pcrTestingEnabled]);

  useEffect(() => {
    if (!isPcr || !pcrTestingEnabled) return;
    if (!pcrTestingTypeId) return;
    const testingType = (pcrTestsData?.data ?? []).find((row) => row.id === pcrTestingTypeId);
    if (!testingType) return;
    const mmRow = testingType.components.find((row) => isPcrMasterMixComponentName(row.name));
    if (mmRow) {
      setMasterMixVolume(String(mmRow.quantityValue));
      setMasterMixUnit(asManualUnit(mmRow.quantityUnit));
    }
    const waterRow = testingType.components.find((row) => isPcrWaterComponentName(row.name));
    if (waterRow) {
      setNfwUsed('yes');
      setNfwKind(/depc/i.test(waterRow.name) ? 'depc' : 'nfw');
      setNfwVolume(String(waterRow.quantityValue));
      setNfwUnit(asManualUnit(waterRow.quantityUnit));
    }
    const primerRow = testingType.components.find((row) => isPcrPrimerComponentName(row.name));
    if (primerRow) {
      setPrimerUsed('yes');
      setPrimerRows((current) => {
        const first = {
          ...(current[0] ?? emptyPrimerRow()),
          quantityValue: String(primerRow.quantityValue),
          quantityUnit: asManualUnit(primerRow.quantityUnit),
        };
        return current.length > 1 ? [first, ...current.slice(1)] : [first];
      });
    }
    const templateRow = testingType.components.find((row) => isPcrTemplateComponentName(row.name));
    if (templateRow) {
      setDnaVolume(String(templateRow.quantityValue));
      setDnaUnit(asManualUnit(templateRow.quantityUnit));
    }
  }, [isPcr, pcrTestingEnabled, pcrTestingTypeId, pcrTestsData?.data]);

  useEffect(() => {
    if (isManual || isGel || isPcr) return;
    if (!selectedRecipe) {
      setComponents([]);
      setOutputQty('');
      return;
    }
    setOutputQty(
      selectedRecipe.finalVolumeValue != null ? String(selectedRecipe.finalVolumeValue) : '',
    );
    const scale = isNx && multiplierOk ? multiplier : 1;
    setComponents((current) => {
      const previous = new Map(current.map((row) => [row.key, row.lotId]));
      return selectedRecipe.components.map((component) => {
        const base =
          component.quantityValue === null || component.quantityValue === undefined
            ? null
            : Number(component.quantityValue);
        const scaled =
          base === null || !Number.isFinite(base)
            ? ''
            : String(Math.round(base * scale * 10000) / 10000);
        return {
          key: component.id,
          name: component.name,
          quantityValue: scaled,
          quantityUnit: component.quantityUnit,
          notes: component.notes,
          catalogItemId: component.catalogItemId,
          lotId: previous.get(component.id) ?? '',
        };
      });
    });
  }, [selectedRecipe, isNx, isGel, isManual, isPcr, howMany, multiplier, multiplierOk]);

  useEffect(() => {
    if (isManual || isGel || isPcr || isNx || !selectedRecipe) return;
    const recipeVolume = selectedRecipe.finalVolumeValue;
    const prepared = Number(outputQty);
    if (recipeVolume == null || !Number.isFinite(recipeVolume) || recipeVolume <= 0) return;
    if (!Number.isFinite(prepared) || prepared <= 0) return;
    const scale = prepared / recipeVolume;
    setComponents((current) => {
      const previous = new Map(current.map((row) => [row.key, row.lotId]));
      return selectedRecipe.components.map((component) => {
        const base =
          component.quantityValue === null || component.quantityValue === undefined
            ? null
            : Number(component.quantityValue);
        const scaled =
          base === null || !Number.isFinite(base)
            ? ''
            : String(Math.round(base * scale * 10000) / 10000);
        return {
          key: component.id,
          name: component.name,
          quantityValue: scaled,
          quantityUnit: component.quantityUnit,
          notes: component.notes,
          catalogItemId: component.catalogItemId,
          lotId: previous.get(component.id) ?? '',
        };
      });
    });
  }, [outputQty, selectedRecipe, isNx, isGel, isManual, isPcr]);

  useEffect(() => {
    if (!isGel || !gelChart || !gelSelectionOk) {
      if (isGel) setComponents([]);
      return;
    }
    setComponents((current) => {
      const previous = new Map(current.map((row) => [row.key, row.lotId]));
      return computeGelComponents(gelChart, selectedGelPercent, selectedGelVolume).map((row) => ({
        key: row.key,
        name: row.name,
        quantityValue: row.quantityValue,
        quantityUnit: row.quantityUnit,
        notes: '',
        catalogItemId: row.catalogItemId,
        lotId: previous.get(row.key) ?? '',
      }));
    });
  }, [
    isGel,
    gelChart,
    gelPercent,
    gelVolumeMl,
    gelSelectionOk,
    selectedGelPercent,
    selectedGelVolume,
  ]);

  async function onSubmitManual() {
    setError(null);
    setSuccess(null);
    setWarning(null);
    if (!online) {
      setError(
        'You are offline. Connect to the network before submitting — usage was not recorded.',
      );
      return;
    }
    if (!employeeId) {
      setError('Select your name.');
      return;
    }
    const name = protocolName.trim();
    if (!name) {
      setError('Enter the protocol name.');
      return;
    }
    const lines: Array<{
      catalogItemId: string;
      quantityValue: number;
      quantityUnit: ManualProtocolUnit;
      lotId?: string | null;
    }> = [];
    for (const row of manualComponents) {
      if (!row.catalogItemId) {
        setError('Choose a catalog item for every component.');
        return;
      }
      const qty = Number(row.quantityValue);
      if (!Number.isFinite(qty) || qty <= 0) {
        setError('Each component volume must be a positive number.');
        return;
      }
      const catalogName = labCatalogItems.find((item) => item.id === row.catalogItemId)?.name ?? '';
      if (
        isDistilledWaterChoice(distilledWaterStock, row.catalogItemId, catalogName) &&
        !row.lotId
      ) {
        setError('Select which distilled water bottle was used.');
        return;
      }
      lines.push({
        catalogItemId: row.catalogItemId,
        quantityValue: qty,
        quantityUnit: row.quantityUnit,
        lotId: row.lotId || null,
      });
    }
    if (!lines.length) {
      setError('Add at least one component.');
      return;
    }
    try {
      const result = await submitManual({
        token,
        body: {
          employeeId,
          protocolName: name,
          components: lines,
        },
      }).unwrap();
      const deducted = result.data.components.filter((line) => line.qtyDeducted != null).length;
      const missed = result.data.components.filter(
        (line) => line.quantityValue != null && line.quantityValue > 0 && line.qtyDeducted == null,
      );
      if (missed.length) {
        setError(
          `Stock was not deducted for ${missed.map((line) => line.name).join(', ')}. The work type was saved. Tell Inventory Manager before running it again.`,
        );
        return;
      }
      setSuccess(
        `Saved work type “${result.data.activityName}” and recorded 1X for ${result.data.employeeName} (${result.data.employeeCode}). Deducted ${deducted} component(s) from Inside lab. It will appear in Select work type next time.`,
      );
      setActivityId('');
      setProtocolName('');
      setManualComponents([emptyManualComponent()]);
      onDone();
    } catch (cause) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setError(
          'You are offline. Connect to the network before submitting — usage was not recorded.',
        );
        return;
      }
      setError(apiErrorMessage(cause, 'Unable to save manual protocol.'));
    }
  }

  async function onSubmit() {
    setError(null);
    setSuccess(null);
    setWarning(null);
    if (!online) {
      setError(
        'You are offline. Connect to the network before submitting — usage was not recorded.',
      );
      return;
    }
    if (!employeeId) {
      setError('Select your name.');
      return;
    }
    if (!activityId) {
      setError('Select what you are doing.');
      return;
    }
    if (isManual) {
      await onSubmitManual();
      return;
    }
    if (allowsKit && usingKit !== 'yes' && usingKit !== 'no') {
      setError('Say whether you are using a kit.');
      return;
    }
    if (allowsKit && usingKit === 'yes') {
      if (!kitLotId) {
        setError('Select the kit.');
        return;
      }
      if (!Number.isFinite(kitReactionsNumber) || kitReactionsNumber <= 0) {
        setError('Number of reactions must be a positive number.');
        return;
      }
      try {
        const result = await submitUsage({
          token,
          body: {
            employeeId,
            activityId,
            usingKit: true,
            kitLotId,
            kitReactions: kitReactionsNumber,
          },
        }).unwrap();
        const deducted = result.data.components.filter((line) => line.qtyDeducted != null).length;
        if (!deducted) {
          setError(
            'The run was saved, but kit reactions were not deducted. Tell Inventory Manager before submitting this run again.',
          );
          return;
        }
        setSuccess(
          `Recorded ${result.data.activityName} · ${result.data.recipeName} · ${kitReactionsNumber} reactions for ${result.data.employeeName} (${result.data.employeeCode}) and deducted the kit reactions from Inside lab.`,
        );
        setUsingKit('');
        setKitLotId('');
        setKitReactions('1');
        onDone();
      } catch (cause) {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setError(
            'You are offline. Connect to the network before submitting — usage was not recorded.',
          );
          return;
        }
        setError(apiErrorMessage(cause, 'Unable to submit kit usage.'));
      }
      return;
    }
    if (isPcr) {
      if (pcrTestingEnabled && !pcrTestingTypeId) {
        setError('Select a testing type.');
        return;
      }
      if (!masterMixCatalogItemId) {
        setError('Select the master mix item.');
        return;
      }
      if (!masterMixLotId) {
        setError('Select the master mix vial.');
        return;
      }
      if (!multiplierOk) {
        setError('Number of reactions must be a positive number (default 1).');
        return;
      }
      const mmVol = Number(masterMixVolume);
      if (!Number.isFinite(mmVol) || mmVol <= 0) {
        setError('Master mix volume must be a positive number.');
        return;
      }
      if (nfwUsed !== 'yes' && nfwUsed !== 'no') {
        setError('Say whether NFW or DEPC was used.');
        return;
      }
      if (nfwUsed === 'yes') {
        if (!nfwLotId) {
          setError(nfwKind === 'depc' ? 'Select the DEPC vial.' : 'Select the NFW vial.');
          return;
        }
        const waterVol = Number(nfwVolume);
        if (!Number.isFinite(waterVol) || waterVol <= 0) {
          setError('Water volume must be a positive number.');
          return;
        }
      }
      if (primerUsed !== 'yes' && primerUsed !== 'no') {
        setError('Say whether a primer was used.');
        return;
      }
      const primers: Array<{
        lotId: string;
        volumePerReaction: number;
        unit: ManualProtocolUnit;
        target?: string;
      }> = [];
      if (primerUsed === 'yes') {
        if (primerAssay !== 'singleplex' && primerAssay !== 'multiplex') {
          setError('Choose singleplex or multiplex.');
          return;
        }
        const targetCount =
          primerAssay === 'singleplex' ? 1 : Number(primerTargetCount);
        if (
          primerAssay === 'multiplex' &&
          (!Number.isInteger(targetCount) ||
            targetCount < PCR_MULTIPLEX_MIN_TARGETS ||
            targetCount > PCR_MULTIPLEX_MAX_TARGETS)
        ) {
          setError(
            `Multiplex needs ${PCR_MULTIPLEX_MIN_TARGETS} to ${PCR_MULTIPLEX_MAX_TARGETS} targets.`,
          );
          return;
        }
        if (primerAssay === 'multiplex' && primerTargets.length !== targetCount) {
          setError(`Select exactly ${targetCount} targets.`);
          return;
        }
        if (primerRows.length !== targetCount) {
          setError(
            primerAssay === 'singleplex'
              ? 'Singleplex uses one primer.'
              : `Select one primer for each of the ${targetCount} selected targets.`,
          );
          return;
        }
        for (const row of primerRows) {
          const label = primerAssay === 'multiplex' ? row.target : 'the primer';
          if (primerAssay === 'multiplex' && !row.target) {
            setError('Select each multiplex target.');
            return;
          }
          if (!row.lotId) {
            setError(`Select ${label}.`);
            return;
          }
          const qty = Number(row.quantityValue);
          if (!Number.isFinite(qty) || qty <= 0) {
            setError(
              primerAssay === 'multiplex'
                ? `${row.target} volume must be a positive number.`
                : 'Primer volume must be a positive number.',
            );
            return;
          }
          primers.push({
            lotId: row.lotId,
            volumePerReaction: qty,
            unit: row.quantityUnit,
            ...(primerAssay === 'multiplex' ? { target: row.target } : {}),
          });
        }
      }
      if (dnaSource !== 'inventory' && dnaSource !== 'manual') {
        setError('Choose inventory DNA or manually extracted DNA.');
        return;
      }
      if (dnaSource === 'inventory' && !dnaLotId) {
        setError('Select the DNA template vial.');
        return;
      }
      if (dnaSource === 'manual' && !dnaSampleName.trim()) {
        setError('Enter the manually extracted DNA sample name.');
        return;
      }
      const templateVol = Number(dnaVolume);
      if (!Number.isFinite(templateVol) || templateVol <= 0) {
        setError('DNA template volume must be a positive number.');
        return;
      }
      try {
        const result = await submitUsage({
          token,
          body: {
            employeeId,
            activityId,
            recipeId: null,
            quantityMultiplier: multiplier,
            masterMixVolumePerReaction: mmVol,
            masterMixUnit,
            masterMixCatalogItemId,
            masterMixLotId,
            pcrTestingTypeId: pcrTestingEnabled ? pcrTestingTypeId : null,
            nfwUsed: nfwUsed === 'yes',
            nfwKind: nfwUsed === 'yes' ? nfwKind : null,
            nfwLotId: nfwUsed === 'yes' ? nfwLotId : null,
            nfwVolumePerReaction: nfwUsed === 'yes' ? Number(nfwVolume) : null,
            nfwUnit: nfwUsed === 'yes' ? nfwUnit : null,
            primerUsed: primerUsed === 'yes',
            primerAssay:
              primerUsed === 'yes' && (primerAssay === 'singleplex' || primerAssay === 'multiplex')
                ? primerAssay
                : null,
            primerTargetCount:
              primerUsed === 'yes'
                ? primerAssay === 'singleplex'
                  ? 1
                  : Number(primerTargetCount)
                : null,
            primers: primerUsed === 'yes' ? primers : [],
            dnaSource,
            dnaLotId: dnaSource === 'inventory' ? dnaLotId : null,
            dnaSampleName: dnaSource === 'manual' ? dnaSampleName.trim() : null,
            dnaVolumePerReaction: templateVol,
            dnaUnit,
          },
        }).unwrap();
        const deducted = result.data.components.filter((line) => line.qtyDeducted != null).length;
        const missed = result.data.components.filter(
          (line) =>
            line.lotId &&
            line.quantityValue != null &&
            line.quantityValue > 0 &&
            line.qtyDeducted == null,
        );
        if (missed.length) {
          setError(
            `The run was saved, but stock was not deducted for ${missed.map((line) => line.name).join(', ')}. Tell Inventory Manager before submitting this run again.`,
          );
          return;
        }
        const testingLabel = selectedPcrTestingType ? ` · ${selectedPcrTestingType.name}` : '';
        const recorded = `Recorded ${result.data.activityName}${testingLabel} · ${result.data.recipeName} · ${multiplier}X for ${result.data.employeeName} (${result.data.employeeCode}).`;
        setSuccess(`${recorded} Deducted ${deducted} vial(s) from Inside lab.`);
        setWarning(null);
        setRecipeId('');
        setComponents([]);
        setHowMany('1');
        setMasterMixVolume('10');
        setMasterMixUnit('ul');
        setPcrTestingEnabled(false);
        setPcrTestingTypeId('');
        setMasterMixCatalogItemId('');
        setMasterMixLotId('');
        setNfwUsed('');
        setNfwLotId('');
        setNfwVolume('');
        setPrimerUsed('');
        setPrimerAssay('');
        setPrimerTargetCount('');
        setPrimerTargets([]);
        setPrimerRows([emptyPrimerRow()]);
        setDnaSource('');
        setDnaLotId('');
        setDnaSampleName('');
        setDnaVolume('');
        onDone();
      } catch (cause) {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setError(
            'You are offline. Connect to the network before submitting — usage was not recorded.',
          );
          return;
        }
        setError(apiErrorMessage(cause, 'Unable to submit PCR usage.'));
      }
      return;
    }
    if (isGel) {
      if (!gelSelectionOk) {
        setError('Choose agarose percentage and gel volume.');
        return;
      }
    } else if (!recipeId) {
      setError(isMethod ? 'Select a method.' : 'Select a recipe / type.');
      return;
    }
    if (isNx && !multiplierOk) {
      setError('How many must be a positive number (default 1).');
      return;
    }
    const lines = components
      .map((row) => {
        const qtyRaw = row.quantityValue.trim();
        return {
          name: row.name.trim(),
          quantityValue: qtyRaw ? Number(qtyRaw) : null,
          quantityUnit: row.quantityUnit.trim(),
          notes: row.notes.trim(),
          catalogItemId: row.catalogItemId,
          lotId: row.lotId || null,
        };
      })
      .filter((row) => row.name);
    if (!lines.length) {
      setError('Add at least one component.');
      return;
    }
    if (lines.some((row) => row.quantityValue !== null && !Number.isFinite(row.quantityValue))) {
      setError('Component volumes must be numbers (or blank).');
      return;
    }
    const zeroQty = lines.find((row) => row.quantityValue !== null && row.quantityValue <= 0);
    if (zeroQty) {
      setError(
        `Cannot deduct ${zeroQty.name}. Enter a quantity greater than 0. Usage was not recorded.`,
      );
      return;
    }
    const missingBottle = lines.find(
      (row) =>
        isDistilledWaterChoice(distilledWaterStock, row.catalogItemId, row.name) &&
        row.quantityValue !== null &&
        row.quantityValue > 0 &&
        !row.lotId,
    );
    if (missingBottle) {
      setError('Select which distilled water bottle was used.');
      return;
    }
    try {
      const result = await submitUsage({
        token,
        body: {
          employeeId,
          activityId,
          recipeId: isGel ? null : recipeId,
          outputQty: !isNx && !isGel && outputQty.trim() ? Number(outputQty) : null,
          quantityMultiplier: isNx ? multiplier : 1,
          gelPercent: isGel ? selectedGelPercent : null,
          gelVolumeMl: isGel ? selectedGelVolume : null,
          components: lines,
        },
      }).unwrap();
      const deducted = result.data.components.filter((line) => line.qtyDeducted != null).length;
      const missed = result.data.components.filter(
        (line) => line.quantityValue != null && line.quantityValue > 0 && line.qtyDeducted == null,
      );
      if (missed.length) {
        setError(
          `The run was saved, but stock was not deducted for ${missed.map((line) => line.name).join(', ')}. Tell Inventory Manager before submitting this run again.`,
        );
        return;
      }
      setSuccess(
        `Recorded ${result.data.activityName} · ${result.data.recipeName}${
          isNx ? ` · ${multiplier}X` : ''
        } for ${result.data.employeeName} (${result.data.employeeCode}) and deducted ${deducted} component(s) from Inside lab.${
          result.data.outputLotCode ? ` New lot ${result.data.outputLotCode}.` : ''
        }`,
      );
      setRecipeId('');
      setComponents([]);
      setHowMany('1');
      setGelPercent('');
      setGelVolumeMl('');
      onDone();
    } catch (cause) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setError(
          'You are offline. Connect to the network before submitting — usage was not recorded.',
        );
        return;
      }
      setError(apiErrorMessage(cause, 'Unable to submit lab usage.'));
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md bg-background px-4 py-8">
      <OfflineBanner online={online} />
      <p className="text-xs uppercase tracking-[0.2em] text-meta">Lab inventory</p>
      <h1 className="mt-2 text-xl font-medium">{card.name}</h1>
      <p className="mt-1 text-sm text-muted">{card.message}</p>

      {!card.activities.length ? (
        <p className="mt-6 text-sm text-muted">
          No work types yet. Ask Inventory Manager to add them under Lab recipes.
        </p>
      ) : (
        <div className="mt-8 space-y-5">
          <div>
            <Label htmlFor="lab-employee">Employee</Label>
            <InventoryEmployeeSelect
              id="lab-employee"
              employees={card.employees}
              value={employeeId}
              onChange={setEmployeeId}
              emptyLabel="Select name (ID)"
            />
          </div>

          <div>
            <Label htmlFor="lab-activity">What are you doing?</Label>
            <InventorySearchSelect
              id="lab-activity"
              label="Work type"
              value={activityId}
              onChange={setActivityId}
              emptyLabel="Select work type"
              searchPlaceholder="Search work type…"
              options={[
                { value: MANUAL_WORK_TYPE_VALUE, label: 'Manual' },
                ...card.activities.map((activity) => ({
                  value: activity.id,
                  label: activity.name,
                  searchTerms: [activity.description],
                })),
              ]}
            />
          </div>

          {activityId && !isManual && allowsKit ? (
            <div>
              <Label htmlFor="lab-using-kit">Using a kit?</Label>
              <select
                id="lab-using-kit"
                className={SELECT_CLASS}
                value={usingKit}
                onChange={(event) => {
                  const next =
                    event.target.value === 'yes' || event.target.value === 'no'
                      ? event.target.value
                      : '';
                  setUsingKit(next);
                  setKitLotId('');
                }}
              >
                <option value="">Select</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
          ) : null}

          {activityId && !isManual && allowsKit && usingKit === 'yes' ? (
            <div className="space-y-4 rounded border border-border p-3">
              <p className="text-sm font-medium">Kit</p>
              <p className="text-xs text-muted">
                Choose the kit and the reactions used. Stock deducts those reactions from the
                selected kit.
              </p>
              <div>
                <Label htmlFor="lab-kit">Kit</Label>
                <InventorySearchSelect
                  id="lab-kit"
                  label="Kit"
                  value={kitLotId}
                  onChange={setKitLotId}
                  disabled={loadingKits}
                  emptyLabel={loadingKits ? 'Loading…' : 'Select kit'}
                  searchPlaceholder="Search Lab ID, kit, lot…"
                  notFoundLabel="Not found? Add item"
                  onNotFound={() => setAddRole('kit')}
                  options={insideKits.map((kit) => ({
                    value: kit.lotId,
                    label: `${kit.name} · ${kit.labId} · ${kit.reactionsRemaining} reactions left`,
                    searchTerms: [
                      kit.labId,
                      kit.manufacturerLot,
                      kit.batchNumber,
                      kit.catalogNumber,
                    ],
                  }))}
                />
                {!loadingKits && insideKits.length === 0 ? (
                  <p className="mt-1 text-xs text-muted">
                    No Inside lab kit has reactions recorded yet. Transfer the kit Inside lab and
                    record its reactions.
                  </p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="lab-kit-reactions">Number of reactions</Label>
                <Input
                  id="lab-kit-reactions"
                  type="number"
                  min={0.0001}
                  step="any"
                  value={kitReactions}
                  onChange={(event) => setKitReactions(event.target.value)}
                />
              </div>
              {selectedKit ? (
                <div className="text-xs text-muted">
                  <p>
                    Lot {displayManufacturerLot(selectedKit.manufacturerLot)}
                    {selectedKit.batchNumber ? ` · Batch ${selectedKit.batchNumber}` : ''}
                    {selectedKit.catalogNumber ? ` · Catalogue ${selectedKit.catalogNumber}` : ''}
                  </p>
                  {selectedKit.components.length ? (
                    <ul className="mt-2 space-y-1">
                      {selectedKit.components.map((component) => (
                        <li key={`${component.name}-${component.mkuId}-${component.lotNumber}`}>
                          {component.name}
                          {component.mkuId ? ` · MKU ${component.mkuId}` : ''}
                          {component.refId ? ` · REF ${component.refId}` : ''}
                          {component.catalogueId ? ` · Cat ${component.catalogueId}` : ''}
                          {component.lotNumber ? ` · Lot ${component.lotNumber}` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {isManual ? (
            <div className="space-y-4 rounded border border-border p-3">
              <p className="text-sm font-medium">Work type : Manual</p>
              <p className="text-xs text-muted">
                First-time R&amp;D protocol. Save &amp; submit creates a new work type you can pick
                next time (with Nx).
              </p>
              <div>
                <Label htmlFor="lab-protocol-name">Name of the protocol</Label>
                <Input
                  id="lab-protocol-name"
                  value={protocolName}
                  onChange={(event) => setProtocolName(event.target.value)}
                  placeholder="e.g. Pilot assay A"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-3">
                {manualComponents.map((row, index) => (
                  <div key={row.key} className="space-y-2 rounded border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-muted">Component {index + 1}</p>
                      {manualComponents.length > 1 ? (
                        <button
                          type="button"
                          className="text-xs underline-offset-2 hover:underline"
                          onClick={() =>
                            setManualComponents((current) =>
                              current.filter((item) => item.key !== row.key),
                            )
                          }
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                    <InventoryCatalogItemPicker
                      id={`manual-component-${row.key}`}
                      label="Component"
                      value={row.catalogItemId}
                      catalogItems={labCatalogItems}
                      emptyLabel={loadingLabCatalog ? 'Loading…' : 'Select catalog item'}
                      disabled={loadingLabCatalog}
                      notFoundLabel="Not found? Add item"
                      onNotFound={() => {
                        setAddManualKey(row.key);
                        setAddRole('catalog');
                      }}
                      onChange={(catalogItemId) =>
                        setManualComponents((current) =>
                          current.map((item) =>
                            item.key === row.key ? { ...item, catalogItemId, lotId: '' } : item,
                          ),
                        )
                      }
                    />
                    {isDistilledWaterChoice(
                      distilledWaterStock,
                      row.catalogItemId,
                      labCatalogItems.find((item) => item.id === row.catalogItemId)?.name,
                    ) ? (
                      <DistilledWaterBottleSelect
                        id={`manual-dw-${row.key}`}
                        stock={distilledWaterStock}
                        value={row.lotId}
                        loading={loadingDistilledWaterStock}
                        loadError={distilledWaterStockError}
                        onChange={(lotId) =>
                          setManualComponents((current) =>
                            current.map((item) =>
                              item.key === row.key ? { ...item, lotId } : item,
                            ),
                          )
                        }
                      />
                    ) : null}
                    <div className="grid grid-cols-[1fr_5.5rem] gap-2">
                      <div>
                        <Label htmlFor={`manual-qty-${row.key}`}>Volume</Label>
                        <Input
                          id={`manual-qty-${row.key}`}
                          type="number"
                          min={0.0001}
                          step="any"
                          value={row.quantityValue}
                          onChange={(event) =>
                            setManualComponents((current) =>
                              current.map((item) =>
                                item.key === row.key
                                  ? { ...item, quantityValue: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`manual-unit-${row.key}`}>Unit</Label>
                        <select
                          id={`manual-unit-${row.key}`}
                          className={SELECT_CLASS}
                          value={row.quantityUnit}
                          onChange={(event) =>
                            setManualComponents((current) =>
                              current.map((item) =>
                                item.key === row.key
                                  ? {
                                      ...item,
                                      quantityUnit: event.target.value as ManualProtocolUnit,
                                    }
                                  : item,
                              ),
                            )
                          }
                        >
                          {MANUAL_PROTOCOL_UNITS.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="text-sm underline-offset-2 hover:underline"
                  onClick={() =>
                    setManualComponents((current) => [...current, emptyManualComponent()])
                  }
                >
                  + Add component
                </button>
              </div>
            </div>
          ) : null}

          {isPcr && kitChoice === 'no' ? (
            <div className="space-y-4 rounded border border-border p-3">
              <p className="text-sm font-medium">Work type : PCR reaction</p>
              <p className="text-xs text-muted">
                Choose your name first. Master mix vials allotted to you are listed for that
                employee. Then choose NFW or DEPC, primers, and DNA. If a primer was used, choose
                singleplex or multiplex. For multiplex, choose how many targets, then select those
                targets from Target 1 to Target 20, IC 225bp, and IC 100bp. Enter the volume used per
                reaction. Stock deducts from the selected vials (volume × Nx).
              </p>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={pcrTestingEnabled}
                  onChange={(event) => {
                    const enabled = event.target.checked;
                    setPcrTestingEnabled(enabled);
                    if (!enabled) {
                      setPcrTestingTypeId('');
                    }
                  }}
                />
                Testing
              </label>

              {pcrTestingEnabled ? (
                <div>
                  <Label htmlFor="lab-pcr-testing-type">Testing type</Label>
                  <InventorySearchSelect
                    id="lab-pcr-testing-type"
                    label="Testing type"
                    value={pcrTestingTypeId}
                    onChange={setPcrTestingTypeId}
                    disabled={loadingPcrTests}
                    emptyLabel={loadingPcrTests ? 'Loading…' : 'Select testing type'}
                    searchPlaceholder="Search testing type or component…"
                    options={pcrTestingTypes.map((row) => ({
                      value: row.id,
                      name: row.name,
                      label: `${row.name}${
                        row.totalVolumeValue != null
                          ? ` (Total vol: ${row.totalVolumeValue} ${row.totalVolumeUnit || 'ul'})`
                          : ''
                      }`,
                      searchTerms: (row.components ?? []).map((component) => component.name),
                    }))}
                  />
                </div>
              ) : null}

              <div>
                <Label htmlFor="lab-pcr-reactions">Number of reactions (Nx)</Label>
                <Input
                  id="lab-pcr-reactions"
                  type="number"
                  min={0.0001}
                  step="any"
                  value={howMany}
                  onChange={(event) => setHowMany(event.target.value)}
                  placeholder="1"
                />
              </div>
              <div>
                <Label htmlFor="lab-pcr-master-item">Master mix item</Label>
                <InventorySearchSelect
                  id="lab-pcr-master-item"
                  label="Master mix item"
                  value={masterMixCatalogItemId}
                  onChange={(value) => {
                    setMasterMixCatalogItemId(value);
                    setMasterMixLotId('');
                  }}
                  disabled={loadingPcrStock}
                  emptyLabel={loadingPcrStock ? 'Loading…' : 'Select master mix item'}
                  searchPlaceholder="Search master mix or polymerase…"
                  options={masterMixItems.map((item) => ({
                    value: item.id,
                    name: item.name,
                    label: `${item.name} · ${item.vials.length} vial(s)`,
                    searchTerms: [item.name],
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="lab-pcr-master-vial">Master mix vial</Label>
                <InventorySearchSelect
                  id="lab-pcr-master-vial"
                  label="Master mix vial"
                  value={masterMixLotId}
                  onChange={(value) => {
                    setMasterMixLotId(value);
                    const vial = masterMixVials.find((row) => row.lotId === value);
                    if (vial) setMasterMixCatalogItemId(vial.catalogItemId);
                  }}
                  disabled={loadingPcrStock || !masterMixCatalogItemId}
                  emptyLabel={
                    loadingPcrStock
                      ? 'Loading…'
                      : masterMixVials.length
                        ? 'Select Lab ID, lot, and vial'
                        : employeeId
                          ? 'No master mix vial allotted to you'
                          : 'Select your name first'
                  }
                  searchPlaceholder="Search Lab ID, lot, or vial…"
                  notFoundLabel="Not found? Add master mix"
                  onNotFound={() => setAddRole('master_mix')}
                  options={masterMixVials.map((vial) => ({
                    value: vial.lotId,
                    name: vial.catalogItemName,
                    label: isMasterMixLotName(vial.catalogItemName)
                      ? `${vial.catalogItemName} · Lot ${vial.manufacturerLot} · Vial ${vial.lotSeq} · ${vial.remainingQty} ${vial.unit}`
                      : `${vial.catalogItemName} · ${formatInventoryVialLabel(vial)} · ${vial.remainingQty} ${vial.unit}`,
                    searchTerms: [
                      vial.labId,
                      vial.manufacturerLot,
                      String(vial.lotSeq),
                      vial.catalogItemName,
                    ],
                  }))}
                />
              </div>
              <div className="grid grid-cols-[1fr_5.5rem] gap-2">
                <div>
                  <Label htmlFor="lab-pcr-mm-vol">Master mix volume / reaction</Label>
                  <Input
                    id="lab-pcr-mm-vol"
                    type="number"
                    min={0.0001}
                    step="any"
                    value={masterMixVolume}
                    onChange={(event) => setMasterMixVolume(event.target.value)}
                    placeholder="10"
                  />
                </div>
                <div>
                  <Label htmlFor="lab-pcr-mm-unit">Unit</Label>
                  <select
                    id="lab-pcr-mm-unit"
                    className={SELECT_CLASS}
                    value={masterMixUnit}
                    onChange={(event) => setMasterMixUnit(event.target.value as ManualProtocolUnit)}
                  >
                    {MANUAL_PROTOCOL_UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="lab-pcr-nfw-used">NFW or DEPC used?</Label>
                <select
                  id="lab-pcr-nfw-used"
                  className={SELECT_CLASS}
                  value={nfwUsed}
                  onChange={(event) => {
                    const value =
                      event.target.value === 'yes' || event.target.value === 'no'
                        ? event.target.value
                        : '';
                    setNfwUsed(value);
                    if (value !== 'yes') setNfwLotId('');
                  }}
                >
                  <option value="">Select</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
              {nfwUsed === 'yes' ? (
                <div className="space-y-3 rounded border border-border p-3">
                  <div>
                    <Label htmlFor="lab-pcr-nfw-kind">Water</Label>
                    <select
                      id="lab-pcr-nfw-kind"
                      className={SELECT_CLASS}
                      value={nfwKind}
                      onChange={(event) => {
                        setNfwKind(event.target.value === 'depc' ? 'depc' : 'nfw');
                        setNfwLotId('');
                      }}
                    >
                      <option value="nfw">NFW</option>
                      <option value="depc">DEPC</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="lab-pcr-nfw-vial">
                      {nfwKind === 'depc' ? 'DEPC vial' : 'NFW vial'}
                    </Label>
                    <InventorySearchSelect
                      id="lab-pcr-nfw-vial"
                      label={nfwKind === 'depc' ? 'DEPC vial' : 'NFW vial'}
                      value={nfwLotId}
                      onChange={setNfwLotId}
                      disabled={loadingPcrStock}
                      emptyLabel={loadingPcrStock ? 'Loading…' : 'Select vial'}
                      searchPlaceholder="Search Lab ID, lot, or vial…"
                      notFoundLabel="Not found? Add item"
                      onNotFound={() => setAddRole(nfwKind === 'depc' ? 'depc' : 'nfw')}
                      options={pcrVialOptions(waterItems)}
                    />
                  </div>
                  <div className="grid grid-cols-[1fr_5.5rem] gap-2">
                    <div>
                      <Label htmlFor="lab-pcr-nfw-vol">Volume / reaction</Label>
                      <Input
                        id="lab-pcr-nfw-vol"
                        type="number"
                        min={0.0001}
                        step="any"
                        value={nfwVolume}
                        onChange={(event) => setNfwVolume(event.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="lab-pcr-nfw-unit">Unit</Label>
                      <select
                        id="lab-pcr-nfw-unit"
                        className={SELECT_CLASS}
                        value={nfwUnit}
                        onChange={(event) => setNfwUnit(event.target.value as ManualProtocolUnit)}
                      >
                        {MANUAL_PROTOCOL_UNITS.map((unit) => (
                          <option key={unit} value={unit}>
                            {unit}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ) : null}

              <div>
                <Label htmlFor="lab-pcr-primer-used">Primer used?</Label>
                <select
                  id="lab-pcr-primer-used"
                  className={SELECT_CLASS}
                  value={primerUsed}
                  onChange={(event) => {
                    const value =
                      event.target.value === 'yes' || event.target.value === 'no'
                        ? event.target.value
                        : '';
                    setPrimerUsed(value);
                    setPrimerAssay('');
                    setPrimerTargetCount('');
                    setPrimerTargets([]);
                    setPrimerRows([emptyPrimerRow()]);
                  }}
                >
                  <option value="">Select</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
              {primerUsed === 'yes' ? (
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="lab-pcr-primer-assay">Singleplex or multiplex</Label>
                    <select
                      id="lab-pcr-primer-assay"
                      className={SELECT_CLASS}
                      value={primerAssay}
                      onChange={(event) => {
                        const value =
                          event.target.value === 'singleplex' || event.target.value === 'multiplex'
                            ? event.target.value
                            : '';
                        setPrimerAssay(value);
                        if (value === 'singleplex') {
                          setPrimerTargetCount('1');
                          setPrimerTargets([]);
                          setPrimerRows([
                            {
                              ...(primerRows[0] ?? emptyPrimerRow()),
                              target: '',
                            },
                          ]);
                        } else if (value === 'multiplex') {
                          setPrimerTargetCount('');
                          setPrimerTargets([]);
                          setPrimerRows([]);
                        } else {
                          setPrimerTargetCount('');
                          setPrimerTargets([]);
                          setPrimerRows([emptyPrimerRow()]);
                        }
                      }}
                    >
                      <option value="">Select</option>
                      <option value="singleplex">Singleplex</option>
                      <option value="multiplex">Multiplex</option>
                    </select>
                  </div>
                  {primerAssay === 'multiplex' ? (
                    <div>
                      <Label htmlFor="lab-pcr-primer-targets">How many targets</Label>
                      <select
                        id="lab-pcr-primer-targets"
                        className={SELECT_CLASS}
                        value={primerTargetCount}
                        onChange={(event) => {
                          setPrimerTargetCount(event.target.value);
                          setPrimerTargets([]);
                          setPrimerRows([]);
                        }}
                      >
                        <option value="">Select</option>
                        {Array.from(
                          { length: PCR_MULTIPLEX_MAX_TARGETS - PCR_MULTIPLEX_MIN_TARGETS + 1 },
                          (_, index) => PCR_MULTIPLEX_MIN_TARGETS + index,
                        ).map((count) => (
                          <option key={count} value={String(count)}>
                            {count}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                  {primerAssay === 'multiplex' && primerTargetCount !== '' ? (
                    <fieldset className="space-y-2 rounded border border-border p-3">
                      <legend className="px-1 text-sm font-medium">Select targets</legend>
                      <p className="text-xs text-muted">
                        Select exactly {primerTargetCount} from Target 1 to Target 20, IC 225bp, and
                        IC 100bp. Selected {primerTargets.length} of {primerTargetCount}.
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {PCR_MULTIPLEX_TARGETS.map((target) => {
                          const checked = primerTargets.includes(target);
                          const limitReached =
                            !checked && primerTargets.length >= Number(primerTargetCount);
                          return (
                            <label key={target} className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={limitReached}
                                onChange={(event) => {
                                  const nextTargets = orderedPrimerTargets(
                                    event.target.checked
                                      ? [...primerTargets, target]
                                      : primerTargets.filter((item) => item !== target),
                                  );
                                  setPrimerTargets(nextTargets);
                                  setPrimerRows((current) =>
                                    primerRowsForTargets(current, nextTargets),
                                  );
                                }}
                              />
                              {target}
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  ) : null}
                  {primerAssay === 'singleplex' ||
                  (primerAssay === 'multiplex' && primerRows.length > 0) ? (
                    primerRows.map((row) => (
                    <div key={row.key} className="space-y-2 rounded border border-border p-3">
                      <p className="text-xs text-muted">
                        {primerAssay === 'multiplex' ? row.target : 'Primer'}
                      </p>
                      <InventorySearchSelect
                        id={`lab-pcr-primer-${row.key}`}
                        label={
                          primerAssay === 'multiplex' ? `${row.target} primer` : 'Primer'
                        }
                        value={row.lotId}
                        onChange={(value) =>
                          setPrimerRows((current) =>
                            current.map((item) =>
                              item.key === row.key ? { ...item, lotId: value } : item,
                            ),
                          )
                        }
                        disabled={loadingPcrStock}
                        emptyLabel={loadingPcrStock ? 'Loading…' : 'Select primer vial'}
                        searchPlaceholder="Search primer, Lab ID, lot, or vial…"
                        notFoundLabel="Not found? Add item"
                        onNotFound={() => {
                          setAddPrimerKey(row.key);
                          setAddRole('primer');
                        }}
                        options={pcrVialOptions(pcrStock?.primerItems ?? [])}
                      />
                      <div className="grid grid-cols-[1fr_5.5rem] gap-2">
                        <Input
                          type="number"
                          min={0.0001}
                          step="any"
                          value={row.quantityValue}
                          onChange={(event) => {
                            const nextVol = event.target.value;
                            setPrimerRows((current) =>
                              current.map((item) =>
                                item.key === row.key ? { ...item, quantityValue: nextVol } : item,
                              ),
                            );
                          }}
                          placeholder="Vol / reaction"
                        />
                        <select
                          className={SELECT_CLASS}
                          value={row.quantityUnit}
                          onChange={(event) => {
                            const nextUnit = event.target.value as ManualProtocolUnit;
                            setPrimerRows((current) =>
                              current.map((item) =>
                                item.key === row.key ? { ...item, quantityUnit: nextUnit } : item,
                              ),
                            );
                          }}
                        >
                          {MANUAL_PROTOCOL_UNITS.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    ))
                  ) : null}
                </div>
              ) : null}

              <div>
                <Label htmlFor="lab-pcr-dna-source">DNA template</Label>
                <select
                  id="lab-pcr-dna-source"
                  className={SELECT_CLASS}
                  value={dnaSource}
                  onChange={(event) => {
                    const value =
                      event.target.value === 'inventory' || event.target.value === 'manual'
                        ? event.target.value
                        : '';
                    setDnaSource(value);
                    setDnaLotId('');
                  }}
                >
                  <option value="">Select</option>
                  <option value="inventory">Inventory DNA</option>
                  <option value="manual">Manually extracted DNA</option>
                </select>
              </div>
              {dnaSource === 'inventory' ? (
                <div>
                  <Label htmlFor="lab-pcr-dna-vial">DNA vial</Label>
                  <InventorySearchSelect
                    id="lab-pcr-dna-vial"
                    label="DNA vial"
                    value={dnaLotId}
                    onChange={setDnaLotId}
                    disabled={loadingPcrStock}
                    emptyLabel={loadingPcrStock ? 'Loading…' : 'Select DNA vial'}
                    searchPlaceholder="Search DNA, Lab ID, lot, or vial…"
                    notFoundLabel="Not found? Add item"
                    onNotFound={() => setAddRole('dna')}
                    options={pcrVialOptions(pcrStock?.dnaItems ?? [])}
                  />
                </div>
              ) : null}
              {dnaSource === 'manual' ? (
                <div>
                  <Label htmlFor="lab-pcr-dna-sample">Sample name</Label>
                  <Input
                    id="lab-pcr-dna-sample"
                    value={dnaSampleName}
                    onChange={(event) => setDnaSampleName(event.target.value)}
                    placeholder="Manually extracted DNA"
                  />
                </div>
              ) : null}
              {dnaSource ? (
                <div className="grid grid-cols-[1fr_5.5rem] gap-2">
                  <div>
                    <Label htmlFor="lab-pcr-dna-vol">DNA volume / reaction</Label>
                    <Input
                      id="lab-pcr-dna-vol"
                      type="number"
                      min={0.0001}
                      step="any"
                      value={dnaVolume}
                      onChange={(event) => setDnaVolume(event.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="lab-pcr-dna-unit">Unit</Label>
                    <select
                      id="lab-pcr-dna-unit"
                      className={SELECT_CLASS}
                      value={dnaUnit}
                      onChange={(event) => setDnaUnit(event.target.value as ManualProtocolUnit)}
                    >
                      {MANUAL_PROTOCOL_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {activityId && !isManual && kitChoice === 'no' && !isPcr && isGel ? (
            <>
              <div>
                <Label htmlFor="lab-gel-percent">Agarose %</Label>
                <InventorySearchSelect
                  id="lab-gel-percent"
                  label="Agarose %"
                  value={gelPercent}
                  onChange={setGelPercent}
                  disabled={loadingGel}
                  emptyLabel={loadingGel ? 'Loading…' : 'Select percentage'}
                  searchPlaceholder="Search percentage…"
                  options={(gelChart?.percentages ?? []).map((percent) => ({
                    value: String(percent),
                    label: formatGelPercentLabel(percent),
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="lab-gel-volume">Volume</Label>
                <InventorySearchSelect
                  id="lab-gel-volume"
                  label="Volume"
                  value={gelVolumeMl}
                  onChange={setGelVolumeMl}
                  disabled={loadingGel}
                  emptyLabel={loadingGel ? 'Loading…' : 'Select volume'}
                  searchPlaceholder="Search volume…"
                  options={(gelChart?.volumesMl ?? []).map((volume) => ({
                    value: String(volume),
                    label: `${volume} mL`,
                  }))}
                />
              </div>
            </>
          ) : null}

          {activityId && !isManual && kitChoice === 'no' && !isPcr && !isGel ? (
            <div>
              <Label htmlFor="lab-recipe">{isMethod ? 'Method' : 'Recipe / type'}</Label>
              <InventorySearchSelect
                id="lab-recipe"
                label={isMethod ? 'Method' : 'Recipe / type'}
                value={recipeId}
                onChange={setRecipeId}
                disabled={loadingRecipes}
                emptyLabel={
                  loadingRecipes ? 'Loading…' : isMethod ? 'Select method' : 'Select recipe'
                }
                searchPlaceholder="Search recipe, method, or ingredient…"
                options={recipes.map((recipe) => recipeSearchOption(recipe, !isMethod))}
              />
            </div>
          ) : null}

          {selectedRecipe && !isManual && !isPcr && !isGel ? (
            <>
              {selectedRecipe.sopFileId ? (
                <div className="flex items-center justify-between gap-3 rounded border border-border px-3 py-2">
                  <div>
                    <p className="text-sm font-medium">SOP</p>
                    <p className="text-xs text-muted">
                      {selectedRecipe.sopTitle || 'Linked procedure'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loadingSop || !online}
                    onClick={() => {
                      const previewWindow = reservePdfPreviewWindow();
                      if (!previewWindow) {
                        setError('Allow pop-ups to preview this SOP.');
                        return;
                      }
                      void (async () => {
                        setError(null);
                        try {
                          const result = await fetchSop({
                            token,
                            recipeId: selectedRecipe.id,
                          }).unwrap();
                          const previewUrl = createPdfPreviewUrl(result.data.contentBase64);
                          showPdfPreview(previewWindow, previewUrl);
                          revokePdfPreviewUrl(previewUrl);
                        } catch (cause) {
                          previewWindow.close();
                          setError(apiErrorMessage(cause, 'Unable to open SOP preview.'));
                        }
                      })();
                    }}
                  >
                    {loadingSop ? 'Opening…' : 'Preview'}
                  </Button>
                </div>
              ) : null}

              {isNx ? (
                <div>
                  <Label htmlFor="lab-how-many">How many (Nx)</Label>
                  <Input
                    id="lab-how-many"
                    type="number"
                    min={0.0001}
                    step="any"
                    value={howMany}
                    onChange={(event) => setHowMany(event.target.value)}
                    placeholder="1"
                  />
                  <p className="mt-1 text-xs text-muted">
                    Default 1. Enter 2 if you ran this method twice (logged as 2X).
                  </p>
                </div>
              ) : null}

              {!isNx && selectedRecipe.finalVolumeValue != null ? (
                <div>
                  <Label htmlFor="lab-output-qty">
                    {selectedRecipe.createsOutputLot ? 'Output qty' : 'Prepared volume'} (
                    {selectedRecipe.finalVolumeUnit ||
                      selectedRecipe.outputCatalogItemName ||
                      'units'}
                    )
                  </Label>
                  <Input
                    id="lab-output-qty"
                    type="number"
                    min={0.0001}
                    step="any"
                    value={outputQty}
                    onChange={(event) => setOutputQty(event.target.value)}
                  />
                  <p className="mt-1 text-xs text-muted">
                    Component amounts follow this volume. Edit a line when this prep differs.
                  </p>
                </div>
              ) : null}
            </>
          ) : null}

          {!isManual && !isPcr && ((selectedRecipe && !isGel) || (isGel && gelSelectionOk)) ? (
            <div className="space-y-3">
              <Label>
                {isGel
                  ? 'Components (from chart)'
                  : isMethod
                    ? 'Components (from method)'
                    : 'Components (editable)'}
              </Label>
              {isNx || isGel ? (
                <p className="text-xs text-muted">
                  {isGel
                    ? 'Amounts come from the agarose chart. Edit a value when this run differs.'
                    : 'Volumes default from the method × How many (Nx). Edit a volume when this run differs.'}
                </p>
              ) : null}
              {components.map((component, index) => (
                <div key={component.key} className="space-y-2 rounded border border-border p-3">
                  {isNx || isGel ? (
                    <>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step="any"
                          className="w-[5.5rem] shrink-0"
                          value={component.quantityValue}
                          onChange={(event) =>
                            setComponents((current) =>
                              current.map((row) =>
                                row.key === component.key
                                  ? { ...row, quantityValue: event.target.value }
                                  : row,
                              ),
                            )
                          }
                          placeholder="Vol"
                          aria-label={`${component.name || `Component ${index + 1}`} volume`}
                        />
                        <span className="w-8 shrink-0 text-xs text-muted">
                          {component.quantityUnit || '—'}
                        </span>
                        <p className="min-w-0 flex-1 text-sm font-medium">
                          {component.name || `Component ${index + 1}`}
                        </p>
                      </div>
                      {component.notes ? (
                        <p className="text-xs text-muted">{component.notes}</p>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-medium">
                        {component.name || `Component ${index + 1}`}
                      </p>
                      <div className="grid grid-cols-[1fr_5rem] gap-2">
                        <Input
                          type="number"
                          step="any"
                          value={component.quantityValue}
                          onChange={(event) =>
                            setComponents((current) =>
                              current.map((row) =>
                                row.key === component.key
                                  ? { ...row, quantityValue: event.target.value }
                                  : row,
                              ),
                            )
                          }
                          placeholder="Qty"
                        />
                        <Input
                          value={component.quantityUnit}
                          onChange={(event) =>
                            setComponents((current) =>
                              current.map((row) =>
                                row.key === component.key
                                  ? { ...row, quantityUnit: event.target.value }
                                  : row,
                              ),
                            )
                          }
                          placeholder="Unit"
                        />
                      </div>
                      {component.notes ? (
                        <p className="text-xs text-muted">{component.notes}</p>
                      ) : null}
                    </>
                  )}
                  {isDistilledWaterChoice(
                    distilledWaterStock,
                    component.catalogItemId,
                    component.name,
                  ) ? (
                    <DistilledWaterBottleSelect
                      id={`lab-dw-${component.key}`}
                      stock={distilledWaterStock}
                      value={component.lotId}
                      loading={loadingDistilledWaterStock}
                      loadError={distilledWaterStockError}
                      onChange={(lotId) =>
                        setComponents((current) =>
                          current.map((row) =>
                            row.key === component.key ? { ...row, lotId } : row,
                          ),
                        )
                      }
                    />
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {error ? <StatusMessage tone="danger">{error}</StatusMessage> : null}
          {warning ? <StatusMessage tone="warning">{warning}</StatusMessage> : null}
          {success ? <StatusMessage tone="success">{success}</StatusMessage> : null}

          <Button
            type="button"
            className="w-full"
            disabled={
              submitting ||
              submittingManual ||
              !online ||
              (isManual
                ? !protocolName.trim() || !manualComponents.length
                : allowsKit && usingKit !== 'yes' && usingKit !== 'no'
                  ? true
                  : allowsKit && usingKit === 'yes'
                    ? !kitLotId || !Number.isFinite(kitReactionsNumber) || kitReactionsNumber <= 0
                    : isPcr
                      ? !masterMixCatalogItemId ||
                        !masterMixLotId ||
                        !multiplierOk ||
                        (pcrTestingEnabled && !pcrTestingTypeId)
                      : isGel
                        ? !gelSelectionOk
                        : !recipeId)
            }
            onClick={() => void onSubmit()}
          >
            {submitting || submittingManual
              ? isManual
                ? 'Saving…'
                : 'Submitting…'
              : isManual
                ? 'Save & submit'
                : 'Submit'}
          </Button>
          <p className="text-xs text-muted">
            {!activityId
              ? 'Submit records the run and deducts Inside lab stock. If stock cannot be deducted, the run is not recorded.'
              : isManual
                ? 'Save and submit records this run and deducts matched Inside lab stock. If a deduction fails, the run is not recorded.'
                : allowsKit && usingKit === 'yes'
                  ? 'Submit records this kit use and deducts the reactions from the selected Inside lab kit. If the kit cannot be deducted, the run is not recorded.'
                  : isPcr
                    ? 'Submit records this PCR run and deducts the selected vials. If a vial cannot be deducted, the run is not recorded. Manually extracted DNA is logged without a stock deduction.'
                    : isGel
                      ? 'Submit records this gel and deducts agarose, 1X TAE, and EtBr stock. If any of those cannot be deducted, the run is not recorded.'
                      : isMethod
                        ? 'Submit records this method run and deducts the component stock. If any component with a quantity cannot be deducted, the run is not recorded.'
                        : 'Submit records this prep and deducts the component stock. Prepared volume scales the amounts. If any component with a quantity cannot be deducted, the run is not recorded.'}
          </p>
          <p className="text-xs text-muted">
            <Link href="/scan" className="underline-offset-2 hover:underline">
              Scan another label with camera
            </Link>
          </p>
        </div>
      )}
      {addRole ? (
        <InventoryPublicAddItemDialog
          token={token}
          role={addRole}
          employeeId={employeeId}
          employees={card.employees}
          activityName={selectedActivity?.name}
          usageMode={selectedActivity?.usageMode}
          open
          onClose={() => {
            setAddRole(null);
            setAddManualKey(null);
            setAddPrimerKey(null);
          }}
          onAdded={(result) => {
            if (addRole === 'kit' && result.lotId) {
              setKitLotId(result.lotId);
              void refetchKits();
            } else if (addRole === 'catalog' && addManualKey) {
              setManualComponents((current) =>
                current.map((item) =>
                  item.key === addManualKey
                    ? { ...item, catalogItemId: result.catalogItemId }
                    : item,
                ),
              );
              void refetchLabCatalog();
            } else if (addRole === 'master_mix' && result.lotId) {
              setMasterMixLotId(result.lotId);
              setMasterMixCatalogItemId(result.catalogItemId);
              void refetchPcrStock();
            } else if ((addRole === 'nfw' || addRole === 'depc') && result.lotId) {
              setNfwLotId(result.lotId);
              void refetchPcrStock();
            } else if (addRole === 'primer' && result.lotId && addPrimerKey) {
              setPrimerRows((current) =>
                current.map((item) =>
                  item.key === addPrimerKey ? { ...item, lotId: result.lotId! } : item,
                ),
              );
              void refetchPcrStock();
            } else if (addRole === 'dna' && result.lotId) {
              setDnaLotId(result.lotId);
              void refetchPcrStock();
            }
            onDone();
          }}
        />
      ) : null}
    </main>
  );
}
