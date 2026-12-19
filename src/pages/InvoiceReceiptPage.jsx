import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Receipt } from 'lucide-react';
import api from '../api/client';
import { useApp } from '../context/AppContext';
import ReceiptPaper from '../components/billing/ReceiptPaper';
import ReceiptActionBar from '../components/billing/ReceiptActionBar';

export default function InvoiceReceiptPage() {
  const { invoiceId } = useParams();
  const [searchParams] = useSearchParams();
  const paymentId = searchParams.get('paymentId');
  const navigate = useNavigate();
  const { clinicSettings, printersInfo } = useApp();

  const [formatMode, setFormatMode] = useState(
    clinicSettings?.default_print_format === 'Thermal' ? 'thermal' : 'a4'
  );
  const [paperWidthMm, setPaperWidthMm] = useState(printersInfo?.receipt_width_mm || 80);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setFormatMode(clinicSettings?.default_print_format === 'Thermal' ? 'thermal' : 'a4');
  }, [clinicSettings?.default_print_format]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = paymentId ? `?payment_id=${paymentId}` : '';
    api
      .get(`/invoices/${invoiceId}/receipt-preview${qs}`)
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [invoiceId, paymentId]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        window.print();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="no-print rounded-xl border border-border/80 bg-card px-4 py-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/billing/invoices')}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-background text-xs font-semibold hover:bg-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Invoices</span>
          </button>
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-primary" />
            <h1 className="text-sm font-bold text-foreground">
              Invoice Receipt {data?.invoice_no ? `— ${data.invoice_no}` : ''}
            </h1>
          </div>
        </div>

        <ReceiptActionBar
          invoiceId={invoiceId}
          paymentId={paymentId}
          formatMode={formatMode}
          onChangeFormat={setFormatMode}
          paperWidthMm={paperWidthMm}
          onChangeWidth={setPaperWidthMm}
        />
      </div>

      {/* Physical Receipt On Page */}
      <div className="rounded-xl border border-border/80 bg-muted/40 p-6 flex justify-center">
        {loading ? (
          <div className="py-12 text-xs text-muted-foreground">Loading physical receipt...</div>
        ) : !data ? (
          <div className="py-12 text-xs text-rose-600 font-semibold">Invoice receipt not found.</div>
        ) : (
          <ReceiptPaper data={data} formatMode={formatMode} paperWidthMm={paperWidthMm} />
        )}
      </div>
    </div>
  );
}
