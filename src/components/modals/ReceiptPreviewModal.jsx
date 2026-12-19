import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Receipt, X } from 'lucide-react';
import api from '../../api/client';
import { useApp } from '../../context/AppContext';
import ReceiptPaper from '../billing/ReceiptPaper';
import ReceiptActionBar from '../billing/ReceiptActionBar';

export default function ReceiptPreviewModal() {
  const navigate = useNavigate();
  const { receiptModal, setReceiptModal, clinicSettings, printersInfo } = useApp();
  const { open, invoiceId, paymentId } = receiptModal;
  const [formatMode, setFormatMode] = useState('thermal');
  const [paperWidthMm, setPaperWidthMm] = useState(printersInfo?.receipt_width_mm || 80);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormatMode(clinicSettings?.default_print_format === 'A4' ? 'a4' : 'thermal');
  }, [open, clinicSettings?.default_print_format]);

  useEffect(() => {
    if (!open || !invoiceId) return;
    setLoading(true);
    const qs = paymentId ? `?payment_id=${paymentId}` : '';
    api
      .get(`/invoices/${invoiceId}/receipt-preview${qs}`)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [open, invoiceId, paymentId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setReceiptModal({ open: false, invoiceId: null, paymentId: null });
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        window.print();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setReceiptModal]);

  if (!open) return null;

  const close = () => setReceiptModal({ open: false, invoiceId: null, paymentId: null });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
      <div className="bg-muted text-foreground rounded-xl border border-border shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Top Modal Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-card border-b border-border no-print">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Receipt className="h-4 w-4" />
            </div>
            <span className="font-bold text-sm">Physical Receipt</span>
            {data && (
              <span className="px-2 py-0.5 rounded bg-muted font-mono text-[11px] font-semibold">
                {data.receipt_no || data.invoice_no}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ReceiptActionBar
              invoiceId={invoiceId}
              paymentId={paymentId}
              formatMode={formatMode}
              onChangeFormat={setFormatMode}
              paperWidthMm={paperWidthMm}
              onChangeWidth={setPaperWidthMm}
              onOpenFullPage={() => {
                close();
                navigate(`/billing/invoices/${invoiceId}/receipt${paymentId ? `?paymentId=${paymentId}` : ''}`);
              }}
            />

            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Preview Body */}
        <div className="flex-1 overflow-y-auto p-6 flex justify-center bg-slate-100 dark:bg-slate-900/60">
          {loading || !data ? (
            <div className="py-16 text-xs text-muted-foreground">Loading receipt...</div>
          ) : (
            <ReceiptPaper data={data} formatMode={formatMode} paperWidthMm={paperWidthMm} />
          )}
        </div>
      </div>
    </div>
  );
}
