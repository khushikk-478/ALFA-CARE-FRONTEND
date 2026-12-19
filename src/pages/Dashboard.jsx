import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Receipt,
  IndianRupee,
  CircleAlert,
  FlaskConical,
  Activity,
  Download,
  ChevronRight,
  CirclePlus,
  UserPlus,
  CreditCard,
  BarChart3,
} from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/format';
import { useApp } from '../context/AppContext';
import { exportMultiTablesToPdf } from '../utils/reportExport';
import { buildFilterSummary } from '../utils/reportSchemas';
import ReportPrintSheet from '../components/common/ReportPrintSheet';
import TableExportActions from '../components/common/TableExportActions';

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    setPatientModal,
    setDoctorModal,
    openQuickReceivePayment,
    refreshBadges,
    addToast,
    clinicSettings,
    activeCounterName,
    canExport,
    activePrintJob,
  } = useApp();

  const [range, setRange] = useState('today');
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().slice(0, 8) + '01');
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [chartRange, setChartRange] = useState('7d');
  const [data, setData] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      const params = new URLSearchParams({ range, chart_range: chartRange });
      if (range === 'custom') {
        params.set('from', fromDate);
        params.set('to', toDate);
      }
      const res = await api.get(`/dashboard?${params.toString()}`);
      setData(res.data);
    } catch {
      // ignore
    }
  }, [range, fromDate, toDate, chartRange]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCompleteSession = async (id) => {
    try {
      await api.patch(`/physiotherapy/sessions/${id}/status`, { status: 'COMPLETED' });
      addToast({ title: 'Session Completed', message: 'Physiotherapy session marked completed.', type: 'success' });
      loadDashboard();
      refreshBadges();
    } catch {
      addToast({ title: 'Error', message: 'Could not update session.', type: 'error' });
    }
  };

  const kpis = data?.kpis || {};
  const bars = data?.chart?.bars || [];
  const maxBar = Math.max(1, ...bars.map((b) => b.amount));

  const dashboardSections = [
    {
      title: 'Recent Transactions',
      columns: [
        { key: 'receipt_no', header: 'Receipt #', kind: 'text', align: 'left' },
        { key: 'patient_name', header: 'Patient', kind: 'text', align: 'left' },
        { key: 'amount', header: 'Amount', kind: 'currency', align: 'right', sum: true },
        { key: 'mode', header: 'Mode', kind: 'text', align: 'center' },
        { key: 'time', header: 'Time', kind: 'time', align: 'center' },
      ],
      rows: data?.recent_transactions || [],
      emptyText: 'No recent transactions in this period.',
    },
    {
      title: 'Outstanding Payments',
      columns: [
        { key: 'patient_name', header: 'Patient', kind: 'text', align: 'left' },
        { key: 'invoice_no', header: 'Invoice #', kind: 'text', align: 'left' },
        { key: 'total', header: 'Total', kind: 'currency', align: 'right', sum: true },
        { key: 'due', header: 'Due', kind: 'currency', align: 'right', sum: true },
      ],
      rows: data?.outstanding_payments || [],
      emptyText: 'No pending outstanding payments.',
    },
    {
      title: "Today's Physio Sessions",
      columns: [
        { key: 'patient_name', header: 'Patient', kind: 'text', align: 'left' },
        { key: 'therapist', header: 'Therapist', kind: 'text', align: 'left' },
        { key: 'time', header: 'Time', kind: 'time', align: 'center' },
        { key: 'status', header: 'Status', kind: 'status', align: 'center' },
      ],
      rows: data?.todays_sessions || [],
      emptyText: 'No sessions scheduled today.',
    },
    {
      title: 'Top Referring Doctors',
      columns: [
        { key: 'name', header: 'Doctor', kind: 'text', align: 'left' },
        { key: 'specialization', header: 'Specialization', kind: 'text', align: 'left' },
        { key: 'patients', header: 'Patients', kind: 'int', align: 'center', sum: true },
        { key: 'billing', header: 'Billing', kind: 'currency', align: 'right', sum: true },
        { key: 'collected', header: 'Collected', kind: 'currency', align: 'right', sum: true },
      ],
      rows: data?.top_doctors || [],
      emptyText: 'No doctor referral activity in this period.',
    },
  ];

  const dashboardFilterSummary = buildFilterSummary({ period: range, fromDate, toDate });

  const handleExportPdf = () => {
    exportMultiTablesToPdf({
      companyName: clinicSettings?.clinic_name,
      title: 'Dashboard Operational Tables Report',
      filterSummary: dashboardFilterSummary,
      printedBy: activeCounterName,
      sections: dashboardSections,
      filename: 'alfacare_dashboard_report.pdf',
    });
  };

  return (
    <>
    <div className="space-y-5 report-screen-only">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">Dashboard</h1>
            <span className="px-2 py-0.5 rounded-md border border-primary/30 bg-primary/10 text-primary text-[11px] font-bold">
              Live Counter
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Overview of your pathology and physiotherapy operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="flex h-8 rounded-md border border-input bg-card px-2.5 py-1 text-xs shadow-2xs font-bold text-foreground cursor-pointer"
          >
            <option value="today">Today ({data?.today_label || 'Today'})</option>
            <option value="yesterday">Yesterday ({data?.yesterday_label || 'Yesterday'})</option>
            <option value="this_week">This Week</option>
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="custom">Custom Range...</option>
          </select>

          {range === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-muted-foreground font-semibold">From:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 rounded-md border border-input bg-card px-2 text-xs"
              />
              <span className="text-muted-foreground font-semibold">To:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 rounded-md border border-input bg-card px-2 text-xs"
              />
            </div>
          )}

          {canExport && (
            <button
              type="button"
              title="Export business overview PDF"
              onClick={handleExportPdf}
              className="inline-flex items-center justify-center border border-input bg-background rounded-md px-3 h-8 gap-1.5 text-xs font-semibold shadow-2xs hover:bg-muted"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className="p-3 rounded-lg border border-border/80 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <span>PATIENTS</span>
            <Users className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="text-xl font-black font-mono text-foreground">{kpis.patients ?? 0}</div>
          <div className="text-[11px] font-semibold text-emerald-600">↗ +12% vs yesterday</div>
        </div>

        <div className="p-3 rounded-lg border border-border/80 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <span>BILLS</span>
            <Receipt className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="text-xl font-black font-mono text-foreground">{kpis.bills_count ?? 0}</div>
          <div className="text-[11px] font-mono text-muted-foreground">{formatINR(kpis.bills_total)}</div>
        </div>

        <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <span>COLLECTION</span>
            <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="text-xl font-black font-mono text-emerald-700 dark:text-emerald-400">
            {formatINR(kpis.collection_total)}
          </div>
          <div className="text-[11px] font-semibold text-emerald-600">↗ +8.4% growth</div>
        </div>

        <div className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <span>OUTSTANDING</span>
            <CircleAlert className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <div className="text-xl font-black font-mono text-rose-600 dark:text-rose-400">
            {formatINR(kpis.outstanding_total)}
          </div>
          <div className="text-[11px] font-semibold text-rose-600">{kpis.outstanding_count ?? 0} pending invoices</div>
        </div>

        <div className="p-3 rounded-lg border border-border/80 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <span>PATHOLOGY</span>
            <FlaskConical className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="text-xl font-black font-mono text-foreground">{kpis.pathology_orders ?? 0}</div>
          <div className="text-[11px] text-muted-foreground">orders in period</div>
        </div>

        <div className="p-3 rounded-lg border border-border/80 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <span>PHYSIOTHERAPY</span>
            <Activity className="h-3.5 w-3.5 text-indigo-500" />
          </div>
          <div className="text-xl font-black font-mono text-foreground">{kpis.physio_sessions ?? 0}</div>
          <div className="text-[11px] text-muted-foreground">sessions in period</div>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Collection Overview Chart */}
        <div className="rounded-xl border border-border/80 bg-card shadow-2xs p-4 lg:col-span-7 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="font-bold text-sm text-foreground tracking-tight">Collection Overview</h3>
              <p className="text-xs text-muted-foreground">Daily realized counter &amp; digital revenues</p>
            </div>
            <div className="flex items-center bg-muted/50 p-0.5 rounded-md border border-border/80">
              {[
                ['7d', '7 DAYS'],
                ['30d', '30 DAYS'],
                ['3m', '3 MONTHS'],
              ].map(([key, lbl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChartRange(key)}
                  className={`px-2.5 py-0.5 rounded text-[11px] font-bold transition-all uppercase ${
                    chartRange === key
                      ? 'bg-primary text-primary-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 mb-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">TOTAL COLLECTION</div>
              <div className="text-sm font-extrabold font-mono text-foreground">{formatINR(data?.chart?.total)}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">AVERAGE COLLECTION</div>
              <div className="text-sm font-extrabold font-mono text-foreground">{formatINR(data?.chart?.average)}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">HIGHEST DAY</div>
              <div className="text-sm font-extrabold text-primary">{data?.chart?.highest_day || '-'}</div>
            </div>
          </div>

          <div className="flex items-end justify-between gap-4 h-44 px-3 pt-4 border-b border-border/60">
            {bars.map((b, idx) => {
              const heightPct = b.amount > 0 ? Math.max(12, Math.round((b.amount / maxBar) * 100)) : 8;
              return (
                <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full group">
                  <div
                    title={`${b.fullLabel}: ${formatINR(b.amount)}`}
                    style={{ height: `${heightPct}%` }}
                    className="w-full max-w-[44px] rounded-t-md bg-teal-700/90 hover:bg-primary transition-colors"
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-4 px-3 pt-2 text-[11px] font-mono text-muted-foreground">
            {bars.map((b, idx) => (
              <div key={idx} className="flex-1 text-center truncate">{b.label}</div>
            ))}
          </div>
        </div>

        {/* Right Stack: Revenue by Service + Payment Mode Breakdown */}
        <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
          <div className="rounded-xl border border-border/80 bg-card shadow-2xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">REVENUE BY SERVICE</h3>
              <span className="font-mono font-bold text-sm text-foreground">
                {formatINR(data?.revenue_by_service?.total)}
              </span>
            </div>
            <div className="space-y-2.5">
              {(data?.revenue_by_service?.items || []).map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">{item.label}</span>
                    <span className="font-mono text-muted-foreground">
                      {formatINR(item.amount)} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.max(4, item.pct)}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border/80 bg-card shadow-2xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">PAYMENT MODE BREAKDOWN</h3>
              <span className="font-mono font-bold text-sm text-foreground">
                {formatINR(data?.payment_modes?.total)}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(data?.payment_modes?.items || []).map((pm) => (
                <div key={pm.mode} className="p-2.5 rounded-lg bg-muted/30 border border-border/60 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: pm.dot }} />
                    <span className="truncate">{pm.mode}</span>
                  </div>
                  <div className="text-xs font-extrabold font-mono text-foreground">{formatINR(pm.amount)}</div>
                  <div className="text-[10px] font-mono text-muted-foreground">({pm.pct}%)</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2x2 Operational Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Transactions */}
        <div className="rounded-xl border border-border/80 bg-card shadow-2xs p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-sm text-foreground tracking-tight">Recent Transactions</h3>
            <div className="flex items-center gap-2">
              <TableExportActions
                compact
                title="Dashboard — Recent Transactions"
                filterSummary={dashboardFilterSummary}
                columns={dashboardSections[0].columns}
                rows={dashboardSections[0].rows}
                filenameBase="alfacare_recent_transactions"
              />
              <button
                type="button"
                onClick={() => navigate('/billing/payments')}
                className="inline-flex items-center text-[11px] font-bold text-primary hover:underline gap-0.5"
              >
                <span>View All</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-[10px] uppercase text-muted-foreground border-b border-border/80">
                <tr>
                  <th className="py-2 text-left font-bold">RECEIPT #</th>
                  <th className="py-2 text-left font-bold">PATIENT</th>
                  <th className="py-2 text-right font-bold">AMOUNT</th>
                  <th className="py-2 text-center font-bold">MODE</th>
                  <th className="py-2 text-right font-bold">TIME</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {(data?.recent_transactions || []).map((t) => (
                  <tr key={t.id} className="h-8 hover:bg-muted/30">
                    <td className="font-mono font-semibold text-foreground">{t.receipt_no}</td>
                    <td className="font-medium text-foreground">{t.patient_name}</td>
                    <td className="text-right font-mono font-bold text-emerald-600">{formatINR(t.amount)}</td>
                    <td className="text-center">
                      <span className="px-1.5 py-0.5 rounded border border-border bg-muted/40 text-[10px] font-semibold">
                        {t.mode}
                      </span>
                    </td>
                    <td className="text-right font-mono text-muted-foreground">{t.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Outstanding Payments */}
        <div className="rounded-xl border border-border/80 bg-card shadow-2xs p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-foreground tracking-tight">Outstanding Payments</h3>
              <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 text-[10px] font-bold font-mono">
                {formatINR(kpis.outstanding_total)} Due
              </span>
            </div>
            <div className="flex items-center gap-2">
              <TableExportActions
                compact
                title="Dashboard — Outstanding Payments"
                filterSummary={dashboardFilterSummary}
                columns={dashboardSections[1].columns}
                rows={dashboardSections[1].rows}
                filenameBase="alfacare_dashboard_outstanding"
              />
              <button
                type="button"
                onClick={() => navigate('/billing/outstanding')}
                className="inline-flex items-center text-[11px] font-bold text-primary hover:underline gap-0.5"
              >
                <span>View All</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-[10px] uppercase text-muted-foreground border-b border-border/80">
                <tr>
                  <th className="py-2 text-left font-bold">PATIENT</th>
                  <th className="py-2 text-left font-bold">INVOICE #</th>
                  <th className="py-2 text-right font-bold">TOTAL</th>
                  <th className="py-2 text-right font-bold">DUE</th>
                  <th className="py-2 text-center font-bold">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {(data?.outstanding_payments || []).map((row) => (
                  <tr key={row.invoice_id} className="h-8 hover:bg-muted/30">
                    <td className="font-semibold text-foreground">{row.patient_name}</td>
                    <td className="font-mono text-muted-foreground">{row.invoice_no}</td>
                    <td className="text-right font-mono text-muted-foreground">{formatINR(row.total)}</td>
                    <td className="text-right font-mono font-bold text-rose-600">{formatINR(row.due)}</td>
                    <td className="text-center">
                      <button
                        type="button"
                        onClick={() => openQuickReceivePayment(row, loadDashboard)}
                        className="rounded-md h-5 px-2 text-[10px] font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-2xs"
                      >
                        Collect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Today's Physio Sessions */}
        <div className="rounded-xl border border-border/80 bg-card shadow-2xs p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-foreground tracking-tight">Today&apos;s Physio Sessions</h3>
              <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold">
                {kpis.physio_sessions ?? 0} Scheduled
              </span>
            </div>
            <div className="flex items-center gap-2">
              <TableExportActions
                compact
                title="Dashboard — Today's Physio Sessions"
                filterSummary={dashboardFilterSummary}
                columns={dashboardSections[2].columns}
                rows={dashboardSections[2].rows}
                filenameBase="alfacare_todays_physio_sessions"
              />
              <button
                type="button"
                onClick={() => navigate('/physiotherapy/sessions')}
                className="inline-flex items-center text-[11px] font-bold text-primary hover:underline gap-0.5"
              >
                <span>View All Sessions</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-[10px] uppercase text-muted-foreground border-b border-border/80">
                <tr>
                  <th className="py-2 text-left font-bold">PATIENT</th>
                  <th className="py-2 text-left font-bold">THERAPIST</th>
                  <th className="py-2 text-center font-bold">TIME</th>
                  <th className="py-2 text-center font-bold">STATUS</th>
                  <th className="py-2 text-center font-bold">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {(data?.todays_sessions || []).map((s) => (
                  <tr key={s.id} className="h-8 hover:bg-muted/30">
                    <td className="font-semibold text-foreground">{s.patient_name}</td>
                    <td className="text-muted-foreground">{s.therapist}</td>
                    <td className="text-center font-mono text-muted-foreground">{s.time}</td>
                    <td className="text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.status === 'COMPLETED'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${s.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-blue-500'}`} />
                        {s.status}
                      </span>
                    </td>
                    <td className="text-center">
                      {s.status === 'COMPLETED' ? (
                        <span className="text-[11px] text-muted-foreground">Done</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCompleteSession(s.id)}
                          className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 border border-emerald-500/20"
                        >
                          Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Referring Doctors */}
        <div className="rounded-xl border border-border/80 bg-card shadow-2xs p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-sm text-foreground tracking-tight">Top Referring Doctors</h3>
            <div className="flex items-center gap-2">
              <TableExportActions
                compact
                title="Dashboard — Top Referring Doctors"
                filterSummary={dashboardFilterSummary}
                columns={dashboardSections[3].columns}
                rows={dashboardSections[3].rows}
                filenameBase="alfacare_top_doctors"
              />
              <button
                type="button"
                onClick={() => navigate('/doctors')}
                className="inline-flex items-center text-[11px] font-bold text-primary hover:underline gap-0.5"
              >
                <span>View Referral Report</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-[10px] uppercase text-muted-foreground border-b border-border/80">
                <tr>
                  <th className="py-2 text-left font-bold">DOCTOR</th>
                  <th className="py-2 text-center font-bold">PATIENTS</th>
                  <th className="py-2 text-right font-bold">BILLING</th>
                  <th className="py-2 text-right font-bold">COLLECTED</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {(data?.top_doctors || []).map((d) => (
                  <tr key={d.id} className="h-9 hover:bg-muted/30">
                    <td>
                      <div className="font-semibold text-foreground">{d.name}</div>
                      <div className="text-[10px] text-muted-foreground">{d.specialization}</div>
                    </td>
                    <td className="text-center font-mono font-semibold">{d.patients}</td>
                    <td className="text-right font-mono">{formatINR(d.billing)}</td>
                    <td className="text-right font-mono font-bold text-emerald-600">{formatINR(d.collected)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Counter Quick Actions */}
      <div className="rounded-xl border border-border/80 bg-card shadow-2xs px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          COUNTER QUICK ACTIONS:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPatientModal({ open: true, patient: null, onSuccess: loadDashboard })}
            className="inline-flex items-center border border-input bg-background shadow-sm hover:bg-accent rounded-md px-3 h-7 text-xs font-semibold gap-1.5"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>New Patient [Ctrl+N]</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/billing/new')}
            className="inline-flex items-center shadow rounded-md px-3 h-7 text-xs font-bold bg-primary text-primary-foreground gap-1.5 hover:bg-primary/90"
          >
            <CirclePlus className="h-3.5 w-3.5" />
            <span>New Bill [F2]</span>
          </button>
          <button
            type="button"
            onClick={() => openQuickReceivePayment(null, loadDashboard)}
            className="inline-flex items-center border border-input bg-background shadow-sm hover:bg-accent rounded-md px-3 h-7 text-xs font-semibold gap-1.5"
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Receive Payment [F12]</span>
          </button>
          <button
            type="button"
            onClick={() => setDoctorModal({ open: true, doctor: null, onSuccess: loadDashboard })}
            className="inline-flex items-center border border-input bg-background shadow-sm hover:bg-accent rounded-md px-3 h-7 text-xs font-semibold gap-1.5"
          >
            <span>Add Doctor</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/billing/outstanding')}
            className="inline-flex items-center border border-input bg-background shadow-sm hover:bg-accent rounded-md px-3 h-7 text-xs font-semibold gap-1.5 text-rose-600"
          >
            <CircleAlert className="h-3.5 w-3.5" />
            <span>View Outstanding</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/reports')}
            className="inline-flex items-center border border-input bg-background shadow-sm hover:bg-accent rounded-md px-3 h-7 text-xs font-semibold gap-1.5 text-teal-700 dark:text-teal-400"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Reports</span>
          </button>
        </div>
      </div>
    </div>

    {!activePrintJob && (
      <ReportPrintSheet
        companyName={clinicSettings?.clinic_name}
        title="Dashboard Operational Tables Report"
        filterSummary={dashboardFilterSummary}
        printedBy={activeCounterName}
        sections={dashboardSections}
        orientation="portrait"
      />
    )}
    </>
  );
}
