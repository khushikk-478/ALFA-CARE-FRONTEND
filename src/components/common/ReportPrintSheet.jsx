import React from 'react';
import { computeSummaryRow, formatReportCell, safeText } from '../../utils/reportSchemas';

function alignClass(align) {
  if (align === 'right') return 'text-right';
  if (align === 'center') return 'text-center';
  return 'text-left';
}

function SingleTable({ columns, rows, emptyText, customSummaryRow }) {
  const summary = customSummaryRow || computeSummaryRow(columns, rows, 'print');
  const lastIdx = columns.length - 1;

  return (
    <table className="w-full border-collapse text-[11px] leading-snug text-black bg-white">
      <thead>
        <tr className="bg-[#cccccc] text-black">
          {columns.map((col) => (
            <th
              key={col.key}
              className={`px-2 py-1.5 font-bold text-black ${alignClass(col.align)}`}
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length > 0 ? (
          rows.map((row, rIdx) => (
            <tr key={row.id ?? row.invoice_id ?? row.code ?? rIdx} className="bg-white">
              {columns.map((col, cIdx) => {
                const isLastBold = cIdx === lastIdx && (col.kind === 'currency' || col.kind === 'int' || col.sum);
                return (
                  <td
                    key={col.key}
                    className={`px-2 py-1 align-middle text-black ${alignClass(col.align)} ${
                      col.kind === 'currency' || col.kind === 'int' ? 'tabular-nums' : ''
                    } ${isLastBold ? 'font-bold' : ''} ${col.wide ? 'whitespace-normal break-words max-w-[240px]' : ''}`}
                  >
                    {formatReportCell(row, col, 'print')}
                  </td>
                );
              })}
            </tr>
          ))
        ) : (
          <tr>
            <td
              colSpan={Math.max(1, columns.length)}
              className="px-3 py-5 text-center italic text-slate-600"
            >
              {emptyText}
            </td>
          </tr>
        )}
      </tbody>
      {summary && (
        <tfoot>
          <tr className="bg-white font-bold text-black border-t-[1.5px] border-b-[1.5px] border-black">
            {summary.map((val, cIdx) => (
              <td
                key={cIdx}
                className={`px-2 py-1.5 text-black border-t-[1.5px] border-b-[1.5px] border-black ${alignClass(columns[cIdx]?.align)} ${
                  columns[cIdx]?.kind === 'currency' || columns[cIdx]?.kind === 'int' ? 'tabular-nums' : ''
                }`}
              >
                {val}
              </td>
            ))}
          </tr>
        </tfoot>
      )}
    </table>
  );
}

export default function ReportPrintSheet({
  companyName,
  title,
  filterSummary = '',
  printedBy = 'Counter 1',
  columns = [],
  rows = [],
  emptyText = 'No records found matching the selected filters.',
  customSummaryRow = null,
  sections = null,
  orientation: forcedOrientation,
}) {
  const maxCols = sections
    ? Math.max(1, ...sections.map((s) => (s.columns || []).length))
    : Math.max(1, columns.length);
  const orientation = forcedOrientation || (maxCols >= 7 ? 'landscape' : 'portrait');
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mmm = d.toLocaleString('en-US', { month: 'short' });
  const yyyy = d.getFullYear();
  const printedAt = `${dd}/${mmm}/${yyyy} ${d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })}`;

  return (
    <div className="print-report-sheet hidden bg-white text-black">
      <style>{`@media print { @page { size: A4 ${orientation}; margin: 10mm; } }`}</style>

      <div className="pb-2 mb-1">
        <div className="text-center">
          <div className="text-base font-bold uppercase tracking-wide text-black">
            {safeText(companyName, 'Alfa Care Pathology & Physiotherapy')}
          </div>
          <h1 className="text-sm font-bold text-black mt-1">{title}</h1>
        </div>
        {filterSummary && (
          <div className="font-mono text-[10.5px] text-black mt-1.5 text-left">{filterSummary}</div>
        )}
      </div>

      {sections ? (
        <div className="space-y-5">
          {sections.map((sec, idx) => (
            <div key={idx} className="space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-black">{sec.title}</h2>
              <SingleTable
                columns={sec.columns || []}
                rows={sec.rows || []}
                emptyText={sec.emptyText || emptyText}
                customSummaryRow={sec.summaryRow || null}
              />
            </div>
          ))}
        </div>
      ) : (
        <SingleTable
          columns={columns}
          rows={rows}
          emptyText={emptyText}
          customSummaryRow={customSummaryRow}
        />
      )}

      <div className="border-t border-black mt-4 pt-1.5 flex items-center justify-between text-[10.5px] text-black">
        <span>
          Printed By : {safeText(printedBy, 'Counter 1')} on {printedAt}
        </span>
        <span className="font-mono">Page 1 of 1</span>
      </div>
    </div>
  );
}
