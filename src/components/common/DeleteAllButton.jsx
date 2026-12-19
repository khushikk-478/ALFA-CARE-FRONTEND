import React from 'react';
import { Trash2 } from 'lucide-react';
import api from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function DeleteAllButton({
  moduleName,
  count = 0,
  endpoint,
  onDeleted,
  onConfirm,
  label = 'Delete All Records',
  className = '',
}) {
  const { canDeleteAll, requestDeleteAll } = useApp();

  if (!canDeleteAll) return null;

  const handleClick = () => {
    requestDeleteAll({
      moduleName,
      affectedCount: count,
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

  return (
    <button
      type="button"
      disabled={count === 0}
      onClick={handleClick}
      className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-rose-500/40 bg-rose-500/10 hover:bg-rose-600 hover:text-white text-rose-700 dark:text-rose-400 text-xs font-bold transition-colors disabled:opacity-40 disabled:pointer-events-none ${className}`}
    >
      <Trash2 className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}
