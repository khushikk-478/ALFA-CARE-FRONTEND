import React, { useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import api from '../../api/client';
import { useApp } from '../../context/AppContext';
import { exportTableToPdf } from '../../utils/reportExport';

export default function TableExportActions({
  title,
  filterSummary = '',
  columns = [],
  rows = [],
  getRows = null,
  filenameBase = 'alfacare_table',
  emptyText = 'No records found matching the selected filters.',
  orientation,
  compact = false,
  onExportExcel = null,
  onExportPdf = null,
  onPrint = null,
}) {
  const { canExport, localReportPrinter, clinicSettings, addToast, triggerTablePrint } = useApp();
  const [busyExcel, setBusyExcel] = useState(false);
  const [busyPdf, setBusyPdf] = useState(false);
  const [busyPrint, setBusyPrint] = useState(false);

  if (!canExport) return null;

  const resolveRows = async () => {
    if (typeof getRows === 'function') {
      const fetched = await getRows();
      return Array.isArray(fetched) ? fetched : [];
    }
    return Array.isArray(rows) ? rows : [];
  };

  const handleExcel = async () => {
    if (busyExcel) return;
    if (typeof onExportExcel === 'function') {
      setBusyExcel(true);
      try {
        await onExportExcel();
      } finally {
        setBusyExcel(false);
      }
      return;
    }

    setBusyExcel(true);
    try {
      const dataRows = await resolveRows();
      const res = await api.post(
        '/reports/export-excel-table',
        {
          title: title || 'Report Export',
          filter_summary: filterSummary || '',
          filename: `${filenameBase}.xlsx`,
          columns: columns.map((c) => ({
            key: c.key,
            header: c.header,
            kind: c.kind || 'text',
            align: c.align || 'left',
            sum: Boolean(c.sum),
            wide: Boolean(c.wide),
          })),
          rows: dataRows,
        },
        { responseType: 'blob' }
      );
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filenameBase}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      addToast?.({
        title: 'Excel Export Failed',
        message: err?.response?.data?.detail || 'Could not download Excel file.',
        type: 'error',
      });
    } finally {
      setBusyExcel(false);
    }
  };

  const handlePdf = async () => {
    if (busyPdf) return;
    if (typeof onExportPdf === 'function') {
      setBusyPdf(true);
      try {
        await onExportPdf();
      } finally {
        setBusyPdf(false);
      }
      return;
    }

    setBusyPdf(true);
    try {
      const dataRows = await resolveRows();
      exportTableToPdf({
        companyName: clinicSettings?.clinic_name,
        title: title || 'Report Table',
        filterSummary: filterSummary ? `${filterSummary}  |  Records: ${dataRows.length}` : `Records: ${dataRows.length}`,
        printedBy: clinicSettings?.operator_name,
        columns,
        rows: dataRows,
        filename: `${filenameBase}.pdf`,
        emptyText,
        orientation,
      });
    } catch {
      addToast?.({ title: 'PDF Failed', message: 'Could not generate PDF table.', type: 'error' });
    } finally {
      setBusyPdf(false);
    }
  };

  const handlePrint = async () => {
    if (busyPrint) return;
    if (typeof onPrint === 'function') {
      setBusyPrint(true);
      try {
        await onPrint();
      } finally {
        setBusyPrint(false);
      }
      return;
    }

    setBusyPrint(true);
    try {
      const dataRows = await resolveRows();
      triggerTablePrint({
        companyName: clinicSettings?.clinic_name,
        title: title || 'Report Table',
        filterSummary: filterSummary ? `${filterSummary}  |  Records: ${dataRows.length}` : `Records: ${dataRows.length}`,
        printedBy: clinicSettings?.operator_name,
        columns,
        rows: dataRows,
        emptyText,
        orientation,
      });
    } finally {
      setBusyPrint(false);
    }
  };

  const btnCls = compact
    ? 'inline-flex items-center gap-1 h-7 px-2 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold transition-colors disabled:opacity-50'
    : 'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-input bg-card hover:bg-accent text-xs font-semibold transition-colors disabled:opacity-50';

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 no-print" data-testid="table-export-actions">
      <button
        type="button"
        disabled={busyExcel}
        onClick={handleExcel}
        title="Download Excel (.xlsx)"
        className={`${btnCls} text-emerald-700 dark:text-emerald-400`}
      >
        <FileSpreadsheet className="h-3.5 w-3.5" />
        <span>{busyExcel ? '...' : 'Excel'}</span>
      </button>
      <button
        type="button"
        disabled={busyPdf}
        onClick={handlePdf}
        title="Download Table PDF"
        className={`${btnCls} text-primary`}
      >
        <Download className="h-3.5 w-3.5" />
        <span>{busyPdf ? '...' : 'PDF'}</span>
      </button>
      <button
        type="button"
        disabled={busyPrint}
        onClick={handlePrint}
        title={localReportPrinter ? `Direct Print to ${localReportPrinter}` : 'Print Table'}
        className={btnCls}
      >
        <Printer className="h-3.5 w-3.5" />
        <span>{busyPrint ? '...' : 'Print'}</span>
      </button>
    </div>
  );
}
