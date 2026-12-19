export function safeText(val, fallback = '') {
  if (val === null || val === undefined) return fallback;
  const s = String(val).trim();
  if (!s || s === 'None' || s === 'null' || s === 'undefined' || s === 'NaN') return fallback;
  return s;
}

export function safeNum(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

export function formatPdfINR(amount, decimals = 2) {
  const num = safeNum(amount);
  return num.toFixed(decimals);
}

export function formatPrintINR(amount, decimals = 2) {
  const num = safeNum(amount);
  return num.toFixed(decimals);
}

export function formatReportCell(row, col, mode = 'print') {
  const raw = row?.[col.key];
  if (col.kind === 'currency') {
    return mode === 'pdf' ? formatPdfINR(raw, 2) : formatPrintINR(raw, 2);
  }
  if (col.kind === 'int') {
    return Math.round(safeNum(raw)).toLocaleString('en-IN');
  }
  if (col.kind === 'pct') {
    return `${Math.round(safeNum(raw) * 10) / 10}%`;
  }
  return safeText(raw, col.empty || '');
}

export function computeSummaryRow(columns, rows, mode = 'print') {
  if (!rows || rows.length === 0) return null;
  const hasSum = columns.some((c) => c.sum);
  if (!hasSum) return null;

  return columns.map((col, idx) => {
    if (idx === 0) return 'Grand total :';
    if (!col.sum) return '';
    const total = rows.reduce((acc, r) => acc + safeNum(r?.[col.key]), 0);
    if (col.kind === 'currency') {
      return mode === 'pdf' ? formatPdfINR(total, 2) : formatPrintINR(total, 2);
    }
    if (col.kind === 'int') {
      return Math.round(total).toLocaleString('en-IN');
    }
    return String(Math.round(total * 100) / 100);
  });
}

export const REPORT_SCHEMAS = {
  sales: {
    title: 'Sales & Billing Report',
    columns: [
      { key: 'invoice_no', header: 'Invoice #', kind: 'text', align: 'left' },
      { key: 'date', header: 'Date', kind: 'date', align: 'center' },
      { key: 'time', header: 'Time', kind: 'time', align: 'center' },
      { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
      { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
      { key: 'department', header: 'Department', kind: 'text', align: 'center' },
      { key: 'doctor_name', header: 'Referring Doctor', kind: 'text', align: 'left' },
      { key: 'services_summary', header: 'Services Summary', kind: 'wrap', align: 'left', wide: true },
      { key: 'subtotal', header: 'Subtotal', kind: 'currency', align: 'right', sum: true },
      { key: 'discount', header: 'Discount', kind: 'currency', align: 'right', sum: true },
      { key: 'net_amount', header: 'Net Amount', kind: 'currency', align: 'right', sum: true },
      { key: 'paid', header: 'Paid', kind: 'currency', align: 'right', sum: true },
      { key: 'due', header: 'Due', kind: 'currency', align: 'right', sum: true },
      { key: 'status', header: 'Status', kind: 'status', align: 'center' },
    ],
  },
  collection: {
    title: 'Payment Collection Report',
    columns: [
      { key: 'receipt_no', header: 'Receipt #', kind: 'text', align: 'left' },
      { key: 'date', header: 'Date', kind: 'date', align: 'center' },
      { key: 'time', header: 'Time', kind: 'time', align: 'center' },
      { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
      { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
      { key: 'invoice_no', header: 'Invoice #', kind: 'text', align: 'left' },
      { key: 'mode', header: 'Payment Mode', kind: 'text', align: 'center' },
      { key: 'amount', header: 'Amount Collected', kind: 'currency', align: 'right', sum: true },
      { key: 'reference_id', header: 'Txn Reference', kind: 'text', align: 'left' },
      { key: 'received_by', header: 'Received By', kind: 'text', align: 'left' },
    ],
  },
  'payment-modes': {
    title: 'Payment Mode & Channel Distribution Report',
    columns: [
      { key: 'receipt_no', header: 'Receipt #', kind: 'text', align: 'left' },
      { key: 'date', header: 'Date', kind: 'date', align: 'center' },
      { key: 'time', header: 'Time', kind: 'time', align: 'center' },
      { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
      { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
      { key: 'invoice_no', header: 'Invoice #', kind: 'text', align: 'left' },
      { key: 'mode', header: 'Payment Mode', kind: 'text', align: 'center' },
      { key: 'amount', header: 'Amount Collected', kind: 'currency', align: 'right', sum: true },
      { key: 'reference_id', header: 'Reference / Auth Code', kind: 'text', align: 'left' },
    ],
  },
  outstanding: {
    title: 'Outstanding Receivables Report',
    columns: [
      { key: 'patient_code', header: 'Patient ID', kind: 'text', align: 'center' },
      { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
      { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
      { key: 'invoice_no', header: 'Invoice #', kind: 'text', align: 'left' },
      { key: 'invoice_date', header: 'Invoice Date', kind: 'date', align: 'center' },
      { key: 'doctor_name', header: 'Referring Doctor', kind: 'text', align: 'left' },
      { key: 'total', header: 'Total', kind: 'currency', align: 'right', sum: true },
      { key: 'paid', header: 'Paid', kind: 'currency', align: 'right', sum: true },
      { key: 'due', header: 'Outstanding Due', kind: 'currency', align: 'right', sum: true },
      { key: 'status', header: 'Status', kind: 'status', align: 'center' },
      { key: 'last_payment', header: 'Last Payment', kind: 'text', align: 'left' },
    ],
  },
  doctors: {
    title: 'Doctor Referral Performance Report',
    columns: [
      { key: 'name', header: 'Doctor Name', kind: 'text', align: 'left' },
      { key: 'clinic', header: 'Clinic / Hospital', kind: 'wrap', align: 'left' },
      { key: 'specialization', header: 'Specialization', kind: 'text', align: 'left' },
      { key: 'patients', header: 'Patients', kind: 'int', align: 'center', sum: true },
      { key: 'bills', header: 'Bills', kind: 'int', align: 'center', sum: true },
      { key: 'gross', header: 'Gross Billing', kind: 'currency', align: 'right', sum: true },
      { key: 'discount', header: 'Discount', kind: 'currency', align: 'right', sum: true },
      { key: 'net', header: 'Net Billing', kind: 'currency', align: 'right', sum: true },
      { key: 'collected', header: 'Collected', kind: 'currency', align: 'right', sum: true },
      { key: 'outstanding', header: 'Outstanding', kind: 'currency', align: 'right', sum: true },
    ],
  },
  patients: {
    title: 'Patient Activity & Demographics Report',
    columns: [
      { key: 'patient_code', header: 'Patient ID', kind: 'text', align: 'center' },
      { key: 'name', header: 'Patient Name', kind: 'text', align: 'left' },
      { key: 'age', header: 'Age', kind: 'int', align: 'center' },
      { key: 'gender', header: 'Gender', kind: 'text', align: 'center' },
      { key: 'mobile', header: 'Mobile', kind: 'text', align: 'center' },
      { key: 'doctor', header: 'Referral Doctor', kind: 'text', align: 'left' },
      { key: 'visits', header: 'Visits', kind: 'int', align: 'center', sum: true },
      { key: 'pathology', header: 'Pathology', kind: 'int', align: 'center', sum: true },
      { key: 'physio', header: 'Physio', kind: 'int', align: 'center', sum: true },
      { key: 'panchakarma', header: 'Panchakarma', kind: 'int', align: 'center', sum: true },
      { key: 'total_billed', header: 'Total Billed', kind: 'currency', align: 'right', sum: true },
      { key: 'paid', header: 'Paid', kind: 'currency', align: 'right', sum: true },
      { key: 'due', header: 'Due', kind: 'currency', align: 'right', sum: true },
      { key: 'last_visit', header: 'Last Visit', kind: 'date', align: 'center' },
    ],
  },
  pathology: {
    title: 'Pathology Service & Package Sales Report',
    columns: [
      { key: 'code', header: 'Code', kind: 'text', align: 'center' },
      { key: 'name', header: 'Test / Package Name', kind: 'wrap', align: 'left', wide: true },
      { key: 'category', header: 'Category', kind: 'text', align: 'left' },
      { key: 'type', header: 'Type', kind: 'text', align: 'center' },
      { key: 'qty', header: 'Qty Sold', kind: 'int', align: 'center', sum: true },
      { key: 'gross', header: 'Gross Amount', kind: 'currency', align: 'right', sum: true },
      { key: 'discount', header: 'Discount', kind: 'currency', align: 'right', sum: true },
      { key: 'net', header: 'Net Revenue', kind: 'currency', align: 'right', sum: true },
      { key: 'collected', header: 'Collected', kind: 'currency', align: 'right', sum: true },
      { key: 'due', header: 'Due', kind: 'currency', align: 'right', sum: true },
    ],
  },
  physiotherapy: {
    title: 'Physiotherapy & Rehabilitation Report',
    columns: [
      { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
      { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
      { key: 'protocol', header: 'Therapy / Package Protocol', kind: 'wrap', align: 'left', wide: true },
      { key: 'session_info', header: 'Session Info', kind: 'text', align: 'left' },
      { key: 'session_short', header: 'Session #', kind: 'text', align: 'center' },
      { key: 'therapist', header: 'Therapist', kind: 'text', align: 'left' },
      { key: 'date', header: 'Date', kind: 'date', align: 'center' },
      { key: 'time', header: 'Time', kind: 'time', align: 'center' },
      { key: 'status', header: 'Status', kind: 'status', align: 'center' },
      { key: 'value', header: 'Session Value', kind: 'currency', align: 'right', sum: true },
    ],
  },
  panchakarma: {
    title: 'Panchakarma & Ayurvedic Care Report',
    columns: [
      { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
      { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
      { key: 'protocol', header: 'Therapy / Package Protocol', kind: 'wrap', align: 'left', wide: true },
      { key: 'session_info', header: 'Session Info', kind: 'text', align: 'left' },
      { key: 'session_short', header: 'Session #', kind: 'text', align: 'center' },
      { key: 'therapist', header: 'Vaidya / Therapist', kind: 'text', align: 'left' },
      { key: 'date', header: 'Date', kind: 'date', align: 'center' },
      { key: 'time', header: 'Time', kind: 'time', align: 'center' },
      { key: 'status', header: 'Status', kind: 'status', align: 'center' },
      { key: 'value', header: 'Session Value', kind: 'currency', align: 'right', sum: true },
    ],
  },
  discounts: {
    title: 'Discounts & Concessions Audit Report',
    columns: [
      { key: 'invoice_no', header: 'Invoice #', kind: 'text', align: 'left' },
      { key: 'date', header: 'Date', kind: 'date', align: 'center' },
      { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
      { key: 'doctor_name', header: 'Doctor Referral', kind: 'text', align: 'left' },
      { key: 'subtotal', header: 'Subtotal (Gross)', kind: 'currency', align: 'right', sum: true },
      { key: 'discount', header: 'Discount Given', kind: 'currency', align: 'right', sum: true },
      { key: 'effective_pct', header: 'Effective %', kind: 'pct', align: 'center' },
      { key: 'net_payable', header: 'Net Payable', kind: 'currency', align: 'right', sum: true },
    ],
  },
};

export const DOCTORS_REPORT_COLUMNS = [
  { key: 'name', header: 'Doctor Name', kind: 'text', align: 'left' },
  { key: 'specialization', header: 'Clinic / Specialty', kind: 'text', align: 'left' },
  { key: 'patients_count', header: 'Patients Referred', kind: 'int', align: 'center', sum: true },
  { key: 'bills_count', header: 'Bills Count', kind: 'int', align: 'center', sum: true },
  { key: 'total_billing', header: 'Total Billing', kind: 'currency', align: 'right', sum: true },
  { key: 'collected', header: 'Collected', kind: 'currency', align: 'right', sum: true },
  { key: 'outstanding', header: 'Outstanding Due', kind: 'currency', align: 'right', sum: true },
  { key: 'estimated_commission', header: 'Est. Commission (15%)', kind: 'currency', align: 'right', sum: true },
];

export const DOCTORS_DIRECTORY_COLUMNS = [
  { key: 'name', header: 'Doctor Name', kind: 'text', align: 'left' },
  { key: 'reg_no', header: 'Reg. No', kind: 'text', align: 'center', empty: '—' },
  { key: 'specialization', header: 'Specialization', kind: 'text', align: 'left' },
  { key: 'clinic_affiliation', header: 'Clinic / Hospital', kind: 'wrap', align: 'left' },
  { key: 'phone', header: 'Contact', kind: 'text', align: 'center', empty: '—' },
  { key: 'patients_count', header: 'Patients', kind: 'int', align: 'center', sum: true },
  { key: 'total_billing', header: 'Total Billing', kind: 'currency', align: 'right', sum: true },
  { key: 'collected', header: 'Collected', kind: 'currency', align: 'right', sum: true },
  { key: 'outstanding', header: 'Outstanding', kind: 'currency', align: 'right', sum: true },
];

export function buildFilterSummary({
  period,
  fromDate,
  toDate,
  search,
  doctorName,
  status,
  serviceType,
  mode,
  specialization,
  category,
  therapist,
  totalRecords,
}) {
  const parts = [];
  if (period) {
    const pText =
      period === 'custom' && fromDate && toDate
        ? `Custom (${fromDate} to ${toDate})`
        : period.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    parts.push(`Period: ${pText}`);
  }
  if (doctorName) parts.push(`Doctor: ${doctorName}`);
  if (status && status !== 'all') parts.push(`Status: ${status}`);
  if (serviceType && serviceType !== 'all') parts.push(`Service: ${serviceType.replace(/_/g, ' ')}`);
  if (mode && mode !== 'all') parts.push(`Mode: ${mode}`);
  if (specialization && specialization !== 'all') parts.push(`Specialty: ${specialization}`);
  if (category && category !== 'all') parts.push(`Category: ${category}`);
  if (therapist && therapist !== 'all') parts.push(`Therapist: ${therapist}`);
  if (search && search.trim()) parts.push(`Search: "${search.trim()}"`);
  if (totalRecords !== undefined) parts.push(`Records: ${totalRecords}`);
  return parts.join('  |  ');
}
