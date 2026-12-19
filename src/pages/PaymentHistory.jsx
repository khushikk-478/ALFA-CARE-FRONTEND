import React, { useState, useEffect, useCallback } from 'react';
import { Search, Printer } from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/format';
import { useApp } from '../context/AppContext';
import DeleteButton from '../components/common/DeleteButton';
import DeleteAllButton from '../components/common/DeleteAllButton';
import TableExportActions from '../components/common/TableExportActions';

export default function PaymentHistory() {
  const { setReceiptModal, paymentModes, counters } = useApp();
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('all');
  const [counterId, setCounterId] = useState('all');
  const [data, setData] = useState({ kpis: {}, items: [] });

  const loadPayments = useCallback(async () => {
    try {
      const res = await api.get(
        `/payments?search=${encodeURIComponent(search)}&mode=${encodeURIComponent(mode)}&counter_id=${encodeURIComponent(counterId)}`
      );
      setData(res.data);
    } catch {
      // ignore
    }
  }, [search, mode, counterId]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const { kpis, items } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              Payment Transactions &amp; Receipt Ledger
            </h1>
            <span className="px-2 py-0.5 rounded-md border border-border bg-card text-xs font-bold">
              {kpis.total_count ?? 0} Settlements
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Audit trail of individual cash, UPI, and card settlements with instant receipt re-printing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DeleteAllButton
            moduleName="Payment Transactions Ledger"
            count={kpis.total_count ?? items.length}
            endpoint="/payments"
            onDeleted={loadPayments}
          />
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              TOTAL REALIZED COLLECTIONS
            </div>
            <div className="text-xl font-black font-mono text-emerald-700 dark:text-emerald-400">
              {formatINR(kpis.total_realized)}
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Mode Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {(kpis.mode_summaries || []).map((ms) => (
          <div
            key={ms.mode}
            className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 truncate">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: ms.color_hex || '#0d9488' }}
                />
                <span className="truncate">{(ms.mode || '').toUpperCase()}</span>
              </div>
              <div className="text-xl font-black font-mono mt-1">{formatINR(ms.total)}</div>
            </div>
            <span
              className="px-2 py-0.5 rounded text-[11px] font-bold shrink-0"
              style={{
                backgroundColor: `${ms.color_hex || '#0d9488'}1a`,
                color: ms.color_hex || '#0d9488',
              }}
            >
              {ms.count ?? 0} txns
            </span>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-border/80 bg-card p-3 shadow-2xs flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Receipt #, Invoice Ref, Patient Name, or Txn ID..."
            className="w-full h-9 rounded-md border border-primary/50 bg-background pl-9 pr-3 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            ['all', 'All Modes'],
            ...(paymentModes || []).map((m) => [m.name, m.short_label || m.name]),
          ].map(([key, lbl]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`h-8 px-3 rounded-md text-xs font-semibold border transition-all ${
                mode === key
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background text-muted-foreground border-border hover:bg-muted'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        {counters.length > 0 && (
          <select
            aria-label="Filter by Counter"
            data-testid="payments-counter-filter"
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
          title="Payment Collection History"
          filterSummary={[
            mode !== 'all' ? `Mode: ${mode}` : '',
            counterId !== 'all' ? `Counter: ${counters.find((c) => String(c.id) === counterId)?.name || counterId}` : '',
            search ? `Search: "${search}"` : '',
          ].filter(Boolean).join('  |  ')}
          columns={[
            { key: 'receipt_no', header: 'Receipt #', kind: 'text', align: 'left' },
            { key: 'date_str', header: 'Date', kind: 'date', align: 'center' },
            { key: 'time_str', header: 'Time', kind: 'time', align: 'center' },
            { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
            { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
            { key: 'invoice_no', header: 'Invoice Ref', kind: 'text', align: 'left' },
            { key: 'received_by', header: 'Counter', kind: 'text', align: 'center' },
            { key: 'amount', header: 'Amount Received', kind: 'currency', align: 'right', sum: true },
            { key: 'mode', header: 'Mode', kind: 'text', align: 'center' },
            { key: 'reference_id', header: 'Reference / Txn ID', kind: 'text', align: 'left' },
            { key: 'balance_after', header: 'Balance After', kind: 'currency', align: 'right', sum: true },
          ]}
          rows={items}
          filenameBase="alfacare_payment_history"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
              <tr>
                <th className="py-3 px-4 text-left font-bold">RECEIPT #</th>
                <th className="py-3 px-4 text-left font-bold">DATE &amp; TIME</th>
                <th className="py-3 px-4 text-left font-bold">PATIENT DETAILS</th>
                <th className="py-3 px-4 text-left font-bold">INVOICE REF</th>
                <th className="py-3 px-4 text-left font-bold">COUNTER</th>
                <th className="py-3 px-4 text-right font-bold">AMOUNT RECEIVED</th>
                <th className="py-3 px-4 text-center font-bold">MODE</th>
                <th className="py-3 px-4 text-left font-bold">REFERENCE / TXN ID</th>
                <th className="py-3 px-4 text-right font-bold">BALANCE AFTER</th>
                <th className="py-3 px-4 text-right font-bold">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {items.map((p) => (
                <tr key={p.id} className="hover:bg-muted/25">
                  <td className="py-3 px-4 font-mono font-bold text-foreground">{p.receipt_no}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-semibold text-foreground">{p.date_str}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{p.time_str}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground">{p.patient_name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{p.patient_mobile}</div>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => setReceiptModal({ open: true, invoiceId: p.invoice_id, paymentId: p.id })}
                      className="font-mono font-bold text-primary hover:underline"
                    >
                      {p.invoice_no}
                    </button>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold text-muted-foreground">
                    {p.received_by || 'Counter 1'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">{formatINR(p.amount)}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded border border-border bg-muted/40 text-[10px] font-bold uppercase">
                      {p.mode}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-muted-foreground">{p.reference_id}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatINR(p.balance_after)}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReceiptModal({ open: true, invoiceId: p.invoice_id, paymentId: p.id })}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Receipt</span>
                      </button>
                      <DeleteButton
                        recordName={p.receipt_no}
                        recordDetails={`${p.patient_name} • ${formatINR(p.amount)} (${p.mode}) • Invoice ${p.invoice_no}`}
                        endpoint={`/payments/${p.id}`}
                        onDeleted={loadPayments}
                        title="Delete payment receipt"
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
