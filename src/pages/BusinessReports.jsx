import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import {
  Receipt,
  CreditCard,
  CircleAlert,
  Stethoscope,
  Users,
  FlaskConical,
  Activity,
  Leaf,
  Wallet,
  Percent,
  Calendar,
  RotateCcw,
  Search,
  Printer,
  FileSpreadsheet,
  Download,
  ArrowLeft,
} from 'lucide-react';
import api from '../api/client';
import { useApp } from '../context/AppContext';
import { exportTableToPdf } from '../utils/reportExport';
import { REPORT_SCHEMAS, buildFilterSummary, computeSummaryRow, formatReportCell, safeText } from '../utils/reportSchemas';
import ReportPrintSheet from '../components/common/ReportPrintSheet';

const REPORT_TABS = [
  { key: 'sales', label: 'Sales Report', title: 'Sales & Billing Report', desc: 'Complete record of generated invoices, gross billing, concessions, and realized net sales.', icon: Receipt },
  { key: 'collection', label: 'Collection Report', title: 'Payment Collection Report', desc: 'Real-time ledger of actual cash, UPI, card, and bank funds collected at reception counters.', icon: CreditCard },
  { key: 'outstanding', label: 'Outstanding Report', title: 'Outstanding Receivables Report', desc: 'Pending balance tracking, debtor patient accounts, and one-click payment recovery.', icon: CircleAlert },
  { key: 'doctors', label: 'Doctor Referrals', title: 'Doctor Referral Performance Report', desc: 'Patient volume, gross billing, realized collections, and outstanding dues grouped by referring doctor.', icon: Stethoscope },
  { key: 'patients', label: 'Patient Report', title: 'Patient Activity & Demographics Report', desc: 'Patient registration trends, return visits, pathology & physiotherapy utilization, and financial history.', icon: Users },
  { key: 'pathology', label: 'Pathology Sales', title: 'Pathology Service & Package Sales Report', desc: 'Breakdown of individual diagnostic tests and comprehensive health packages sold across departments.', icon: FlaskConical },
  { key: 'physiotherapy', label: 'Physiotherapy', title: 'Physiotherapy & Rehabilitation Report', desc: 'Session attendance, protocol tracking, senior therapist scheduling, and rehabilitation value delivered.', icon: Activity },
  { key: 'panchakarma', label: 'Panchakarma', title: 'Panchakarma & Ayurvedic Care Report', desc: 'Session attendance, Ayurvedic detox protocols, Vaidya scheduling, and Panchakarma billing volume.', icon: Leaf },
  { key: 'payment-modes', label: 'Payment Modes', title: 'Payment Mode & Channel Distribution Report', desc: 'Analysis of UPI, cash, credit/debit card, and bank transfer receipts across clinic counters.', icon: Wallet },
  { key: 'discounts', label: 'Discount Report', title: 'Discounts & Concessions Audit Report', desc: 'Detailed inspection of percentage and flat concessions provided on billing invoices.', icon: Percent },
];

const PERIODS = [
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['this_week', 'This Week'],
  ['this_month', 'This Month'],
  ['last_month', 'Last Month'],
  ['this_quarter', 'This Quarter'],
  ['this_year', 'This Year'],
  ['all_time', 'All Time'],
  ['custom', 'Custom'],
];

const VALID_REPORT_KEYS = new Set(REPORT_TABS.map((t) => t.key));

