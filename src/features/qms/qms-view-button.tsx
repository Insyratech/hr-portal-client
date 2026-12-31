'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { reserveQmsPreviewWindow } from '@/features/qms/view-qms-document';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';

export function QmsViewButton({
  name,
  disabled = false,
  onView,
}: {
  name: string;
  disabled?: boolean;
  onView: (preview: Window) => Promise<void>;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={disabled || busy}
      aria-label={`View ${name}`}
      onClick={(event) => {
        event.stopPropagation();
        let preview: Window;
        try {
          preview = reserveQmsPreviewWindow();
        } catch (cause) {
          toast.error(apiErrorMessage(cause, 'Unable to open the document.'));
          return;
        }
        setBusy(true);
        void onView(preview)
          .catch((cause) => {
            preview.close();
            toast.error(apiErrorMessage(cause, 'Unable to open the document.'));
          })
          .finally(() => setBusy(false));
      }}
    >
      {busy ? 'Opening…' : 'View'}
    </Button>
  );
}
