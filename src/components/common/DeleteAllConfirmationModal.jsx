import React, { useEffect, useRef, useState } from 'react';
import { ShieldAlert, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function DeleteAllConfirmationModal() {
  const { deleteAllModal, closeDeleteAllModal, addToast, refreshBadges } = useApp();
  const [confirmText, setConfirmText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!deleteAllModal.open) {
      setConfirmText('');
      setSubmitting(false);
      inFlightRef.current = false;
      return;
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !inFlightRef.current) {
        closeDeleteAllModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteAllModal.open, closeDeleteAllModal]);

  if (!deleteAllModal.open) return null;

  const isMatched = confirmText.trim() === 'DELETE ALL';

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!isMatched || inFlightRef.current || submitting) return;
    inFlightRef.current = true;
    setSubmitting(true);
    try {
      const res = await deleteAllModal.onConfirm?.();
      addToast({
        title: 'Bulk Deletion Complete',
        message: res?.data?.message || `Processed Delete All for ${deleteAllModal.moduleName}.`,
        type: 'success',
      });
      closeDeleteAllModal();
      refreshBadges();
    } catch (err) {
      addToast({
        title: 'Bulk Delete Blocked',
        message: err?.response?.data?.detail || err?.message || 'Could not complete bulk deletion.',
        type: 'error',
      });
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-all-confirm-title"
    >
      <form
        onSubmit={handleConfirm}
        className="bg-card text-card-foreground rounded-xl border-2 border-rose-500/40 shadow-2xl w-full max-w-lg overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-rose-500/10">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <h3 id="delete-all-confirm-title" className="text-sm font-black">
              Bulk Delete Authorization Required
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={closeDeleteAllModal}
            aria-label="Close bulk confirmation dialog"
            className="p-1 rounded hover:bg-accent disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <p className="text-base font-black text-foreground">
            Are you sure you want to delete ALL records?
          </p>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/40 p-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Module / List
              </div>
              <div className="font-bold text-foreground mt-0.5">{deleteAllModal.moduleName}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Records Affected
              </div>
              <div className="font-mono font-black text-rose-600 text-sm mt-0.5">
                {deleteAllModal.affectedCount ?? 0} Record(s)
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-rose-700 dark:text-rose-300 space-y-1">
            <div className="font-bold">Warning: This action cannot be easily reversed.</div>
            <div className="text-[11px] opacity-90">
              All visible records in <span className="font-bold">{deleteAllModal.moduleName}</span> will be moved out of active views into the 7-Day Recovery Bin (under Settings). You can revert them within 1 week before automatic permanent deletion.
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Type <span className="font-mono text-rose-600">DELETE ALL</span> to confirm
            </label>
            <input
              type="text"
              autoFocus
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE ALL"
              className="h-9 w-full rounded-md border border-rose-500/40 bg-background px-3 text-xs font-mono uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-rose-500/40"
            />
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-border bg-muted/20 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={closeDeleteAllModal}
            className="h-8 px-3.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isMatched || submitting}
            className="inline-flex items-center gap-1.5 h-8 px-4 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{submitting ? 'Deleting All...' : 'Confirm Delete All'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
