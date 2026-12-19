import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { computeSummaryRow, formatReportCell, safeText } from './reportSchemas';

function formatGeneratedTimestamp() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mmm = d.toLocaleString('en-US', { month: 'short' });
  const yyyy = d.getFullYear();
  const timeStr = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return `${dd}/${mmm}/${yyyy} ${timeStr}`;
}

function buildColumnStyles(columns) {
  const styles = {};
  const lastIdx = columns.length - 1;
  columns.forEach((col, idx) => {
    const colStyle = {
      halign: col.align || 'left',
      valign: 'middle',
      overflow: 'linebreak',
    };
    if (col.wide) {
      colStyle.cellWidth = 'auto';
    }
    if (idx === lastIdx && (col.kind === 'currency' || col.kind === 'int' || col.sum)) {
      colStyle.fontStyle = 'bold';
    }
    styles[idx] = colStyle;
  });
  return styles;
}

function drawReportHeader(doc, { companyName, title, filterSummary, marginX, pageWidth }) {
  const company = safeText(companyName, 'Alfa Care Pathology & Physiotherapy').toUpperCase();
  const centerX = pageWidth / 2;
  let y = 14;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(0, 0, 0);
  doc.text(company, centerX, y, { align: 'center' });

  y += 6.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text(title, centerX, y, { align: 'center' });

  y += 6;
  if (filterSummary) {
    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    const wrapped = doc.splitTextToSize(filterSummary, pageWidth - marginX * 2);
    doc.text(wrapped, marginX, y);
    y += wrapped.length * 4;
  }

  return y + 1;
}

function drawPageFooters(doc, marginX, generatedAt, printedBy) {
  const totalPages = doc.getNumberOfPages();
  const who = safeText(printedBy, 'Counter 1');
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    const { width, height } = doc.internal.pageSize;
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.35);
    doc.line(marginX, height - 11.5, width - marginX, height - 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(0, 0, 0);
    doc.text(`Printed By : ${who} on ${generatedAt}`, marginX, height - 6.5);
    doc.setFont('courier', 'normal');
    doc.text(`Page ${p} of ${totalPages}`, width - marginX, height - 6.5, { align: 'right' });
  }
}

export function exportTableToPdf({
  companyName,
  title,
  filterSummary = '',
  printedBy = '',
  columns = [],
  rows = [],
  filename = 'alfacare_report.pdf',
  emptyText = 'No records found matching the selected period or filters.',
  orientation: forcedOrientation,
  customSummaryRow = null,
}) {
  const orientation = forcedOrientation || (columns.length >= 7 ? 'landscape' : 'portrait');
  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  const marginX = 10;
  const pageWidth = doc.internal.pageSize.getWidth();
  const generatedAt = formatGeneratedTimestamp();

  const startY = drawReportHeader(doc, {
    companyName,
    title,
    filterSummary,
    marginX,
    pageWidth,
  });

  const head = [columns.map((c) => c.header)];
  const body =
    rows.length > 0
      ? rows.map((row) => columns.map((col) => formatReportCell(row, col, 'pdf')))
      : [
          [
            {
              content: emptyText,
              colSpan: Math.max(1, columns.length),
              styles: { halign: 'center', fontStyle: 'italic', textColor: [100, 116, 139] },
            },
          ],
        ];

  const summary = customSummaryRow || computeSummaryRow(columns, rows, 'pdf');
  const fontSize = columns.length >= 11 ? 7 : columns.length >= 8 ? 7.8 : 8.5;

  autoTable(doc, {
    startY,
    head,
    body,
    foot: summary ? [summary] : undefined,
    showHead: 'everyPage',
    showFoot: 'lastPage',
    theme: 'plain',
    margin: { top: 12, right: marginX, bottom: 15, left: marginX },
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize,
      cellPadding: { top: 1.8, right: 2.2, bottom: 1.8, left: 2.2 },
      textColor: [0, 0, 0],
      fillColor: [255, 255, 255],
      lineWidth: 0,
      overflow: 'linebreak',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [204, 204, 204],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize,
      lineWidth: 0,
    },
    alternateRowStyles: {
      fillColor: [255, 255, 255],
    },
    footStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize,
      lineWidth: 0,
    },
    didDrawCell: (data) => {
      if (data.section === 'foot') {
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.45);
        doc.line(data.cell.x, data.cell.y, data.cell.x + data.cell.width, data.cell.y);
        doc.line(
          data.cell.x,
          data.cell.y + data.cell.height,
          data.cell.x + data.cell.width,
          data.cell.y + data.cell.height
        );
      }
    },
    columnStyles: buildColumnStyles(columns),
  });

  drawPageFooters(doc, marginX, generatedAt, printedBy);
  doc.save(filename);
}

export function exportMultiTablesToPdf({
  companyName,
  title,
  filterSummary = '',
  printedBy = '',
  sections = [],
  filename = 'alfacare_overview_report.pdf',
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const marginX = 10;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const generatedAt = formatGeneratedTimestamp();

  let currentY = drawReportHeader(doc, {
    companyName,
    title,
    filterSummary,
    marginX,
    pageWidth,
  });

  sections.forEach((sec, idx) => {
    if (idx > 0) {
      currentY = (doc.lastAutoTable?.finalY || currentY) + 8;
      if (currentY > pageHeight - 36) {
        doc.addPage();
        currentY = 14;
      }
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(sec.title, marginX, currentY);
    currentY += 3;

    const cols = sec.columns || [];
    const rows = sec.rows || [];
    const head = [cols.map((c) => c.header)];
    const body =
      rows.length > 0
        ? rows.map((row) => cols.map((col) => formatReportCell(row, col, 'pdf')))
        : [
            [
              {
                content: sec.emptyText || 'No records in this period.',
                colSpan: Math.max(1, cols.length),
                styles: { halign: 'center', fontStyle: 'italic', textColor: [100, 116, 139] },
              },
            ],
          ];
    const summary = sec.summaryRow || computeSummaryRow(cols, rows, 'pdf');

    autoTable(doc, {
      startY: currentY,
      head,
      body,
      foot: summary ? [summary] : undefined,
      showHead: 'everyPage',
      showFoot: 'lastPage',
      theme: 'plain',
      margin: { top: 12, right: marginX, bottom: 15, left: marginX },
      rowPageBreak: 'avoid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: { top: 1.8, right: 2.2, bottom: 1.8, left: 2.2 },
        textColor: [0, 0, 0],
        fillColor: [255, 255, 255],
        lineWidth: 0,
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: {
        fillColor: [204, 204, 204],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        lineWidth: 0,
      },
      alternateRowStyles: {
        fillColor: [255, 255, 255],
      },
      footStyles: {
        fillColor: [255, 255, 255],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        lineWidth: 0,
      },
      didDrawCell: (data) => {
        if (data.section === 'foot') {
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(0.45);
          doc.line(data.cell.x, data.cell.y, data.cell.x + data.cell.width, data.cell.y);
          doc.line(
            data.cell.x,
            data.cell.y + data.cell.height,
            data.cell.x + data.cell.width,
            data.cell.y + data.cell.height
          );
        }
      },
      columnStyles: buildColumnStyles(cols),
    });
  });

  drawPageFooters(doc, marginX, generatedAt, printedBy);
  doc.save(filename);
}
