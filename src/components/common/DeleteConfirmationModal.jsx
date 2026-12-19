import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function DeleteConfirmationModal() {
  const { deleteModal, closeDeleteModal, addToast, refreshBadges } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!deleteModal.open) {
      setSubmitting(false);
      inFlightRef.current = false;
      return;
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !inFlightRef.current) {
        closeDeleteModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteModal.open, closeDeleteModal]);

  if (!deleteModal.open) return null;

  const handleConfirm = async () => {
    if (inFlightRef.current || submitting) return;
    inFlightRef.current = true;
    setSubmitting(true);
    try {
      const res = await deleteModal.onConfirm?.();
      addToast({
        title: deleteModal.successTitle || 'Record Deleted',
        message: res?.data?.message || `${deleteModal.recordName || 'Record'} removed successfully.`,
        type: 'success',
      });
      closeDeleteModal();
      refreshBadges();
    } catch (err) {
      addToast({
        title: 'Cannot Delete Record',
        message: err?.response?.data?.detail || err?.message || 'Deletion failed or record is in use.',
        type: 'error',
      });
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div className="bg-card text-card-foreground rounded-xl border border-rose-500/30 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-rose-500/5">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <h3 id="delete-confirm-title" className="text-sm font-bold">
              Confirm Record Deletion
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={closeDeleteModal}
            aria-label="Close confirmation dialog"
            className="p-1 rounded hover:bg-accent disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-xs">
          <p className="text-sm font-bold text-foreground">
            Are you sure you want to delete this record?
          </p>

          {(deleteModal.recordName || deleteModal.recordDetails) && (
            <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1">
              {deleteModal.recordName && (
                <div className="font-bold text-foreground break-words">
                  {deleteModal.recordName}
                </div>
              )}
              {deleteModal.recordDetails && (
                <div className="text-[11px] text-muted-foreground break-words">
                  {deleteModal.recordDetails}
                </div>
              )}
            </div>
          )}

          <p className="text-[11px] text-muted-foreground">
            Deleted records move to the hidden 7-Day Recovery Bin under Settings and auto-delete permanently after 1 week if not reverted.
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-border bg-muted/20 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={closeDeleteModal}
            className="h-8 px-3.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 h-8 px-4 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{submitting ? 'Deleting...' : 'Delete'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
