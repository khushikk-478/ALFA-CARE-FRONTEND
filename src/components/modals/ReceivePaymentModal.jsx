import React, { useState, useEffect } from 'react';
import { CreditCard, Check, Printer, X } from 'lucide-react';
import api from '../../api/client';
import { formatINR } from '../../utils/format';
import { useApp } from '../../context/AppContext';

export default function ReceivePaymentModal() {
  const { paymentModal, setPaymentModal, setReceiptModal, refreshBadges, addToast, clinicSettings, activePaymentModes, activeCounter } = useApp();
  const { open, invoice, onSuccess } = paymentModal;

  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !invoice) return;
    setAmount(String(invoice.due ?? 0));
    const names = activePaymentModes.map((m) => m.name);
    const preferredMode = clinicSettings?.default_payment_mode;
    setMode(names.includes(preferredMode) ? preferredMode : (names[0] || ''));
    setReferenceId('');
    setNotes('');
    const onKey = (e) => {
      if (e.key === 'Escape') setPaymentModal({ open: false, invoice: null, onSuccess: null });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, invoice, clinicSettings?.default_payment_mode, activePaymentModes, setPaymentModal]);

  if (!open || !invoice) return null;

  const close = () => setPaymentModal({ open: false, invoice: null, onSuccess: null });

  const handlePay = async (andPrint = false) => {
    const num = Number(amount);
    if (!num || num <= 0) {
      addToast({ title: 'Invalid Amount', message: 'Enter a valid positive payment amount.', type: 'error' });
      return;
    }
    if (num > Number(invoice.due)) {
      addToast({ title: 'Exceeds Due', message: `Amount cannot exceed ${formatINR(invoice.due)}.`, type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/payments', {
        invoice_id: invoice.invoice_id,
        counter_id: activeCounter?.id || null,
        amount: num,
        mode,
        reference_id: referenceId,
        notes,
      });
      addToast({
        title: 'Payment Recorded',
        message: `Receipt ${res.data.receipt_no} created (${formatINR(num)}).`,
        type: 'success',
      });
      refreshBadges();
      if (onSuccess) onSuccess(res.data);
      close();
      if (andPrint) {
        setReceiptModal({
          open: true,
          invoiceId: res.data.invoice_id,
          paymentId: res.data.payment_id,
        });
      }
    } catch (err) {
      addToast({
        title: 'Payment Failed',
        message: err.response?.data?.detail || 'Could not record payment.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
      <div className="bg-popover text-popover-foreground rounded-xl border border-border shadow-2xl w-full max-w-md p-6 relative max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-sm opacity-70 hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3 mb-4">
          <div className="h-9 w-9 rounded-lg bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">Receive Payment</h2>
            <p className="text-xs text-muted-foreground">
              Settle partial or full balance for Invoice #{invoice.invoice_no}
            </p>
          </div>
        </div>

        {/* Summary Card */}
        <div className="rounded-lg border border-border bg-muted/30 p-3.5 mb-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-foreground">{invoice.patient_name}</div>
              <div className="text-[11px] font-mono text-muted-foreground">
                {invoice.patient_code} • {invoice.patient_mobile}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                OUTSTANDING DUE
              </div>
              <div className="text-lg font-extrabold font-mono text-rose-600">
                {formatINR(invoice.due)}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
            <span className="text-muted-foreground">
              Invoice Total: <strong className="text-foreground font-mono">{formatINR(invoice.total)}</strong>
            </span>
            <span className="text-muted-foreground">
              Already Paid: <strong className="text-emerald-600 font-mono">{formatINR(invoice.paid)}</strong>
            </span>
          </div>
        </div>

        <div className="space-y-3.5">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold">Payment Amount to Receive (₹) *</label>
              <button
                type="button"
                onClick={() => setAmount(String(invoice.due))}
                className="text-[11px] text-primary hover:underline font-semibold"
              >
                Full Balance ({formatINR(invoice.due)})
              </button>
            </div>
            <input
              type="number"
              min={1}
              max={invoice.due}
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount (partial or full)"
              className="w-full h-10 rounded-md border-2 border-primary/60 bg-background px-3 text-sm font-bold font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Payment Mode</label>
            <div className="flex flex-wrap gap-2">
              {activePaymentModes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.name)}
                  className={`flex-1 min-w-[72px] py-2 px-2 text-center rounded-lg border text-xs font-semibold transition-all ${
                    mode === m.name
                      ? 'border-primary bg-primary/10 text-primary shadow-xs'
                      : 'border-border hover:bg-muted/60 text-muted-foreground'
                  }`}
                >
                  {m.short_label || m.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Reference / Transaction ID (Optional)</label>
            <input
              type="text"
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              placeholder="e.g. UPI Ref, POS Auth code, Check #"
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Notes / Remarks</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Received via GPay at reception"
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 mt-5 pt-2">
          <button
            type="button"
            onClick={close}
            className="inline-flex items-center justify-center border border-input bg-background shadow-sm hover:bg-accent h-8 rounded-md px-3 text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handlePay(false)}
            className="inline-flex items-center justify-center gap-1.5 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-8 rounded-md px-3 text-xs font-semibold disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Receive Payment</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handlePay(true)}
            className="inline-flex items-center justify-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white shadow h-8 rounded-md px-3 text-xs font-semibold disabled:opacity-50"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Receive &amp; Print Receipt</span>
          </button>
        </div>
      </div>
    </div>
  );
}
