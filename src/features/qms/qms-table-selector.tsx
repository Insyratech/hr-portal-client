'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Label } from '@/components/ui/label';

export const QMS_TABLES = [
  { id: 'forms', label: 'Forms' },
  { id: 'documents', label: 'Documents' },
  { id: 'files', label: 'File register' },
  { id: 'uploaded', label: 'Uploaded documents' },
  { id: 'master', label: 'Master register' },
] as const;

export type QmsTableId = (typeof QMS_TABLES)[number]['id'];

export function QmsTableSelector({
  selected,
  onChange,
  tables = QMS_TABLES,
}: {
  selected: QmsTableId[];
  onChange: (selected: QmsTableId[]) => void;
  tables?: ReadonlyArray<(typeof QMS_TABLES)[number]>;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selectAll = useRef<HTMLInputElement>(null);
  const allSelected = selected.length === tables.length;

  useEffect(() => {
    if (!open) return;

    function closeOutside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }

    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  useEffect(() => {
    if (selectAll.current) {
      selectAll.current.indeterminate = selected.length > 0 && !allSelected;
    }
  }, [open, selected.length, allSelected]);

  const summary = allSelected
    ? 'All tables'
    : selected.length === 0
      ? 'Select tables'
      : tables.filter((table) => selected.includes(table.id))
          .map((table) => table.label)
          .join(', ');

  return (
    <div
      ref={container}
      className="relative w-full"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) {
          setOpen(false);
        }
      }}
    >
      <Label htmlFor="qms-table-selector">Show tables</Label>
      <button
        ref={trigger}
        id="qms-table-selector"
        type="button"
        aria-expanded={open}
        aria-controls="qms-table-selector-options"
        className="flex h-10 w-full items-center justify-between gap-3 rounded border border-border bg-background px-3 text-left text-sm"
        onClick={() => setOpen((current) => !current)}
      >
        <span className="truncate">{summary}</span>
        <Icon
          name="chevron-down"
          className={open ? 'rotate-180 transition-transform' : 'transition-transform'}
        />
      </button>

      {open ? (
        <div
          id="qms-table-selector-options"
          role="group"
          aria-labelledby="qms-table-selector"
          className="absolute left-0 z-30 mt-1 w-full rounded border border-border bg-background p-1 text-sm shadow-lg"
        >
          <label className="flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2.5 font-medium hover:bg-surface">
            <input
              ref={selectAll}
              type="checkbox"
              className="h-4 w-4"
              checked={allSelected}
              onChange={(event) =>
                onChange(event.target.checked ? tables.map((table) => table.id) : [])
              }
            />
            Select all
          </label>
          {tables.map((table) => (
            <label
              key={table.id}
              className="flex cursor-pointer items-center gap-3 rounded px-3 py-2.5 hover:bg-surface"
            >
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={selected.includes(table.id)}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...selected, table.id]
                      : selected.filter((id) => id !== table.id),
                  )
                }
              />
              {table.label}
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
