/**
 * AOU AI Campus Assistant — file purpose
 * Accessible confirmation dialog shared by destructive actions such as
 * conversation deletion.
 */

import React, { useEffect, useState } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  busyLabel?: string;
  icon?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
}

/**
 * Confirmation dialog for destructive actions such as deleting a conversation.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  busyLabel,
  icon = 'delete',
  tone = 'danger',
  onConfirm,
  onCancel,
}) => {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;
  const isPrimary = tone === 'primary';

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/65 p-page-mobile"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        className="w-full max-w-sm rounded-lg bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline shadow-lg p-gutter-xl flex flex-col gap-gutter-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-gutter-md">
          <span
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full flex-shrink-0 ${
              isPrimary
                ? 'bg-light-primary/10 dark:bg-dark-primary/10 text-light-primary dark:text-dark-primary'
                : 'bg-error/10 text-error'
            }`}
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[22px]">{icon}</span>
          </span>
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h2
              id="confirm-dialog-title"
              className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface"
            >
              {title}
            </h2>
            <p
              id="confirm-dialog-message"
              className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted"
            >
              {message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-gutter-sm">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[44px] px-gutter-lg rounded border border-light-outline dark:border-dark-outline font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => void confirm()}
            disabled={busy}
            className={`min-h-[44px] px-gutter-lg rounded font-label text-label-lg hover:opacity-90 disabled:opacity-50 ${
              isPrimary
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-error text-white'
            }`}
          >
            {busy
              ? busyLabel ?? (confirmLabel.includes('حذف') ? 'جارٍ الحذف…' : 'Working…')
              : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
