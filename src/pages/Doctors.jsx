import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stethoscope, Plus, Search, Pencil, FileSpreadsheet, Printer, ArrowLeft, Download } from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/format';
import { useApp } from '../context/AppContext';
import DeleteButton from '../components/common/DeleteButton';
import DeleteAllButton from '../components/common/DeleteAllButton';
import { exportTableToPdf } from '../utils/reportExport';
import { DOCTORS_DIRECTORY_COLUMNS, DOCTORS_REPORT_COLUMNS, buildFilterSummary } from '../utils/reportSchemas';
import ReportPrintSheet from '../components/common/ReportPrintSheet';
import TableExportActions from '../components/common/TableExportActions';

export default function Doctors() {
  const navigate = useNavigate();
  const { setDoctorModal, clinicSettings, addToast, canExport, activePrintJob, triggerTablePrint, localReportPrinter } = useApp();
  const [tab, setTab] = useState('directory'); // 'directory' | 'report'
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState('this_month');
  const [data, setData] = useState({ kpis: {}, items: [] });
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const loadDoctors = useCallback(async () => {
    try {
      const activePeriod = tab === 'directory' ? 'all_time' : period;
      const res = await api.get(`/doctors?search=${encodeURIComponent(search)}&period=${activePeriod}`);
      setData(res.data);
    } catch {
      // ignore
    }
  }, [search, period, tab]);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  const { kpis, items } = data;
  const activePeriod = tab === 'directory' ? 'all_time' : period;
  const activeColumns = tab === 'report' ? DOCTORS_REPORT_COLUMNS : DOCTORS_DIRECTORY_COLUMNS;
  const printTitle =
    tab === 'report'
      ? 'Doctor-Wise Referral Volume & Revenue Statement'
      : 'Doctor Master Directory';
  const filterSummary = buildFilterSummary({
    period: activePeriod,
    search,
    totalRecords: items.length,
  });

  const handleExportExcel = async () => {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      const qs = new URLSearchParams({ period: activePeriod, search }).toString();
      const res = await api.get(`/reports/doctors/export-excel?${qs}`, { responseType: 'blob' });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `alfacare_doctors_report.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      addToast?.({ title: 'Export Failed', message: 'Could not download Excel report.', type: 'error' });
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportPdf = () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      exportTableToPdf({
        companyName: clinicSettings?.clinic_name,
        title: printTitle,
        filterSummary,
        columns: activeColumns,
        rows: items,
        filename: tab === 'report' ? 'alfacare_doctor_referral_report.pdf' : 'alfacare_doctor_directory.pdf',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <>
    <div className="space-y-5 report-screen-only">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              Doctor Referrals &amp; Clinical Masters
            </h1>
            <span className="px-2 py-0.5 rounded-md border border-border bg-card text-xs font-bold">
              {kpis.total_doctors ?? 0} Registered Doctors
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track referring physicians, patient volume, total billing, collections, and commission records.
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
            moduleName="Doctors / Referrals Master"
            count={kpis.total_doctors ?? items.length}
            endpoint="/doctors"
            onDeleted={loadDoctors}
          />
          <button
            type="button"
            onClick={() => setDoctorModal({ open: true, doctor: null, onSuccess: loadDoctors })}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Doctor</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">REFERRED PATIENTS</div>
          <div className="text-2xl font-black font-mono mt-1">{kpis.referred_patients ?? 0}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Across network clinics</div>
        </div>
        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">REFERRAL BILLING</div>
          <div className="text-2xl font-black font-mono mt-1">{formatINR(kpis.referral_billing)}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Gross generated volume</div>
        </div>
        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">REALIZED COLLECTIONS</div>
          <div className="text-2xl font-black font-mono text-emerald-600 mt-1">
            {formatINR(kpis.realized_collections)}
          </div>
          <div className="text-[11px] text-emerald-600 mt-0.5">Settled receipts</div>
        </div>
        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">REFERRAL OUTSTANDING</div>
          <div className="text-2xl font-black font-mono text-rose-600 mt-1">
            {formatINR(kpis.referral_outstanding)}
          </div>
          <div className="text-[11px] text-rose-600 mt-0.5">Pending patient dues</div>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-lg bg-muted/60 p-1 border border-border/80">
          <button
            type="button"
            role="tab"
            data-state={tab === 'directory' ? 'active' : 'inactive'}
            onClick={() => setTab('directory')}
            className={`inline-flex items-center gap-1.5 rounded-md py-1 px-4 text-xs font-semibold transition-all ${
              tab === 'directory' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <span>Doctor Master Directory</span>
          </button>
          <button
            type="button"
            role="tab"
            data-state={tab === 'report' ? 'active' : 'inactive'}
            onClick={() => setTab('report')}
            className={`inline-flex items-center gap-1.5 rounded-md py-1 px-4 text-xs font-semibold transition-all ${
              tab === 'report' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Doctor Referral Report</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'directory' && (
            <TableExportActions
              title="Doctor Master Directory"
              filterSummary={filterSummary}
              columns={DOCTORS_DIRECTORY_COLUMNS}
              rows={items}
              filenameBase="alfacare_doctor_directory"
            />
          )}
          <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctor or clinic..."
            className="w-full h-9 rounded-md border border-input bg-card pl-8 pr-3 text-xs"
          />
        </div>
        </div>
      </div>

      {tab === 'directory' ? (
        <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-3 px-4 text-left font-bold">DOCTOR NAME</th>
                  <th className="py-3 px-4 text-left font-bold">SPECIALIZATION</th>
                  <th className="py-3 px-4 text-left font-bold">CLINIC / HOSPITAL</th>
                  <th className="py-3 px-4 text-left font-bold">CONTACT</th>
                  <th className="py-3 px-4 text-center font-bold">PATIENTS</th>
                  <th className="py-3 px-4 text-right font-bold">TOTAL BILLING</th>
                  <th className="py-3 px-4 text-right font-bold">COLLECTED</th>
                  <th className="py-3 px-4 text-right font-bold">OUTSTANDING</th>
                  <th className="py-3 px-4 text-center font-bold">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {items.map((d) => (
                  <tr key={d.id} className="hover:bg-muted/25">
                    <td className="py-3 px-4">
                      <div className="font-bold text-foreground">{d.name}</div>
                      <div className="text-[10px] font-mono text-muted-foreground">{d.reg_no || '—'}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-foreground">{d.specialization}</td>
                    <td className="py-3 px-4 text-muted-foreground">{d.clinic_affiliation || '—'}</td>
                    <td className="py-3 px-4 font-mono text-muted-foreground">{d.phone || '—'}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold">{d.patients_count}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold">{formatINR(d.total_billing)}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">{formatINR(d.collected)}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">{formatINR(d.outstanding)}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDoctorModal({ open: true, doctor: d, onSuccess: loadDoctors })}
                          aria-label="Edit Doctor"
                          className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <DeleteButton
                          recordName={d.name}
                          recordDetails={`${d.specialization} • ${d.id}`}
                          endpoint={`/doctors/${d.id}`}
                          onDeleted={loadDoctors}
                          title="Delete doctor"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-border/80 bg-card px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">Reporting Period:</span>
              {[
                ['today', 'Today'],
                ['this_week', 'This Week'],
                ['this_month', 'This Month'],
                ['all_time', 'All Time'],
              ].map(([key, lbl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPeriod(key)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                    period === key ? 'bg-primary text-primary-foreground shadow-2xs' : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 no-print">
              {canExport && (
                <>
                  <button
                    type="button"
                    title={localReportPrinter ? `Direct Print to ${localReportPrinter}` : 'Print Report Table'}
                    onClick={() =>
                      triggerTablePrint({
                        companyName: clinicSettings?.clinic_name,
                        title: printTitle,
                        filterSummary,
                        columns: activeColumns,
                        rows: items,
                      })
                    }
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print Report</span>
                  </button>
                  <button
                    type="button"
                    disabled={exportingExcel}
                    onClick={handleExportExcel}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold text-emerald-700 disabled:opacity-60"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>{exportingExcel ? 'Exporting...' : 'Export Excel'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={exportingPdf}
                    onClick={handleExportPdf}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold shadow-xs disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{exportingPdf ? 'Generating...' : 'Export PDF'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
            <div className="px-5 py-4 border-b border-border/80">
              <h3 className="font-bold text-sm text-foreground">Doctor-Wise Referral Volume &amp; Revenue Statement</h3>
              <p className="text-xs text-muted-foreground">
                Official audit of clinical orders, billings, settlements, and commissionable amounts.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">DOCTOR NAME</th>
                    <th className="py-3 px-4 text-left font-bold">CLINIC / SPECIALTY</th>
                    <th className="py-3 px-4 text-center font-bold">PATIENTS REFERRED</th>
                    <th className="py-3 px-4 text-center font-bold">BILLS COUNT</th>
                    <th className="py-3 px-4 text-right font-bold">TOTAL BILLING (₹)</th>
                    <th className="py-3 px-4 text-right font-bold">COLLECTED (₹)</th>
                    <th className="py-3 px-4 text-right font-bold">OUTSTANDING DUE (₹)</th>
                    <th className="py-3 px-4 text-right font-bold">ESTIMATED COMMISSION (15%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {items.map((d) => (
                    <tr key={d.id} className="hover:bg-muted/25">
                      <td className="py-3 px-4 font-bold text-foreground">{d.name}</td>
                      <td className="py-3 px-4 text-muted-foreground">{d.specialization}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold">{d.patients_count}</td>
                      <td className="py-3 px-4 text-center font-mono">{d.bills_count}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">{formatINR(d.total_billing)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">{formatINR(d.collected)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">{formatINR(d.outstanding)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-primary">
                        {formatINR(d.estimated_commission)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-muted/40 border-t-2 border-border font-bold text-xs">
                  <tr>
                    <td className="py-3 px-4" colSpan={2}>GRAND TOTAL</td>
                    <td className="py-3 px-4 text-center font-mono">{kpis.referred_patients ?? 0}</td>
                    <td className="py-3 px-4 text-center font-mono">—</td>
                    <td className="py-3 px-4 text-right font-mono">{formatINR(kpis.referral_billing)}</td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-600">{formatINR(kpis.realized_collections)}</td>
                    <td className="py-3 px-4 text-right font-mono text-rose-600">{formatINR(kpis.referral_outstanding)}</td>
                    <td className="py-3 px-4 text-right font-mono text-primary">
                      {formatINR(kpis.estimated_commission_total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>

    {!activePrintJob && (
      <ReportPrintSheet
        companyName={clinicSettings?.clinic_name}
        title={printTitle}
        filterSummary={filterSummary}
        columns={activeColumns}
        rows={items}
      />
    )}
    </>
  );
}
