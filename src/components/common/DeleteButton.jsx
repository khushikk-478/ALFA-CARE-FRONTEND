import React from 'react';
import { Trash2 } from 'lucide-react';
import api from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function DeleteButton({
  recordName,
  recordDetails = '',
  endpoint,
  onDeleted,
  onConfirm,
  successTitle = 'Record Deleted',
  variant = 'icon', // 'icon' | 'button'
  label = 'Delete',
  title = 'Delete record',
  disabled = false,
  className = '',
}) {
  const { canDelete, requestDelete } = useApp();

  if (!canDelete) return null;

  const handleClick = (e) => {
    e.stopPropagation();
    if (disabled) return;
    requestDelete({
      recordName,
      recordDetails,
      successTitle,
      onConfirm: async () => {
        if (onConfirm) {
          return await onConfirm();
        }
        const res = await api.delete(endpoint);
        if (onDeleted) await onDeleted(res.data);
        return res;
      },
    });
  };

  if (variant === 'button') {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={handleClick}
        title={title}
        aria-label={title}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-semibold disabled:opacity-40 transition-colors ${className}`}
      >
        <Trash2 className="h-3 w-3" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleClick}
      title={title}
      aria-label={title}
      className={`p-1.5 rounded hover:bg-rose-500/10 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40 transition-colors ${className}`}
    >
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  );
}