export default function BusinessReports() {
  const { reportKey } = useParams();
  const navigate = useNavigate();
  const { openQuickReceivePayment, paymentModes, clinicSettings, activeCounterName, counters, addToast, canExport, triggerTablePrint, localReportPrinter } = useApp();

  const tab = VALID_REPORT_KEYS.has(reportKey) ? reportKey : 'sales';
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [printRows, setPrintRows] = useState(null);
  const [period, setPeriod] = useState(tab === 'outstanding' ? 'all_time' : 'this_month');
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().slice(0, 8) + '01');
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [search, setSearch] = useState('');
  const [doctorId, setDoctorId] = useState('all');
  const [status, setStatus] = useState('all');
  const [serviceType, setServiceType] = useState('all');
  const [mode, setMode] = useState('all');
  const [specialization, setSpecialization] = useState('all');
  const [category, setCategory] = useState('all');
  const [therapist, setTherapist] = useState('all');
  const [counterId, setCounterId] = useState('all');
  const [page, setPage] = useState(1);

  const [filterOptions, setFilterOptions] = useState({
    doctors: [],
    specializations: [],
    pathology_categories: [],
    therapists: [],
    session_statuses: [],
    invoice_statuses: [],
  });
  const [data, setData] = useState({ kpis: {}, items: [], total: 0, page: 1, pages: 1, showing_from: 0, showing_to: 0 });

  useEffect(() => {
    api.get('/reports/filter-options').then((res) => setFilterOptions(res.data || {})).catch(() => {});
  }, []);

  const activeMeta = REPORT_TABS.find((t) => t.key === tab) || REPORT_TABS[0];

  const buildParams = useCallback(() => {
    const p = new URLSearchParams({
      period,
      search,
      doctor_id: doctorId,
      status,
      service_type: serviceType,
      mode,
      specialization,
      category,
      therapist,
      counter_id: counterId,
      page: String(page),
    });
    if (period === 'custom') {
      p.set('from', fromDate);
      p.set('to', toDate);
    }
    return p;
  }, [period, fromDate, toDate, search, doctorId, status, serviceType, mode, specialization, category, therapist, counterId, page]);

  const loadReport = useCallback(async () => {
    try {
      const res = await api.get(`/reports/${tab}?${buildParams().toString()}`);
      setData(res.data);
    } catch {
      // ignore
    }
  }, [tab, buildParams]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  useEffect(() => {
    setData((prev) => ({ ...prev, items: [] }));
    setPrintRows(null);
    setPage(1);
    setSearch('');
    setDoctorId('all');
    setStatus('all');
    setServiceType('all');
    setMode('all');
    setSpecialization('all');
    setCategory('all');
    setTherapist('all');
    setCounterId('all');
    setPeriod(tab === 'outstanding' ? 'all_time' : 'this_month');
  }, [tab]);

  useEffect(() => {
    setPrintRows(null);
  }, [period, fromDate, toDate, search, doctorId, status, serviceType, mode, specialization, category, therapist, counterId]);

  const handleClearAll = () => {
    setPeriod('this_month');
    setSearch('');
    setDoctorId('all');
    setStatus('all');
    setCounterId('all');
    setServiceType('all');
    setMode('all');
    setSpecialization('all');
    setCategory('all');
    setTherapist('all');
    setPage(1);
  };

  const fetchAllFilteredRows = useCallback(async () => {
    const totalPages = Math.max(1, Number(data.pages) || 1);
    if (totalPages === 1 && Array.isArray(data.items)) {
      return data.items;
    }
    const base = buildParams();
    const requests = [];
    for (let p = 1; p <= totalPages; p += 1) {
      const pParams = new URLSearchParams(base);
      pParams.set('page', String(p));
      requests.push(api.get(`/reports/${tab}?${pParams.toString()}`));
    }
    const responses = await Promise.all(requests);
    return responses.flatMap((r) => (Array.isArray(r.data?.items) ? r.data.items : []));
  }, [data.pages, data.items, buildParams, tab]);

  const handleExportExcel = async () => {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      const res = await api.get(`/reports/${tab}/export-excel?${buildParams().toString()}`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `alfacare_${tab}_report.xlsx`;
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

  const selectedDoctorName =
    doctorId !== 'all' ? (filterOptions.doctors || []).find((d) => String(d.id) === String(doctorId))?.name || doctorId : '';

  const getReportFilterSummary = useCallback(
    (count) =>
      buildFilterSummary({
        period,
        fromDate,
        toDate,
        search,
        doctorName: selectedDoctorName,
        status,
        serviceType,
        mode,
        specialization,
        category,
        therapist,
        totalRecords: count,
      }),
    [period, fromDate, toDate, search, selectedDoctorName, status, serviceType, mode, specialization, category, therapist]
  );

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const allRows = await fetchAllFilteredRows();
      const schema = REPORT_SCHEMAS[tab];
      if (!schema) return;
      exportTableToPdf({
        companyName: clinicSettings?.clinic_name,
        title: activeMeta.title,
        filterSummary: getReportFilterSummary(allRows.length),
        printedBy: activeCounterName,
        columns: schema.columns,
        rows: allRows,
        filename: `alfacare_${tab}_report.pdf`,
      });
    } catch {
      addToast?.({ title: 'PDF Failed', message: 'Could not generate PDF report.', type: 'error' });
    } finally {
      setExportingPdf(false);
    }
  };

  const handlePrintReport = async () => {
    if (printing) return;
    setPrinting(true);
    try {
      const allRows = await fetchAllFilteredRows();
      setPrintRows(allRows);
      const schema = REPORT_SCHEMAS[tab];
      await triggerTablePrint({
        companyName: clinicSettings?.clinic_name,
        title: activeMeta.title,
        filterSummary: getReportFilterSummary(allRows.length),
        printedBy: activeCounterName,
        columns: schema?.columns || [],
        rows: allRows,
      });
    } catch {
      window.print();
    } finally {
      setPrinting(false);
    }
  };

  const doctors = filterOptions.doctors || [];
  const specsList = filterOptions.specializations || [];
  const { items = [] } = data;
  const activeSchema = REPORT_SCHEMAS[tab] || REPORT_SCHEMAS.sales;
  const schemaCols = activeSchema.columns || [];
  const summaryRow = computeSummaryRow(schemaCols, items, 'print');
  const lastColIdx = schemaCols.length - 1;
  const nowDt = new Date();
  const ddStr = String(nowDt.getDate()).padStart(2, '0');
  const mmmStr = nowDt.toLocaleString('en-US', { month: 'short' });
  const printedTimestamp = `${ddStr}/${mmmStr}/${nowDt.getFullYear()} ${nowDt.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })}`;

  const searchPlaceholder = {
    sales: 'Search invoice #, patient name, mobile...',
    collection: 'Search receipt #, invoice #, patient, ref...',
    outstanding: 'Search debtor patient name, mobile, invoice #...',
    doctors: 'Search doctor name, hospital, specialization...',
    patients: 'Search patient name, mobile, ID...',
    pathology: 'Search test name, code, category...',
    physiotherapy: 'Search patient name, therapist, package...',
    panchakarma: 'Search patient name, vaidya, protocol...',
    'payment-modes': 'Search receipt, invoice, patient, ref...',
    discounts: 'Search invoice #, patient...',
  }[tab];

  if (reportKey && !VALID_REPORT_KEYS.has(reportKey)) {
    return <Navigate to="/reports" replace />;
  }

  const rowsForPrint = printRows ?? items;

  return (
    <>
    <div className="space-y-4 report-screen-only">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">{activeMeta.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => navigate('/reports')}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-card hover:bg-accent text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Reports</span>
          </button>
          {canExport && (
            <>
              <button
                type="button"
                disabled={printing}
                onClick={handlePrintReport}
                title={localReportPrinter ? `Direct Print to ${localReportPrinter}` : 'Print Report Table'}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-card hover:bg-accent text-xs font-semibold disabled:opacity-60"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{printing ? 'Preparing...' : 'Print'}</span>
              </button>
              <button
                type="button"
                disabled={exportingExcel}
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-card hover:bg-accent text-xs font-semibold text-emerald-700 dark:text-emerald-400 disabled:opacity-60"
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

      {/* Period & Filter Panel */}
      <div className="rounded-xl border border-border/80 bg-card p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-muted-foreground mr-1">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              <span>Period:</span>
            </span>
            {PERIODS.map(([key, lbl]) => (
              <button
                key={key}
                type="button"
                onClick={() => { setPeriod(key); setPage(1); }}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                  period === key
                    ? 'bg-primary text-primary-foreground shadow-2xs'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Clear All</span>
          </button>
        </div>

        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-muted-foreground">From:</span>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2 text-xs" />
            <span className="font-semibold text-muted-foreground">To:</span>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2 text-xs" />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder={searchPlaceholder}
              className="w-full h-8 rounded-md border border-input bg-background pl-8 pr-3 text-xs"
            />
          </div>

          {tab === 'sales' && (
            <>
              <select value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Referring Doctors</option>
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Payment Statuses</option>
                {(filterOptions.invoice_statuses || []).map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <select value={serviceType} onChange={(e) => { setServiceType(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Service Types</option>
                <option value="pathology_test">Pathology Tests</option>
                <option value="pathology_package">Pathology Packages</option>
                <option value="physio_therapy">Physio Therapies</option>
                <option value="physio_package">Physio Packages</option>
                <option value="panchakarma_treatment">Panchakarma Treatments</option>
                <option value="panchakarma_package">Panchakarma Packages</option>
              </select>
              {counters.length > 0 && (
                <select value={counterId} onChange={(e) => { setCounterId(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                  <option value="all">All Counters</option>
                  {counters.map((c) => <option key={c.id} value={String(c.id)}>{c.name} ({c.code})</option>)}
                </select>
              )}
            </>
          )}

          {(tab === 'collection' || tab === 'payment-modes') && (
            <>
              <select value={mode} onChange={(e) => { setMode(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Payment Modes</option>
                {(paymentModes || []).map((m) => (
                  <option key={m.id} value={m.name}>{m.name}</option>
                ))}
              </select>
              {counters.length > 0 && (
                <select value={counterId} onChange={(e) => { setCounterId(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                  <option value="all">All Counters</option>
                  {counters.map((c) => <option key={c.id} value={String(c.id)}>{c.name} ({c.code})</option>)}
                </select>
              )}
              {tab === 'collection' && (
                <select value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                  <option value="all">All Referring Doctors</option>
                  {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              )}
            </>
          )}

          {tab === 'outstanding' && (
            <>
              <select value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Referring Doctors</option>
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Outstanding (Partial &amp; Unpaid)</option>
                <option value="PARTIAL">PARTIAL (Partially Paid)</option>
                <option value="UNPAID">UNPAID (Zero Paid)</option>
              </select>
            </>
          )}

          {tab === 'doctors' && (
            <select value={specialization} onChange={(e) => { setSpecialization(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
              <option value="all">All Specializations</option>
              {specsList.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          )}

          {tab === 'patients' && (
            <>
              <select value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Referral Doctors</option>
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={serviceType} onChange={(e) => { setServiceType(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Services</option>
                <option value="pathology">Has Pathology Orders</option>
                <option value="physio">Has Physio Sessions</option>
                <option value="panchakarma">Has Panchakarma Sessions</option>
              </select>
            </>
          )}

          {tab === 'pathology' && (
            <>
              <select value={serviceType} onChange={(e) => { setServiceType(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Types</option>
                <option value="Test">Individual Tests</option>
                <option value="Package">Health Packages</option>
              </select>
              <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Categories</option>
                {(filterOptions.pathology_categories || []).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Referring Doctors</option>
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </>
          )}

          {(tab === 'physiotherapy' || tab === 'panchakarma') && (
            <>
              <select value={therapist} onChange={(e) => { setTherapist(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Therapists</option>
                {((tab === 'panchakarma' ? filterOptions.panchakarma_therapists : filterOptions.therapists) || []).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
                <option value="all">All Session Statuses</option>
                {(filterOptions.session_statuses || []).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </>
          )}

          {tab === 'discounts' && (
            <select value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setPage(1); }} className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold">
              <option value="all">All Referring Doctors</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          )}
        </div>
      </div>

      {/* Clean Paper Report View */}
      <div className="rounded-lg border border-border bg-white text-black p-5 shadow-xs space-y-2">
        <div className="text-center">
          <div className="text-base font-bold uppercase tracking-wide text-black">
            {safeText(clinicSettings?.clinic_name, 'ALFA CARE PATHOLOGY & PHYSIOTHERAPY')}
          </div>
          <div className="text-sm font-bold text-black mt-0.5">
            {activeMeta.title}
          </div>
        </div>

        <div className="font-mono text-[11px] text-black pt-1">
          {getReportFilterSummary(data.total ?? items.length)}
        </div>

        <div className="overflow-x-auto">
          <table className={`w-full border-collapse text-black bg-white ${schemaCols.length >= 10 ? 'text-[11px]' : 'text-xs'}`}>
            <thead>
              <tr className="bg-[#cccccc] text-black">
                {schemaCols.map((col) => (
                  <th
                    key={col.key}
                    className={`py-1.5 ${schemaCols.length >= 10 ? 'px-1.5' : 'px-2.5'} font-bold text-black ${
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                    }`}
                  >
                    {col.header}
                  </th>
                ))}
                {tab === 'outstanding' && (
                  <th className={`py-1.5 ${schemaCols.length >= 10 ? 'px-1.5' : 'px-2.5'} font-bold text-black text-center whitespace-nowrap`}>Action</th>
                )}
              </tr>
            </thead>
            <tbody>
              {items.length > 0 ? (
                items.map((r, rIdx) => (
                  <tr key={r.invoice_id ?? r.id ?? r.receipt_no ?? r.code ?? rIdx} className="bg-white hover:bg-slate-50">
                    {schemaCols.map((col, cIdx) => {
                      const isBoldLast = cIdx === lastColIdx && (col.kind === 'currency' || col.kind === 'int' || col.sum);
                      const isNumOrCode = col.kind === 'currency' || col.kind === 'int' || col.kind === 'status';
                      return (
                        <td
                          key={col.key}
                          className={`py-1 ${schemaCols.length >= 10 ? 'px-1.5' : 'px-2.5'} text-black align-middle ${
                            col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                          } ${col.kind === 'currency' || col.kind === 'int' ? 'tabular-nums' : ''} ${
                            isBoldLast ? 'font-bold' : ''
                          } ${col.wide ? 'whitespace-normal max-w-[165px]' : isNumOrCode ? 'whitespace-nowrap' : ''}`}
                        >
                          {formatReportCell(r, col, 'print')}
                        </td>
                      );
                    })}
                    {tab === 'outstanding' && (
                      <td className={`py-1 ${schemaCols.length >= 10 ? 'px-1.5' : 'px-2.5'} text-center whitespace-nowrap`}>
                        <button
                          type="button"
                          onClick={() => openQuickReceivePayment(r, loadReport)}
                          className="px-2 py-0.5 rounded border border-black text-[11px] font-bold hover:bg-black hover:text-white transition-colors"
                        >
                          Collect
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={schemaCols.length + (tab === 'outstanding' ? 1 : 0)}
                    className="py-8 text-center italic text-slate-500"
                  >
                    No records found matching the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
            {summaryRow && (
              <tfoot>
                <tr className="bg-white font-bold text-black border-t-[1.5px] border-b-[1.5px] border-black">
                  {summaryRow.map((val, cIdx) => (
                    <td
                      key={cIdx}
                      className={`py-1.5 ${schemaCols.length >= 10 ? 'px-1.5' : 'px-2.5'} text-black border-t-[1.5px] border-b-[1.5px] border-black whitespace-nowrap ${
                        schemaCols[cIdx]?.align === 'right'
                          ? 'text-right'
                          : schemaCols[cIdx]?.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                      } ${schemaCols[cIdx]?.kind === 'currency' || schemaCols[cIdx]?.kind === 'int' ? 'tabular-nums' : ''}`}
                    >
                      {val}
                    </td>
                  ))}
                  {tab === 'outstanding' && (
                    <td className={`py-1.5 ${schemaCols.length >= 10 ? 'px-1.5' : 'px-2.5'} border-t-[1.5px] border-b-[1.5px] border-black`} />
                  )}
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <div className="border-t border-black pt-2 mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-black">
          <span>
            Printed By : {safeText(activeCounterName, 'Counter 1')} on {printedTimestamp}
          </span>
          <span className="font-mono">
            Page {data.page || 1} of {data.pages || 1}
          </span>
        </div>

        {/* Pagination Footer */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div>
            Showing <strong className="text-black">{data.showing_from}</strong> to{' '}
            <strong className="text-black">{data.showing_to}</strong> of{' '}
            <strong className="text-black">{data.total}</strong> records
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={data.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 px-2.5 rounded border border-slate-300 bg-white text-black hover:bg-slate-100 disabled:opacity-40 font-semibold"
            >
              Prev
            </button>
            <span className="font-mono font-bold text-black">
              {data.page} / {data.pages}
            </span>
            <button
              type="button"
              disabled={data.page >= data.pages}
              onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
              className="h-7 px-2.5 rounded border border-slate-300 bg-white text-black hover:bg-slate-100 disabled:opacity-40 font-semibold"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>

    <ReportPrintSheet
      companyName={clinicSettings?.clinic_name}
      title={activeMeta.title}
      filterSummary={getReportFilterSummary(rowsForPrint.length)}
      printedBy={activeCounterName}
      columns={activeSchema.columns}
      rows={rowsForPrint}
    />
    </>
  );
}
