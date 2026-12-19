import React, { useState, useEffect, useCallback } from 'react';
import { CircleAlert, Clock, Receipt, Search, CreditCard, Printer } from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/format';
import { useApp } from '../context/AppContext';
import DeleteButton from '../components/common/DeleteButton';
import TableExportActions from '../components/common/TableExportActions';

export default function OutstandingDues() {
  const { openQuickReceivePayment, setReceiptModal } = useApp();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [data, setData] = useState({ kpis: {}, items: [] });

  const loadOutstanding = useCallback(async () => {
    try {
      const res = await api.get(`/invoices?outstanding_only=true&search=${encodeURIComponent(search)}&status=${status}`);
      setData(res.data);
    } catch {
      // ignore
    }
  }, [search, status]);

  useEffect(() => {
    loadOutstanding();
  }, [loadOutstanding]);

  const { kpis, items } = data;

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            Outstanding Balances &amp; Receivables
          </h1>
          <span className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-bold">
            {kpis.pending_count ?? 0} Pending Invoices
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          Track unpaid and partially paid bills. Click Receive Payment to settle counter balances instantly.
        </p>
      </div>

      {/* 3 KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600">TOTAL OUTSTANDING BALANCE</div>
            <div className="text-2xl font-black font-mono text-rose-600 mt-1">{formatINR(kpis.total_receivables)}</div>
            <div className="text-[11px] text-rose-600/80 mt-0.5">Across {kpis.pending_count ?? 0} pending invoices</div>
          </div>
          <div className="h-10 w-10 rounded-full bg-rose-500/15 text-rose-600 flex items-center justify-center">
            <CircleAlert className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600">PARTIAL INVOICES COUNT</div>
            <div className="text-2xl font-black font-mono mt-1">{kpis.partial_count ?? 0}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {formatINR(kpis.partial_collected_sum, 0)} already collected partially
            </div>
          </div>
          <div className="h-10 w-10 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">100% UNPAID INVOICES</div>
            <div className="text-2xl font-black font-mono mt-1">{kpis.unpaid_count ?? 0}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Zero advance received yet</div>
          </div>
          <div className="h-10 w-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center">
            <Receipt className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-border/80 bg-card p-3 shadow-2xs flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search outstanding bills by Patient Name, Mobile, or Invoice #..."
            className="w-full h-9 rounded-md border border-primary/50 bg-background pl-9 pr-3 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {[
            ['all', `All Pending (${kpis.pending_count ?? 0})`],
            ['PARTIAL', 'Partial Only'],
            ['UNPAID', 'Unpaid Only'],
          ].map(([key, lbl]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatus(key)}
              className={`h-8 px-3 rounded-md text-xs font-semibold border transition-all ${
                status === key
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background text-muted-foreground border-border hover:bg-muted'
              } ${key === 'UNPAID' && status !== key ? 'text-rose-600 border-rose-500/30' : ''}`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <TableExportActions
          title="Outstanding Dues & Receivables"
          filterSummary={[
            status !== 'all' ? `Status: ${status}` : '',
            search ? `Search: "${search}"` : '',
          ].filter(Boolean).join('  |  ')}
          columns={[
            { key: 'patient_code', header: 'Patient ID', kind: 'text', align: 'center' },
            { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
            { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
            { key: 'invoice_no', header: 'Invoice #', kind: 'text', align: 'left' },
            { key: 'date_str', header: 'Date', kind: 'date', align: 'center' },
            { key: 'net_amount', header: 'Net Bill', kind: 'currency', align: 'right', sum: true },
            { key: 'paid_amount', header: 'Paid', kind: 'currency', align: 'right', sum: true },
            { key: 'due_amount', header: 'Outstanding', kind: 'currency', align: 'right', sum: true },
            { key: 'status', header: 'Status', kind: 'status', align: 'center' },
          ]}
          rows={items}
          filenameBase="alfacare_outstanding_dues"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
              <tr>
                <th className="py-3 px-4 text-left font-bold">PATIENT DETAILS</th>
                <th className="py-3 px-4 text-left font-bold">INVOICE #</th>
                <th className="py-3 px-4 text-left font-bold">DATE</th>
                <th className="py-3 px-4 text-right font-bold">NET BILL (₹)</th>
                <th className="py-3 px-4 text-right font-bold">PAID (₹)</th>
                <th className="py-3 px-4 text-right font-bold">OUTSTANDING (₹)</th>
                <th className="py-3 px-4 text-center font-bold">STATUS</th>
                <th className="py-3 px-4 text-right font-bold">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {items.map((inv) => (
                <tr key={inv.id} className="hover:bg-muted/25">
                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground">{inv.patient_name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">
                      {inv.patient_code} • {inv.patient_mobile}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => setReceiptModal({ open: true, invoiceId: inv.id, paymentId: null })}
                      className="font-mono font-bold text-primary hover:underline"
                    >
                      {inv.invoice_no}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">{inv.date_str}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold">{formatINR(inv.net_amount)}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">{formatINR(inv.paid_amount)}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">{formatINR(inv.due_amount)}</td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.status === 'PARTIAL' ? 'bg-amber-500/10 text-amber-700' : 'bg-rose-500/10 text-rose-600'
                      }`}
                    >
                      • {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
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
                            loadOutstanding
                          )
                        }
                        className="inline-flex items-center gap-1.5 h-7 px-3 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shadow-2xs"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        <span>Collect Payment</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setReceiptModal({ open: true, invoiceId: inv.id, paymentId: null })}
                        aria-label="Print Invoice"
                        className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                      <DeleteButton
                        recordName={inv.invoice_no}
                        recordDetails={`${inv.patient_name} • Due ${formatINR(inv.due_amount)} (${inv.status})`}
                        endpoint={`/invoices/${inv.id}`}
                        onDeleted={loadOutstanding}
                        title="Delete invoice"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
