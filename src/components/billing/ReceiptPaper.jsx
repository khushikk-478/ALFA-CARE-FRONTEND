import React from 'react';
import { formatINR } from '../../utils/format';
import { useApp } from '../../context/AppContext';

export default function ReceiptPaper({ data, formatMode = 'thermal', paperWidthMm = 80, compact = false }) {
  const { clinicSettings } = useApp();
  if (!data) return null;

  const clinicName = clinicSettings?.clinic_name || 'ALFA CARE CLINIC';
  const branchLabel = clinicSettings?.branch_label || '';
  const address = clinicSettings?.address || '';
  const phone = clinicSettings?.phone || '';
  const gstin = clinicSettings?.gstin || '';
  const showDoctor = clinicSettings?.show_doctor_on_receipt ?? true;
  const footerText = clinicSettings?.receipt_footer || 'Thank you for visiting!';
  const operatorName = clinicSettings?.operator_name || data.operator || 'Counter 1';
  const isPaid = Number(data.balance_due || 0) <= 0;
  const taxableAmount = Number(
    data.taxable_amount ?? Math.max(0, Number(data.subtotal || 0) - Number(data.discount_amount || 0))
  );
  const taxBreakdown = Array.isArray(data.tax_breakdown)
    ? data.tax_breakdown.filter((g) => Number(g.gst_rate || 0) > 0)
    : [];

  if (formatMode === 'thermal') {
    const is58 = Number(paperWidthMm) === 58;
    return (
      <div
        className={`print-receipt-sheet bg-white text-slate-950 font-mono text-[11px] leading-snug border border-slate-200 shadow-sm mx-auto ${
          is58
            ? 'w-[224px] p-2.5 text-[10px]'
            : compact
            ? 'w-full max-w-[300px] p-3.5'
            : 'w-[302px] p-4'
        }`}
      >
        {/* Clinic Top */}
        <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2 space-y-0.5">
          {clinicSettings?.logo_data_url && (
            <img
              src={clinicSettings.logo_data_url}
              alt={clinicName}
              className="h-9 w-9 object-contain mx-auto mb-1"
            />
          )}
          <div className="font-black text-xs uppercase tracking-tight">{clinicName}</div>
          {branchLabel && branchLabel.toLowerCase() !== clinicName.toLowerCase() && (
            <div className="text-[10px] text-slate-700">{branchLabel}</div>
          )}
          {address && <div className="text-[10px] text-slate-600">{address}</div>}
          {phone && <div className="text-[10px]">Ph: {phone}</div>}
          {gstin && <div className="text-[10px]">GSTIN: {gstin}</div>}
        </div>

        {/* Bill & Date */}
        <div className="space-y-0.5 border-b border-dashed border-slate-400 pb-2 mb-2 text-[10.5px]">
          <div className="flex justify-between">
            <span>
              Dept: <strong>{(data.department || 'Common').toUpperCase()}</strong>
            </span>
            <span>{data.date_slash}</span>
          </div>
          <div className="flex justify-between">
            <span>
              Receipt: <strong>{data.receipt_no}</strong>
            </span>
            <span>{data.time_str}</span>
          </div>
          <div className="flex justify-between">
            <span>
              Invoice: <strong>{data.invoice_no}</strong>
            </span>
          </div>
        </div>

        {/* Patient & Doctor */}
        <div className="space-y-0.5 border-b border-dashed border-slate-400 pb-2 mb-2 text-[10.5px]">
          <div className="font-bold">
            {data.patient.name} ({data.patient.code})
          </div>
          <div>
            {data.patient.age}Y / {data.patient.gender} • Ph: {data.patient.mobile}
          </div>
          {showDoctor && <div>Dr: {data.doctor.name}</div>}
        </div>

        {/* Items */}
        <div className="flex justify-between font-bold border-b border-dashed border-slate-400 pb-1 mb-1.5 text-[10px]">
          <span>ITEM</span>
          <span>AMOUNT</span>
        </div>
        <div className="space-y-1.5 border-b border-dashed border-slate-400 pb-2 mb-2">
          {data.items.map((it, idx) => (
            <div key={idx}>
              <div className="font-bold text-[11px]">
                {it.name}
                {data.department === 'Common' && it.department && (
                  <span className="ml-1 text-[9px] font-semibold text-slate-600">[{it.department}]</span>
                )}
              </div>
              <div className="flex justify-between text-[10px] text-slate-700">
                <span>
                  {it.quantity} x {formatINR(it.unit_price)}
                  {Number(it.gst_rate || 0) > 0 ? ` • GST ${Number(it.gst_rate)}%` : ''}
                </span>
                <span className="font-bold text-slate-950">{formatINR(it.line_total)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="space-y-0.5 border-b border-dashed border-slate-400 pb-2 mb-2 text-[11px]">
          <div className="flex justify-between">
            <span>Service Amount</span>
            <span>{formatINR(data.subtotal)}</span>
          </div>
          {data.discount_amount > 0 && (
            <div className="flex justify-between">
              <span>Discount</span>
              <span>-{formatINR(data.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold">
            <span>Taxable Amount</span>
            <span>{formatINR(taxableAmount)}</span>
          </div>
          {taxBreakdown.map((g) => (
            <React.Fragment key={g.gst_rate}>
              <div className="flex justify-between text-[10.5px]">
                <span>CGST ({g.cgst_rate}%)</span>
                <span>{formatINR(g.cgst_amount)}</span>
              </div>
              <div className="flex justify-between text-[10.5px]">
                <span>SGST ({g.sgst_rate}%)</span>
                <span>{formatINR(g.sgst_amount)}</span>
              </div>
            </React.Fragment>
          ))}
          <div className="flex justify-between font-black text-xs pt-0.5">
            <span>GRAND TOTAL</span>
            <span>{formatINR(data.net_amount)}</span>
          </div>
          {data.previously_paid > 0 && (
            <div className="flex justify-between text-[10px]">
              <span>Prev Paid</span>
              <span>{formatINR(data.previously_paid)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold">
            <span>Paid ({data.mode_short})</span>
            <span>{formatINR(data.this_payment)}</span>
          </div>
          <div className="flex justify-between font-black text-xs pt-0.5">
            <span>BALANCE DUE</span>
            <span>{formatINR(data.balance_due)}</span>
          </div>
        </div>

        {/* Short Footer */}
        <div className="text-center text-[10px] space-y-0.5 pt-0.5">
          <div className="font-bold">{footerText}</div>
          <div className="text-slate-600">Counter: {operatorName}</div>
        </div>
      </div>
    );
  }

  // Simplified A4 Sheet (Easy to read, less clutter)
  return (
    <div
      className={`print-receipt-sheet bg-white text-slate-900 w-full rounded-lg border border-slate-200 shadow-sm mx-auto ${
        compact ? 'p-4 space-y-4 text-xs' : 'max-w-2xl p-7 space-y-5 text-xs'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-0.5">
          <h2 className={`${compact ? 'text-base' : 'text-xl'} font-black tracking-tight text-slate-900`}>
            {clinicName}
          </h2>
          {address && <p className="text-[11px] text-slate-600">{address}</p>}
          <p className="text-[11px] text-slate-600">
            {phone && <>Ph: <strong>{phone}</strong></>}
            {gstin && <> • GSTIN: <span className="font-mono font-semibold">{gstin}</span></>}
          </p>
        </div>

        <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
          <div className="h-10 w-10 rounded-lg border border-slate-200 p-1 overflow-hidden">
            <img
              src={clinicSettings?.logo_data_url || '/logo.png'}
              alt={clinicName}
              className="h-full w-full object-contain"
            />
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
              isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {isPaid ? 'PAID RECEIPT' : 'PARTIAL / DUE'}
          </span>
        </div>
      </div>

      {/* Patient & Receipt Info (Crisp 2-column grid) */}
      <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        <div className="space-y-0.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Patient</div>
          <div className="font-bold text-slate-900 text-sm">{data.patient.name}</div>
          <div className="text-[11px] text-slate-600">
            <span className="font-mono">{data.patient.code}</span> • {data.patient.age}Y / {data.patient.gender}
          </div>
          <div className="text-[11px] font-mono text-slate-600">Ph: {data.patient.mobile}</div>
          {showDoctor && (
            <div className="text-[11px] text-slate-700 pt-0.5">
              Doctor: <strong>{data.doctor.name}</strong>
            </div>
          )}
        </div>

        <div className="space-y-0.5 text-right">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Receipt Details</div>
          <div className="text-[11px]">
            Receipt: <strong className="font-mono text-slate-900">{data.receipt_no}</strong>
          </div>
          <div className="text-[11px]">
            Invoice: <strong className="font-mono text-slate-900">{data.invoice_no}</strong>
          </div>
          <div className="text-[11px] text-slate-600">
            {data.date_str} • {data.time_str}
          </div>
          <div className="text-[11px] font-semibold text-slate-700">
            Dept: <strong>{data.department || 'Common'}</strong> • Mode: {data.mode_short}
          </div>
        </div>
      </div>

      {/* Clean Items Table */}
      <table className="w-full text-xs border-collapse border border-slate-200">
        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
          <tr>
            <th className="py-2 px-2.5 text-left border-b border-slate-200">#</th>
            <th className="py-2 px-2.5 text-left border-b border-slate-200">Item</th>
            <th className="py-2 px-2.5 text-center border-b border-slate-200">Qty</th>
            <th className="py-2 px-2.5 text-right border-b border-slate-200">Rate</th>
            <th className="py-2 px-2.5 text-right border-b border-slate-200">Amount</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, idx) => (
            <tr key={idx} className="border-b border-slate-100">
              <td className="py-2 px-2.5 text-slate-500">{idx + 1}</td>
              <td className="py-2 px-2.5">
                <div className="font-bold text-slate-900">{it.name}</div>
                <div className="text-[10px] font-mono text-slate-500">
                  {it.code}
                  {data.department === 'Common' && it.department ? ` • ${it.department}` : ''}
                  {Number(it.gst_rate || 0) > 0 ? ` • GST ${Number(it.gst_rate)}%` : ''}
                </div>
              </td>
              <td className="py-2 px-2.5 text-center font-mono">{it.quantity}</td>
              <td className="py-2 px-2.5 text-right font-mono">{formatINR(it.unit_price)}</td>
              <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900">{formatINR(it.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals Summary */}
      <div className="flex justify-end">
        <div className="w-64 space-y-1 text-xs rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex justify-between text-slate-600">
            <span>Service Amount</span>
            <span className="font-mono">{formatINR(data.subtotal)}</span>
          </div>
          {data.discount_amount > 0 && (
            <div className="flex justify-between text-amber-700">
              <span>Discount</span>
              <span className="font-mono">-{formatINR(data.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold text-slate-800 pt-1 border-t border-slate-200">
            <span>Taxable Amount</span>
            <span className="font-mono">{formatINR(taxableAmount)}</span>
          </div>
          {taxBreakdown.map((g) => (
            <React.Fragment key={g.gst_rate}>
              <div className="flex justify-between text-slate-600">
                <span>CGST ({g.cgst_rate}%)</span>
                <span className="font-mono">{formatINR(g.cgst_amount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>SGST ({g.sgst_rate}%)</span>
                <span className="font-mono">{formatINR(g.sgst_amount)}</span>
              </div>
            </React.Fragment>
          ))}
          <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
            <span>Grand Total</span>
            <span className="font-mono">{formatINR(data.net_amount)}</span>
          </div>
          <div className="flex justify-between text-emerald-700 font-bold">
            <span>Paid ({data.mode_short})</span>
            <span className="font-mono">{formatINR(data.total_paid)}</span>
          </div>
          <div
            className={`flex justify-between font-black pt-1 border-t border-slate-200 ${
              data.balance_due > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            <span>Balance Due</span>
            <span className="font-mono">{formatINR(data.balance_due)}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-3 border-t border-slate-200">
        <span>{footerText}</span>
        <span className="font-semibold text-slate-700">Counter: {operatorName}</span>
      </div>
    </div>
  );
}
