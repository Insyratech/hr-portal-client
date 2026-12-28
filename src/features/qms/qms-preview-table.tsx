'use client';

import { useState, type ReactNode } from 'react';
import { DataTable, type DataTableProps } from '@/components/dashboard/data-table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

const PREVIEW_LIMIT = 5;

export function QmsPreviewTable<T extends { id: string }>({
  title,
  dialogToolbar,
  ...table
}: DataTableProps<T> & {
  title: string;
  dialogToolbar?: ReactNode;
}) {
  const [showAll, setShowAll] = useState(false);
  const total = table.rows.length;

  return (
    <>
      <DataTable {...table} rows={table.rows.slice(0, PREVIEW_LIMIT)} />
      {!table.loading && total > PREVIEW_LIMIT ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
          <p className="text-sm text-muted">
            Showing {PREVIEW_LIMIT} of {total} items
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={`Show more: ${title}`}
            onClick={() => setShowAll(true)}
          >
            Show more
          </Button>
        </div>
      ) : null}

      <Dialog open={showAll} onOpenChange={setShowAll}>
        <DialogContent className="max-h-[90vh] max-w-7xl overflow-y-auto">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {total} {total === 1 ? 'item' : 'items'}
          </DialogDescription>
          {dialogToolbar ? <div className="mt-5">{dialogToolbar}</div> : null}
          <div className="mt-5 min-w-0 max-w-full">
            <DataTable {...table} />
          </div>
          <div className="mt-5 flex justify-end">
            <Button type="button" variant="outline" onClick={() => setShowAll(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
