import React, { useEffect, useState } from 'react';
import { Printer, FileText, Receipt, ExternalLink, Download } from 'lucide-react';
import api from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function ReceiptActionBar({
  invoiceId,
  paymentId = null,
  formatMode,
  onChangeFormat,
  paperWidthMm = 80,
  onChangeWidth = null,
  onOpenFullPage = null,
  compact = false,
}) {
  const { clinicSettings, printersInfo, refreshPrinters, addToast } = useApp();
  const printers = printersInfo?.printers || [];
  const [selectedPrinter, setSelectedPrinter] = useState('');
  const [printing, setPrinting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (!printers.length) refreshPrinters();
  }, [printers.length, refreshPrinters]);

  useEffect(() => {
    const rolePreferred =
      formatMode === 'thermal' ? printersInfo?.receipt_printer : printersInfo?.a4_printer;
    const preferred =
      rolePreferred ||
      clinicSettings?.default_printer_name ||
      printersInfo?.configured_default ||
      printersInfo?.system_default ||
      printers.find((p) => !p.name.toLowerCase().includes('onenote'))?.name ||
      printers[0]?.name ||
      '';
    setSelectedPrinter(preferred);
  }, [
    formatMode,
    printersInfo?.receipt_printer,
    printersInfo?.a4_printer,
    printersInfo?.configured_default,
    printersInfo?.system_default,
    clinicSettings?.default_printer_name,
    printers,
  ]);

  const handleLocalPrint = async () => {
    if (!invoiceId) return;
    setPrinting(true);
    try {
      const res = await api.post('/printers/print-receipt', {
        invoice_id: Number(invoiceId),
        payment_id: paymentId ? Number(paymentId) : null,
        printer_name: selectedPrinter || null,
        format_mode: formatMode,
        paper_width_mm: formatMode === 'a4' ? 210 : Number(paperWidthMm || printersInfo?.receipt_width_mm || 80),
        copies: 1,
      });
      if (res.data.status === 'saved_pdf') {
        addToast({
          title: 'Receipt PDF Saved',
          message: `Saved to ${res.data.pdf_path}`,
          type: 'success',
        });
      } else {
        addToast({
          title: 'Sent to Local Printer',
          message: `${res.data.invoice_no} printed cleanly to ${res.data.printer} (${res.data.paper_width_mm}mm).`,
          type: 'success',
        });
      }
    } catch (err) {
      addToast({
        title: 'Local Print Error',
        message: err.response?.data?.detail || 'Could not print directly. Use Browser Print instead.',
        type: 'error',
      });
    } finally {
      setPrinting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!invoiceId) return;
    setDownloadingPdf(true);
    try {
      const res = await api.post(
        '/printers/pdf',
        {
          invoice_id: Number(invoiceId),
          payment_id: paymentId ? Number(paymentId) : null,
          format_mode: formatMode,
          paper_width_mm: formatMode === 'a4' ? 210 : Number(paperWidthMm || 80),
        },
        { responseType: 'blob' }
      );
      const blobUrl = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `Receipt-${invoiceId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      addToast({
        title: 'PDF Error',
        message: err.response?.data?.detail || 'Could not generate PDF.',
        type: 'error',
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 no-print ${compact ? 'justify-between' : ''}`}>
      {/* Format Switcher + Thermal Width */}
      <div className="flex items-center gap-1.5">
        <div className="inline-flex items-center bg-muted p-0.5 rounded-lg border border-border text-xs">
          <button
            type="button"
            onClick={() => onChangeFormat('thermal')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
              formatMode === 'thermal'
                ? 'bg-background text-foreground font-semibold shadow-xs border border-primary/40'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Thermal</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeFormat('a4')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
              formatMode === 'a4'
                ? 'bg-background text-foreground font-semibold shadow-xs border border-primary/40'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>A4</span>
          </button>
        </div>

        {formatMode === 'thermal' && onChangeWidth && (
          <select
            value={paperWidthMm}
            onChange={(e) => onChangeWidth(Number(e.target.value))}
            aria-label="Thermal paper width"
            className="h-8 rounded-md border border-input bg-background px-1.5 text-[11px] font-semibold"
          >
            <option value={80}>80mm</option>
            <option value={58}>58mm</option>
          </select>
        )}
      </div>

      {/* Local Printer Selector + Print Buttons */}
      <div className="flex flex-wrap items-center gap-1.5">
        {printers.length > 0 && (
          <select
            value={selectedPrinter}
            onChange={(e) => setSelectedPrinter(e.target.value)}
            aria-label="Select local printer"
            className="h-8 max-w-[170px] rounded-md border border-input bg-background px-2 text-[11px] font-medium text-foreground"
          >
            {printers
              .filter((p) => !p.name.toLowerCase().includes('onenote'))
              .map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name} {p.is_default ? '(Default)' : ''}
                </option>
              ))}
          </select>
        )}

        <button
          type="button"
          disabled={printing || !selectedPrinter}
          onClick={handleLocalPrint}
          title="Silent direct print to connected local printer"
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90 disabled:opacity-50"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>{printing ? 'Printing...' : 'Print Local'}</span>
        </button>

        <button
          type="button"
          disabled={downloadingPdf}
          onClick={handleDownloadPdf}
          title="Download printable PDF"
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{downloadingPdf ? '...' : 'PDF'}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Browser</span>
        </button>

        {onOpenFullPage && (
          <button
            type="button"
            onClick={onOpenFullPage}
            title="Open Full Receipt Page"
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Full Page</span>
          </button>
        )}
      </div>
    </div>
  );
}
