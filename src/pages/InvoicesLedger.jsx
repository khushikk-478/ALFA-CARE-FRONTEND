import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Receipt,
  CheckCircle2,
  CircleAlert,
  Search,
  CirclePlus,
  CreditCard,
  Printer,
} from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/format';
import { useApp } from '../context/AppContext';
import DeleteButton from '../components/common/DeleteButton';
import DeleteAllButton from '../components/common/DeleteAllButton';
import TableExportActions from '../components/common/TableExportActions';

export default function InvoicesLedger() {
  const navigate = useNavigate();
  const { openQuickReceivePayment, setReceiptModal, counters } = useApp();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [department, setDepartment] = useState('all');
  const [counterId, setCounterId] = useState('all');
  const [data, setData] = useState({ kpis: {}, items: [] });

  const loadInvoices = useCallback(async () => {
    try {
      const res = await api.get(
        `/invoices?search=${encodeURIComponent(search)}&status=${status}&department=${encodeURIComponent(department)}&counter_id=${encodeURIComponent(counterId)}`
      );
      setData(res.data);
    } catch {
      // ignore
    }
  }, [search, status, department, counterId]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const { kpis, items } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 no-print">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              Billing &amp; Invoices Ledger
            </h1>
            <span className="px-2 py-0.5 rounded-md border border-border bg-card text-xs font-bold">
              {kpis.total_count ?? 0} Invoices
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track generated bills, payments, outstanding balances, and print receipts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DeleteAllButton
            moduleName="Billing & Invoices Ledger"
            count={kpis.total_count ?? items.length}
            endpoint="/invoices"
            onDeleted={loadInvoices}
          />
          <button
            type="button"
            onClick={() => navigate('/billing/new')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:bg-primary/90"
          >
            <CirclePlus className="h-4 w-4" />
            <span>New Bill</span>
            <kbd className="text-[9px] font-mono px-1 rounded bg-primary-foreground/20">F2</kbd>
          </button>
        </div>
      </div>

      {/* 3 KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 no-print">
        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">TOTAL INVOICED</div>
            <div className="text-2xl font-black font-mono mt-1">{formatINR(kpis.total_invoiced)}</div>
          </div>
          <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Receipt className="h-5 w-5" />
          </div>
        </div>
        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">COLLECTED</div>
            <div className="text-2xl font-black font-mono text-emerald-600 mt-1">{formatINR(kpis.total_collected)}</div>
          </div>
          <div className="h-10 w-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600">BALANCE DUE</div>
            <div className="text-2xl font-black font-mono text-rose-600 mt-1">{formatINR(kpis.total_receivables)}</div>
          </div>
          <div className="h-10 w-10 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <CircleAlert className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-border/80 bg-card p-3 shadow-2xs flex flex-wrap items-center gap-2.5 no-print">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Invoice #, Patient Name, or Mobile..."
            className="w-full h-9 rounded-md border border-primary/50 bg-background pl-9 pr-3 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {[
            ['all', 'All Invoices'],
            ['PAID', 'PAID'],
            ['PARTIAL', 'PARTIAL'],
            ['UNPAID', 'UNPAID'],
          ].map(([key, lbl]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatus(key)}
              className={`h-8 px-3 rounded-md text-xs font-semibold border transition-all ${
                status === key
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background text-muted-foreground border-border hover:bg-muted'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <select
          aria-label="Filter by Department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold"
        >
          <option value="all">All Departments</option>
          <option value="Common">Common Bill</option>
          <option value="Physiotherapy">Physiotherapy</option>
          <option value="Panchakarma">Panchakarma</option>
          <option value="Pathology">Pathology</option>
        </select>
        {counters.length > 0 && (
          <select
            aria-label="Filter by Counter"
            data-testid="invoices-counter-filter"
            value={counterId}
            onChange={(e) => setCounterId(e.target.value)}
            className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold"
          >
            <option value="all">All Counters</option>
            {counters.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        )}
        <TableExportActions
          title="Billing & Invoices Ledger"
          filterSummary={[
            department !== 'all' ? `Dept: ${department}` : '',
            counterId !== 'all' ? `Counter: ${counters.find((c) => String(c.id) === counterId)?.name || counterId}` : '',
            status !== 'all' ? `Status: ${status}` : '',
            search ? `Search: "${search}"` : '',
          ].filter(Boolean).join('  |  ')}
          columns={[
            { key: 'invoice_no', header: 'Invoice #', kind: 'text', align: 'left' },
            { key: 'department', header: 'Department', kind: 'text', align: 'center' },
            { key: 'counter_name', header: 'Counter', kind: 'text', align: 'center' },
            { key: 'date_str', header: 'Date', kind: 'date', align: 'center' },
            { key: 'time_str', header: 'Time', kind: 'time', align: 'center' },
            { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
            { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
            { key: 'doctor_name', header: 'Doctor Referral', kind: 'text', align: 'left' },
            { key: 'items_count', header: 'Items', kind: 'int', align: 'center', sum: true },
            { key: 'taxable_amount', header: 'Taxable', kind: 'currency', align: 'right', sum: true },
            { key: 'gst_amount', header: 'GST', kind: 'currency', align: 'right', sum: true },
            { key: 'net_amount', header: 'Net Bill', kind: 'currency', align: 'right', sum: true },
            { key: 'paid_amount', header: 'Paid', kind: 'currency', align: 'right', sum: true },
            { key: 'due_amount', header: 'Balance Due', kind: 'currency', align: 'right', sum: true },
            { key: 'status', header: 'Status', kind: 'status', align: 'center' },
          ]}
          rows={items}
          filenameBase="alfacare_invoices_ledger"
        />
      </div>

      {/* Full-Width Invoices Table */}
      <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
              <tr>
                <th className="py-3 px-4 text-left font-bold">INVOICE #</th>
                <th className="py-3 px-4 text-left font-bold">DEPARTMENT</th>
                <th className="py-3 px-4 text-left font-bold">COUNTER</th>
                <th className="py-3 px-4 text-left font-bold">DATE &amp; TIME</th>
                <th className="py-3 px-4 text-left font-bold">PATIENT DETAILS</th>
                <th className="py-3 px-4 text-left font-bold">DOCTOR REFERRAL</th>
                <th className="py-3 px-4 text-center font-bold">ITEMS</th>
                <th className="py-3 px-4 text-right font-bold">NET BILL (₹)</th>
                <th className="py-3 px-4 text-right font-bold">PAID (₹)</th>
                <th className="py-3 px-4 text-right font-bold">BALANCE DUE (₹)</th>
                <th className="py-3 px-4 text-center font-bold">STATUS</th>
                <th className="py-3 px-4 text-right font-bold">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {items.map((inv) => (
                <tr key={inv.id} className="hover:bg-muted/25 transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => navigate(`/billing/invoices/${inv.id}/receipt`)}
                      className="font-mono font-bold text-primary hover:underline"
                    >
                      {inv.invoice_no}
                    </button>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.department === 'Physiotherapy'
                          ? 'bg-violet-500/10 text-violet-700 dark:text-violet-300'
                          : inv.department === 'Panchakarma'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : inv.department === 'Pathology'
                          ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
                          : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {inv.department || 'Common'}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold text-muted-foreground">
                    {inv.counter_name || 'Counter 1'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-semibold text-foreground">{inv.date_str}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{inv.time_str}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground">{inv.patient_name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{inv.patient_mobile}</div>
                  </td>
                  <td className="py-3 px-4 text-primary font-medium">{inv.doctor_name}</td>
                  <td className="py-3 px-4 text-center font-mono">{inv.items_count}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap">
                    <div>{formatINR(inv.net_amount)}</div>
                    {Number(inv.gst_amount || 0) > 0 && (
                      <div className="text-[10px] font-normal text-muted-foreground">
                        Taxable {formatINR(inv.taxable_amount)} + GST {formatINR(inv.gst_amount)}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 whitespace-nowrap">
                    {formatINR(inv.paid_amount)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono font-bold whitespace-nowrap ${
                      inv.due_amount > 0 ? 'text-rose-600' : 'text-muted-foreground'
                    }`}
                  >
                    {formatINR(inv.due_amount)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {inv.due_amount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            openQuickReceivePayment(
                              {
                                invoice_id: inv.id,
                                invoice_no: inv.invoice_no,
                                patient_name: inv.patient_name,
                                patient_code: inv.patient_code,
                                patient_mobile: inv.patient_mobile,
                                total: inv.net_amount,
                                paid: inv.paid_amount,
                                due: inv.due_amount,
                              },
                              loadInvoices
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-500/40 bg-amber-500/5 text-amber-700 hover:bg-amber-500/15 text-[11px] font-bold"
                        >
                          <CreditCard className="h-3 w-3" />
                          <span>Pay</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setReceiptModal({ open: true, invoiceId: inv.id })}
                        title="Preview & Print Receipt"
                        aria-label="Preview Receipt"
                        className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      <DeleteButton
                        recordName={inv.invoice_no}
                        recordDetails={`${inv.patient_name} • Net ${formatINR(inv.net_amount)} (${inv.status})`}
                        endpoint={`/invoices/${inv.id}`}
                        onDeleted={loadInvoices}
                        title="Delete invoice"
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-xs text-muted-foreground">
                    No invoices match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
