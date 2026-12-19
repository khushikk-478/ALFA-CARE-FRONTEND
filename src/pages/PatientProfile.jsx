import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  Printer,
  Receipt,
  CircleAlert,
  Phone,
  MapPin,
  Calendar,
  Stethoscope,
  User,
  FlaskConical,
  Activity,
  Leaf,
} from 'lucide-react';
import api from '../api/client';
import { formatINR, getInitials } from '../utils/format';
import { useApp } from '../context/AppContext';
import DeleteButton from '../components/common/DeleteButton';
import TableExportActions from '../components/common/TableExportActions';

export default function PatientProfile() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { openQuickReceivePayment, setReceiptModal } = useApp();

  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  const loadProfile = useCallback(async () => {
    try {
      const res = await api.get(`/patients/${patientId}`);
      setData(res.data);
    } catch {
      navigate('/patients');
    }
  }, [patientId, navigate]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (!data) {
    return <div className="py-16 text-center text-xs text-muted-foreground">Loading patient profile...</div>;
  }

  const {
    patient: p,
    pending_banner,
    physio_packages_progress = [],
    panchakarma_packages_progress = [],
    lab_orders = [],
    physio_sessions = [],
    panchakarma_sessions = [],
    invoices = [],
    payments = [],
  } = data;

  const openSettle = () => {
    if (!pending_banner) return;
    openQuickReceivePayment(
      {
        invoice_id: pending_banner.invoice_id,
        invoice_no: pending_banner.invoice_no,
        patient_name: p.full_name,
        patient_code: p.patient_code,
        patient_mobile: p.mobile,
        total: p.total_billed,
        paid: p.total_paid,
        due: pending_banner.due_amount,
      },
      loadProfile
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/patients')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Patients Directory</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {pending_banner && (
            <button
              type="button"
              onClick={openSettle}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs"
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>Receive Payment</span>
              <kbd className="text-[9px] font-mono px-1 rounded bg-white/20">F12</kbd>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (invoices[0]) setReceiptModal({ open: true, invoiceId: invoices[0].id, paymentId: payments[0]?.id || null });
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-card hover:bg-accent text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Receipt</span>
            <kbd className="text-[9px] font-mono px-1 rounded bg-muted">F11</kbd>
          </button>
          <button
            type="button"
            onClick={() => navigate(`/billing/new?patientId=${p.id}`)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90"
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Create New Bill</span>
            <kbd className="text-[9px] font-mono px-1 rounded bg-primary-foreground/20">F2</kbd>
          </button>
          <DeleteButton
            variant="button"
            recordName={p.full_name}
            recordDetails={`${p.patient_code} • ${p.mobile}`}
            endpoint={`/patients/${p.id}`}
            onDeleted={() => navigate('/patients')}
            title="Delete patient"
          />
        </div>
      </div>

      {/* Pending Balance Banner */}
      {pending_banner && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-rose-500/15 text-rose-600 flex items-center justify-center">
              <CircleAlert className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-rose-700 dark:text-rose-400">
                Pending Balance Due: {formatINR(pending_banner.due_amount)} on Invoice {pending_banner.invoice_no}
              </div>
              <div className="text-[11px] text-rose-600/80">
                Patient has unsettled balances. Settle now to prevent collection delay.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={openSettle}
            className="h-8 px-3.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs"
          >
            Settle ₹{Math.round(pending_banner.due_amount)} Now
          </button>
        </div>
      )}

      {/* Hero Patient Card */}
      <div className="rounded-xl border-t-4 border-t-primary border border-border/80 bg-card p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-xl bg-teal-900 text-white font-black text-lg flex items-center justify-center shrink-0">
            {getInitials(p.full_name)}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-foreground">{p.full_name}</h1>
              <span className="px-2 py-0.5 rounded bg-muted font-mono text-[11px] font-bold">{p.patient_code}</span>
              <span className="px-2 py-0.5 rounded bg-muted text-[11px] font-semibold text-muted-foreground">
                {p.age} Yrs • {p.gender}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-mono text-foreground font-semibold">
                <Phone className="h-3.5 w-3.5 text-primary" /> {p.mobile}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" /> {p.address || '—'}
              </span>
            </div>
            <div className="text-xs text-muted-foreground inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> Last Visit: {p.last_visit}
            </div>
            {p.referred_by_doctor_name && (
              <div className="text-xs text-primary font-semibold flex items-center gap-1 pt-0.5">
                <Stethoscope className="h-3.5 w-3.5" />
                <span>
                  Referred by: {p.referred_by_doctor_name} ({p.referred_by_doctor_spec})
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div className="rounded-lg border border-border/80 bg-muted/20 px-3.5 py-2.5 text-center">
            <div className="text-[10px] font-bold uppercase text-muted-foreground">TOTAL VISITS</div>
            <div className="text-lg font-black font-mono mt-0.5">{p.total_visits}</div>
          </div>
          <div className="rounded-lg border border-border/80 bg-muted/20 px-3.5 py-2.5 text-center">
            <div className="text-[10px] font-bold uppercase text-muted-foreground">TOTAL BILLED</div>
            <div className="text-lg font-black font-mono mt-0.5">{formatINR(p.total_billed)}</div>
          </div>
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3.5 py-2.5 text-center">
            <div className="text-[10px] font-bold uppercase text-emerald-700">TOTAL PAID</div>
            <div className="text-lg font-black font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
              {formatINR(p.total_paid)}
            </div>
          </div>
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 px-3.5 py-2.5 text-center">
            <div className="text-[10px] font-bold uppercase text-rose-600">OUTSTANDING</div>
            <div className="text-lg font-black font-mono text-rose-600 mt-0.5">{formatINR(p.outstanding)}</div>
          </div>
        </div>
      </div>

      {/* 5 Tabs */}
      <div className="inline-flex flex-wrap items-center rounded-lg bg-muted/60 p-1 border border-border/80 gap-1">
        {[
          ['overview', 'Overview', User],
          ['pathology', `Pathology (${lab_orders.length})`, FlaskConical],
          ['physio', `Physiotherapy (${physio_packages_progress.length} Pkgs)`, Activity],
          ['panchakarma', `Panchakarma (${panchakarma_packages_progress.length} Pkgs)`, Leaf],
          ['invoices', `Invoices (${invoices.length})`, Receipt],
          ['payments', `Payments & Receipts (${payments.length})`, CreditCard],
        ].map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === key
                ? 'bg-background text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
            <div>
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                <span>Physiotherapy Packages Entitlement &amp; Progress</span>
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Visual session tracking for purchased rehabilitation packages.
              </p>
            </div>
            {physio_packages_progress.length === 0 ? (
              <div className="text-xs text-muted-foreground py-4">No active rehabilitation packages.</div>
            ) : (
              physio_packages_progress.map((pkg) => (
                <div key={pkg.name} className="rounded-lg border border-border/80 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground">{pkg.name}</span>
                    <span className="font-bold text-primary">
                      {pkg.completed} / {pkg.total} Sessions Done
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${pkg.pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-emerald-600">Completed: {pkg.completed}</span>
                    <span className="text-amber-600">Remaining: {pkg.remaining} Sessions</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-3">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-primary" />
              <span>Clinical Case Notes &amp; Referral History</span>
            </h3>
            <div className="rounded-lg border border-border/80 p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">DOCTOR REFERRAL</div>
              <div className="text-xs font-bold text-foreground mt-1">
                {p.referred_by_doctor_name || 'Direct Walk-in'}
              </div>
              {p.referred_by_doctor_spec && (
                <div className="text-[11px] text-muted-foreground">
                  {p.referred_by_doctor_spec} • {p.referred_by_doctor_clinic}
                </div>
              )}
            </div>
            <div className="rounded-lg border border-border/80 p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">PATIENT MEDICAL NOTES</div>
              <div className="text-xs text-foreground mt-1">{p.medical_notes || 'No medical history recorded.'}</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'pathology' && (
        <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-primary" />
            <span>Pathology Orders &amp; Laboratory Test History</span>
          </h3>
          {lab_orders.length === 0 ? (
            <div className="text-xs text-muted-foreground py-4">No pathology orders found.</div>
          ) : (
            lab_orders.map((o) => (
              <div key={o.id} className="rounded-lg border border-border/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs">{o.order_no}</span>
                    <span className="text-xs text-muted-foreground">• {o.order_date}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 text-[10px] font-bold">
                      {o.status}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Amount: <strong className="font-mono text-foreground">{formatINR(o.amount)}</strong> (Linked Inv:{' '}
                    <span className="font-mono">{o.invoice_no}</span>)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptModal({ open: true, invoiceId: o.invoice_id, paymentId: null })}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print Receipt</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'physio' && (
        <div className="space-y-4">
          {physio_packages_progress.map((pkg) => (
            <div key={pkg.name} className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs max-w-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold">{pkg.name}</span>
                <span className="font-bold text-primary">{pkg.pct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: `${pkg.pct}%` }} />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-emerald-600">Completed: {pkg.completed}</span>
                <span className="text-amber-600">Remaining: {pkg.remaining}</span>
                <span className="text-muted-foreground">Total: {pkg.total}</span>
              </div>
            </div>
          ))}

          <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                <span>Rehabilitation Session Logs</span>
              </h3>
              <TableExportActions
                compact
                title={`${p.full_name} — Physio Session Logs`}
                filterSummary={`Patient ID: ${p.patient_code}`}
                columns={[
                  { key: 'session_label', header: 'Session #', kind: 'text', align: 'left' },
                  { key: 'date_time', header: 'Date & Time', kind: 'text', align: 'center' },
                  { key: 'therapist', header: 'Therapist', kind: 'text', align: 'left' },
                  { key: 'notes', header: 'Notes', kind: 'wrap', align: 'left', wide: true },
                  { key: 'status', header: 'Status', kind: 'status', align: 'center' },
                ]}
                rows={physio_sessions}
                filenameBase={`alfacare_${p.patient_code}_physio_logs`}
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 text-left font-bold">SESSION #</th>
                    <th className="py-2 text-left font-bold">DATE &amp; TIME</th>
                    <th className="py-2 text-left font-bold">THERAPIST</th>
                    <th className="py-2 text-left font-bold">NOTES</th>
                    <th className="py-2 text-right font-bold">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {physio_sessions.map((s) => (
                    <tr key={s.id} className="h-10">
                      <td className="font-semibold">{s.session_label}</td>
                      <td className="text-muted-foreground">{s.date_time}</td>
                      <td className="font-semibold">{s.therapist}</td>
                      <td className="text-muted-foreground">{s.notes}</td>
                      <td className="text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            s.status === 'COMPLETED'
                              ? 'bg-emerald-500/10 text-emerald-700'
                              : 'bg-blue-500/10 text-blue-700'
                          }`}
                        >
                          • {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'panchakarma' && (
        <div className="space-y-4">
          {panchakarma_packages_progress.map((pkg) => (
            <div key={pkg.name} className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs max-w-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold">{pkg.name}</span>
                <span className="font-bold text-primary">{pkg.pct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: `${pkg.pct}%` }} />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-emerald-600">Completed: {pkg.completed}</span>
                <span className="text-amber-600">Remaining: {pkg.remaining}</span>
                <span className="text-muted-foreground">Total: {pkg.total}</span>
              </div>
            </div>
          ))}

          <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Leaf className="h-4 w-4 text-primary" />
                <span>Panchakarma Treatment Session Logs</span>
              </h3>
              <TableExportActions
                compact
                title={`${p.full_name} — Panchakarma Session Logs`}
                filterSummary={`Patient ID: ${p.patient_code}`}
                columns={[
                  { key: 'session_label', header: 'Session #', kind: 'text', align: 'left' },
                  { key: 'date_time', header: 'Date & Time', kind: 'text', align: 'center' },
                  { key: 'therapist', header: 'Vaidya / Therapist', kind: 'text', align: 'left' },
                  { key: 'notes', header: 'Notes', kind: 'wrap', align: 'left', wide: true },
                  { key: 'status', header: 'Status', kind: 'status', align: 'center' },
                ]}
                rows={panchakarma_sessions}
                filenameBase={`alfacare_${p.patient_code}_panchakarma_logs`}
              />
            </div>
            {panchakarma_sessions.length === 0 ? (
              <div className="text-xs text-muted-foreground py-3">No Panchakarma sessions recorded.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                    <tr>
                      <th className="py-2 text-left font-bold">SESSION #</th>
                      <th className="py-2 text-left font-bold">DATE &amp; TIME</th>
                      <th className="py-2 text-left font-bold">VAIDYA / THERAPIST</th>
                      <th className="py-2 text-left font-bold">NOTES</th>
                      <th className="py-2 text-right font-bold">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {panchakarma_sessions.map((s) => (
                      <tr key={s.id} className="h-10">
                        <td className="font-semibold">{s.session_label}</td>
                        <td className="text-muted-foreground">{s.date_time}</td>
                        <td className="font-semibold">{s.therapist}</td>
                        <td className="text-muted-foreground">{s.notes}</td>
                        <td className="text-right">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              s.status === 'COMPLETED'
                                ? 'bg-emerald-500/10 text-emerald-700'
                                : 'bg-blue-500/10 text-blue-700'
                            }`}
                          >
                            • {s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Receipt className="h-4 w-4 text-primary" />
              <span>Invoice History</span>
            </h3>
            <TableExportActions
              compact
              title={`${p.full_name} — Invoice History`}
              filterSummary={`Patient ID: ${p.patient_code}`}
              columns={[
                { key: 'invoice_no', header: 'Invoice #', kind: 'text', align: 'left' },
                { key: 'department', header: 'Department', kind: 'text', align: 'center' },
                { key: 'date', header: 'Date', kind: 'date', align: 'center' },
                { key: 'net_amount', header: 'Net Total', kind: 'currency', align: 'right', sum: true },
                { key: 'paid_amount', header: 'Paid', kind: 'currency', align: 'right', sum: true },
                { key: 'due_amount', header: 'Outstanding', kind: 'currency', align: 'right', sum: true },
                { key: 'status', header: 'Status', kind: 'status', align: 'center' },
              ]}
              rows={invoices}
              filenameBase={`alfacare_${p.patient_code}_invoices`}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 text-left font-bold">INVOICE #</th>
                  <th className="py-2 text-left font-bold">DEPARTMENT</th>
                  <th className="py-2 text-left font-bold">DATE</th>
                  <th className="py-2 text-right font-bold">NET TOTAL</th>
                  <th className="py-2 text-right font-bold">PAID</th>
                  <th className="py-2 text-right font-bold">OUTSTANDING</th>
                  <th className="py-2 text-center font-bold">STATUS</th>
                  <th className="py-2 text-right font-bold">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="h-10">
                    <td className="font-mono font-bold">{inv.invoice_no}</td>
                    <td>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-foreground">
                        {inv.department || 'Common'}
                      </span>
                    </td>
                    <td className="text-muted-foreground">{inv.date}</td>
                    <td className="text-right font-mono font-bold">{formatINR(inv.net_amount)}</td>
                    <td className="text-right font-mono text-emerald-600 font-bold">{formatINR(inv.paid_amount)}</td>
                    <td className="text-right font-mono text-rose-600 font-bold">{formatINR(inv.due_amount)}</td>
                    <td className="text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-500/10 text-emerald-700'
                            : inv.status === 'PARTIAL'
                            ? 'bg-amber-500/10 text-amber-700'
                            : 'bg-rose-500/10 text-rose-600'
                        }`}
                      >
                        • {inv.status}
                      </span>
                    </td>
                    <td className="text-right space-x-2">
                      {inv.due_amount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            openQuickReceivePayment(
                              {
                                invoice_id: inv.id,
                                invoice_no: inv.invoice_no,
                                patient_name: p.full_name,
                                patient_code: p.patient_code,
                                patient_mobile: p.mobile,
                                total: inv.net_amount,
                                paid: inv.paid_amount,
                                due: inv.due_amount,
                              },
                              loadProfile
                            )
                          }
                          className="px-2 py-0.5 rounded border border-amber-500/40 text-amber-700 text-[10px] font-bold hover:bg-amber-500/10"
                        >
                          Pay
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setReceiptModal({ open: true, invoiceId: inv.id, paymentId: null })}
                        className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              <span>Payment Transactions &amp; Receipts</span>
            </h3>
            <TableExportActions
              compact
              title={`${p.full_name} — Payment Transactions`}
              filterSummary={`Patient ID: ${p.patient_code}`}
              columns={[
                { key: 'receipt_no', header: 'Receipt #', kind: 'text', align: 'left' },
                { key: 'date_time', header: 'Date / Time', kind: 'text', align: 'center' },
                { key: 'invoice_no', header: 'Invoice Ref', kind: 'text', align: 'left' },
                { key: 'amount', header: 'Amount Paid', kind: 'currency', align: 'right', sum: true },
                { key: 'mode', header: 'Mode', kind: 'text', align: 'center' },
                { key: 'reference_id', header: 'Reference', kind: 'text', align: 'left' },
                { key: 'balance_after', header: 'Balance Left', kind: 'currency', align: 'right', sum: true },
              ]}
              rows={payments}
              filenameBase={`alfacare_${p.patient_code}_payments`}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 text-left font-bold">RECEIPT #</th>
                  <th className="py-2 text-left font-bold">DATE / TIME</th>
                  <th className="py-2 text-left font-bold">INVOICE REF</th>
                  <th className="py-2 text-right font-bold">AMOUNT PAID</th>
                  <th className="py-2 text-left font-bold">MODE</th>
                  <th className="py-2 text-left font-bold">REFERENCE</th>
                  <th className="py-2 text-right font-bold">BALANCE LEFT</th>
                  <th className="py-2 text-right font-bold">PRINT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {payments.map((pay) => (
                  <tr key={pay.id} className="h-10">
                    <td className="font-mono font-bold">{pay.receipt_no}</td>
                    <td className="text-muted-foreground">{pay.date_time}</td>
                    <td className="font-mono">{pay.invoice_no}</td>
                    <td className="text-right font-mono font-bold text-emerald-600">{formatINR(pay.amount)}</td>
                    <td className="font-semibold uppercase text-[11px]">{pay.mode}</td>
                    <td className="font-mono text-muted-foreground">{pay.reference_id}</td>
                    <td className="text-right font-mono">{formatINR(pay.balance_after)}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setReceiptModal({ open: true, invoiceId: pay.invoice_id, paymentId: pay.id })}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold"
                      >
                        <Printer className="h-3 w-3" />
                        <span>Receipt</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
