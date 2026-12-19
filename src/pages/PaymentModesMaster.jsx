import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Search, Pencil, Wallet, X } from 'lucide-react';
import api from '../api/client';
import { useApp } from '../context/AppContext';
import DeleteButton from '../components/common/DeleteButton';
import DeleteAllButton from '../components/common/DeleteAllButton';
import TableExportActions from '../components/common/TableExportActions';

const COLOR_PRESETS = ['#10b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#0d9488', '#64748b'];

export default function PaymentModesMaster() {
  const navigate = useNavigate();
  const { refreshPaymentModes, addToast } = useApp();

  const [search, setSearch] = useState('');
  const [data, setData] = useState({ total_count: 0, active_count: 0, items: [] });
  const [modal, setModal] = useState({ open: false, item: null });
  const [form, setForm] = useState({
    name: '',
    short_label: '',
    description: '',
    color_hex: '#10b981',
    requires_reference: false,
    sort_order: 1,
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

  const loadModes = useCallback(async () => {
    try {
      const res = await api.get(`/payment-modes?search=${encodeURIComponent(search)}`);
      setData(res.data);
    } catch {
      // ignore
    }
  }, [search]);

  useEffect(() => {
    loadModes();
  }, [loadModes]);

  useEffect(() => {
    if (!modal.open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setModal({ open: false, item: null });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal.open]);

  const openModal = (item = null) => {
    if (item) {
      setForm({
        name: item.name,
        short_label: item.short_label,
        description: item.description || '',
        color_hex: item.color_hex || '#10b981',
        requires_reference: Boolean(item.requires_reference),
        sort_order: item.sort_order ?? 1,
        is_active: Boolean(item.is_active),
      });
    } else {
      setForm({
        name: '',
        short_label: '',
        description: '',
        color_hex: '#0d9488',
        requires_reference: false,
        sort_order: (data.total_count || 0) + 1,
        is_active: true,
      });
    }
    setModal({ open: true, item });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast({ title: 'Validation Error', message: 'Payment Mode Name is required.', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        short_label: (form.short_label || form.name).trim(),
        sort_order: Number(form.sort_order) || 1,
      };
      if (modal.item) {
        await api.put(`/payment-modes/${modal.item.id}`, payload);
        addToast({ title: 'Payment Mode Updated', message: `${payload.name} updated.`, type: 'success' });
      } else {
        await api.post('/payment-modes', payload);
        addToast({ title: 'Payment Mode Created', message: `${payload.name} added to master.`, type: 'success' });
      }
      setModal({ open: false, item: null });
      loadModes();
      refreshPaymentModes();
    } catch (err) {
      addToast({
        title: 'Save Failed',
        message: err.response?.data?.detail || 'Could not save payment mode.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item) => {
    try {
      await api.put(`/payment-modes/${item.id}`, {
        ...item,
        is_active: !item.is_active,
      });
      addToast({
        title: 'Status Updated',
        message: `${item.name} is now ${!item.is_active ? 'Active' : 'Inactive'}.`,
        type: 'success',
      });
      loadModes();
      refreshPaymentModes();
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.response?.data?.detail || 'Could not update.', type: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              Payment Modes Master
            </h1>
            <span className="px-2 py-0.5 rounded-md border border-border bg-card text-xs font-bold">
              {data.active_count} Active / {data.total_count} Total
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Single source of truth for payment methods across New Bill, Receive Payment, Reports, and Settings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/masters')}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-input bg-card text-xs font-semibold hover:bg-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Masters</span>
          </button>
          <DeleteAllButton
            moduleName="Payment Modes Master"
            count={data.total_count ?? data.items.length}
            endpoint="/payment-modes"
            onDeleted={() => {
              loadModes();
              refreshPaymentModes();
            }}
          />
          <button
            type="button"
            onClick={() => openModal(null)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Payment Mode</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="rounded-xl border border-border/80 bg-card p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md min-w-[200px]">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search payment modes..."
            className="w-full h-9 rounded-md border border-input bg-background pl-9 pr-3 text-xs"
          />
        </div>
        <TableExportActions
          title="Payment Modes Master"
          filterSummary={search ? `Search: "${search}"` : ''}
          columns={[
            { key: 'sort_order', header: 'Order', kind: 'int', align: 'center' },
            { key: 'name', header: 'Payment Mode', kind: 'text', align: 'left' },
            { key: 'short_label', header: 'Short Label', kind: 'text', align: 'left' },
            { key: 'description', header: 'Description', kind: 'wrap', align: 'left', wide: true },
            { key: 'ref_tracking', header: 'Ref # Tracking', kind: 'text', align: 'center' },
            { key: 'status_label', header: 'Status', kind: 'status', align: 'center' },
          ]}
          rows={data.items.map((m) => ({
            ...m,
            ref_tracking: m.requires_reference ? 'Txn ID Used' : 'No Ref Needed',
            status_label: m.is_active ? 'ACTIVE' : 'INACTIVE',
          }))}
          filenameBase="alfacare_payment_modes"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
              <tr>
                <th className="py-3 px-4 text-center font-bold w-16">ORDER</th>
                <th className="py-3 px-4 text-left font-bold">PAYMENT MODE</th>
                <th className="py-3 px-4 text-left font-bold">SHORT LABEL</th>
                <th className="py-3 px-4 text-left font-bold">DESCRIPTION</th>
                <th className="py-3 px-4 text-center font-bold">REF # TRACKING</th>
                <th className="py-3 px-4 text-center font-bold">STATUS</th>
                <th className="py-3 px-4 text-right font-bold">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.items.map((m) => (
                <tr key={m.id} className="hover:bg-muted/25">
                  <td className="py-3 px-4 text-center font-mono font-bold text-muted-foreground">{m.sort_order}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: m.color_hex }}
                      />
                      <span className="font-bold text-foreground">{m.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-primary">{m.short_label}</td>
                  <td className="py-3 px-4 text-muted-foreground">{m.description || '—'}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded border border-border bg-muted/40 text-[10px] font-semibold">
                      {m.requires_reference ? 'Txn ID Used' : 'No Ref Needed'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(m)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                        m.is_active
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'bg-slate-500/15 text-slate-600'
                      }`}
                    >
                      • {m.is_active ? 'ACTIVE' : 'INACTIVE'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openModal(m)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <DeleteButton
                        recordName={m.name}
                        recordDetails={`Short label: ${m.short_label} • Order ${m.sort_order}`}
                        endpoint={`/payment-modes/${m.id}`}
                        onDeleted={() => {
                          loadModes();
                          refreshPaymentModes();
                        }}
                        title="Delete payment mode"
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {data.items.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-muted-foreground">
                    No payment modes found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Payment Mode Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSave}
            noValidate
            className="bg-card text-card-foreground rounded-xl border border-border shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-bold">{modal.item ? 'Edit Payment Mode' : 'Add Payment Mode'}</h3>
              </div>
              <button type="button" onClick={() => setModal({ open: false, item: null })} className="p-1 rounded hover:bg-accent">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted-foreground">Mode Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. PhonePe QR"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted-foreground">Button Label</label>
                  <input
                    value={form.short_label}
                    onChange={(e) => setForm({ ...form, short_label: e.target.value })}
                    placeholder="e.g. PhonePe"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Description</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional details shown in master directory"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted-foreground">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={form.sort_order}
                    onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted-foreground block mb-1.5">Badge Color</label>
                  <div className="flex items-center gap-1.5 pt-1">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setForm({ ...form, color_hex: c })}
                        className={`h-6 w-6 rounded-full border-2 transition-transform ${
                          form.color_hex === c ? 'border-foreground scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
                <span className="font-semibold">Tracks Reference / Transaction ID</span>
                <input
                  type="checkbox"
                  checked={Boolean(form.requires_reference)}
                  onChange={(e) => setForm({ ...form, requires_reference: e.target.checked })}
                  className="h-4 w-4 accent-primary"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
                <span className="font-semibold">Active for Billing &amp; Counter</span>
                <input
                  type="checkbox"
                  checked={Boolean(form.is_active)}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-4 w-4 accent-primary"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/20">
              <button
                type="button"
                onClick={() => setModal({ open: false, item: null })}
                className="h-8 px-3 rounded-md border border-input bg-background text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-8 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Payment Mode'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
