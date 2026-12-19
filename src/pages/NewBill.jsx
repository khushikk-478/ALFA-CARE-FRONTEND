import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  User,
  Stethoscope,
  Search,
  RotateCcw,
  Save,
  Printer,
  Trash2,
  Minus,
  Plus,
  UserPlus,
} from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/format';
import { useApp } from '../context/AppContext';
import ReceiptPaper from '../components/billing/ReceiptPaper';
import ReceiptActionBar from '../components/billing/ReceiptActionBar';

const BILLING_PANELS = [
  {
    key: 'common',
    apiValue: 'Common',
    label: 'Common Bill',
    shortLabel: 'All 3 Departments',
    desc: 'Physiotherapy, Panchakarma & Pathology services combined together',
    servicePlaceholder: 'Search tests, therapies, panchakarma or packages... [F6]',
    badgeCls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  {
    key: 'physiotherapy',
    apiValue: 'Physiotherapy',
    label: 'Physiotherapy',
    shortLabel: 'Physiotherapy Only',
    desc: 'Only Physiotherapy modalities, therapy packages & Physiotherapy patients',
    servicePlaceholder: 'Search Physiotherapy therapies or packages... [F6]',
    badgeCls: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30',
  },
  {
    key: 'panchakarma',
    apiValue: 'Panchakarma',
    label: 'Panchakarma',
    shortLabel: 'Panchakarma Only',
    desc: 'Only Panchakarma treatments, packages & Panchakarma patients',
    servicePlaceholder: 'Search Panchakarma treatments or packages... [F6]',
    badgeCls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  {
    key: 'pathology',
    apiValue: 'Pathology',
    label: 'Pathology',
    shortLabel: 'Pathology Only',
    desc: 'Only Pathology lab tests, test packages & Pathology patients',
    servicePlaceholder: 'Search Pathology tests or packages... [F6]',
    badgeCls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
];

const DEPT_PILL_STYLE = {
  Physiotherapy: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  Panchakarma: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  Pathology: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  Common: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
};

export default function NewBill() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    setPatientModal,
    refreshBadges,
    addToast,
    clinicSettings,
    printersInfo,
    activePaymentModes,
    counters,
    activeCounters,
    activeCounter,
    activeCounterName,
    canSwitchCounter,
    selectCounter,
  } = useApp();

  const rawDeptParam = (searchParams.get('dept') || 'common').toLowerCase();
  const activePanel = BILLING_PANELS.find((p) => p.key === rawDeptParam) || BILLING_PANELS[0];
  const billingDeptKey = activePanel.key;
  const billingDeptApi = activePanel.apiValue;

  const [commonDeptFilter, setCommonDeptFilter] = useState('all');

  const patientInputRef = useRef(null);
  const doctorSelectRef = useRef(null);
  const serviceInputRef = useRef(null);
  const receivedInputRef = useRef(null);
  const discountInputRef = useRef(null);
  const discountTypeBtnRef = useRef(null);
  const savePrintBtnRef = useRef(null);
  const saveOnlyBtnRef = useRef(null);
  const paymentModeRefs = useRef({});
  const patientDropdownRef = useRef(null);
  const serviceDropdownRef = useRef(null);
  const skipNextServiceFocusOpenRef = useRef(false);

  const [invoiceNo, setInvoiceNo] = useState('');
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [catalog, setCatalog] = useState([]);

  const [patientQuery, setPatientQuery] = useState('');
  const [patientDropdownOpen, setPatientDropdownOpen] = useState(false);
  const [patientHighlight, setPatientHighlight] = useState(0);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [doctorId, setDoctorId] = useState('');

  const [serviceQuery, setServiceQuery] = useState('');
  const [serviceDropdownOpen, setServiceDropdownOpen] = useState(false);
  const [serviceHighlight, setServiceHighlight] = useState(0);
  const [serviceUserNavigated, setServiceUserNavigated] = useState(false);

  const [items, setItems] = useState([]);
  const [discountType, setDiscountType] = useState('PERCENT'); // PERCENT | FLAT
  const [discountValue, setDiscountValue] = useState(0);
  const [receivedInput, setReceivedInput] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [referenceId, setReferenceId] = useState('');

  useEffect(() => {
    const names = activePaymentModes.map((m) => m.name);
    const preferred = clinicSettings?.default_payment_mode;
    if (preferred && names.includes(preferred)) {
      setPaymentMode((cur) => cur || preferred);
    } else if (names.length > 0) {
      setPaymentMode((cur) => (cur && names.includes(cur) ? cur : names[0]));
    }
  }, [clinicSettings?.default_payment_mode, activePaymentModes]);
  const [saving, setSaving] = useState(false);
  const [savedReceipt, setSavedReceipt] = useState(null);
  const [receiptFormat, setReceiptFormat] = useState(
    clinicSettings?.default_print_format === 'A4' ? 'a4' : 'thermal'
  );
  const [paperWidthMm, setPaperWidthMm] = useState(printersInfo?.receipt_width_mm || 80);

  const todayDisplay = useMemo(
    () =>
      new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    []
  );

  const catalogDeptParam =
    billingDeptKey === 'common'
      ? commonDeptFilter === 'all'
        ? 'common'
        : commonDeptFilter.toLowerCase()
      : billingDeptKey;

  const loadMasters = async (deptKeyOverride = billingDeptKey, catalogDeptOverride = catalogDeptParam) => {
    try {
      const [invRes, patRes, docRes, catRes] = await Promise.all([
        api.get('/billing/next-invoice-no'),
        api.get(`/patients?department=${encodeURIComponent(deptKeyOverride)}`),
        api.get('/doctors'),
        api.get(`/billing/catalog?department=${encodeURIComponent(catalogDeptOverride)}`),
      ]);
      setInvoiceNo(`#${invRes.data.invoice_no}`);
      const pList = patRes.data.items || [];
      const dList = docRes.data.items || [];
      setPatients(pList);
      setDoctors(dList);
      setCatalog(catRes.data.items || []);

      const pid = searchParams.get('patientId');
      if (pid) {
        const found = pList.find((p) => String(p.id) === pid);
        if (found) {
          setSelectedPatient(found);
          setPatientQuery(`${found.full_name} (${found.mobile}) — ${found.patient_code}`);
          if (found.referred_by_doctor_id) setDoctorId(found.referred_by_doctor_id);
        } else {
          setSelectedPatient(null);
          setPatientQuery('');
        }
      } else {
        setDoctorId((cur) => cur || dList[0]?.id || '');
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    setSavedReceipt(null);
    setItems([]);
    setDiscountValue(0);
    setReceivedInput('');
    setServiceQuery('');
    setCommonDeptFilter('all');
    setSelectedPatient(null);
    setPatientQuery('');
    loadMasters(billingDeptKey, billingDeptKey);
  }, [billingDeptKey]);

  const visibleCatalog = useMemo(() => {
    if (billingDeptKey !== 'common') {
      return catalog.filter((c) => c.department === billingDeptApi);
    }
    if (commonDeptFilter !== 'all') {
      return catalog.filter((c) => c.department === commonDeptFilter);
    }
    return catalog;
  }, [catalog, billingDeptKey, billingDeptApi, commonDeptFilter]);

  // Load department-filtered catalog when searching or switching Common department filter
  useEffect(() => {
    api
      .get(`/billing/catalog?q=${encodeURIComponent(serviceQuery)}&department=${encodeURIComponent(catalogDeptParam)}`)
      .then((res) => {
        setCatalog(res.data.items || []);
        setServiceHighlight(0);
      })
      .catch(() => {});
  }, [serviceQuery, catalogDeptParam]);

  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

  const subtotal = useMemo(
    () => round2(items.reduce((sum, it) => sum + round2(Number(it.unit_price) * Number(it.quantity)), 0)),
    [items]
  );

  const discountAmount = useMemo(() => {
    const val = Math.max(0, Number(discountValue) || 0);
    if (discountType === 'PERCENT') {
      return round2(subtotal * (Math.min(100, val) / 100));
    }
    return round2(Math.min(subtotal, val));
  }, [subtotal, discountType, discountValue]);

  const computeCartTaxSummary = (itemList, sub, disc) => {
    const taxableTotal = round2(Math.max(0, sub - disc));
    let allocated = 0;
    const computed = itemList.map((it, idx) => {
      const lineTotal = round2(Number(it.unit_price) * Number(it.quantity));
      let itemTaxable = lineTotal;
      if (sub > 0 && disc > 0) {
        if (idx === itemList.length - 1) {
          itemTaxable = round2(Math.max(0, taxableTotal - allocated));
        } else {
          const itemDisc = round2(disc * (lineTotal / sub));
          itemTaxable = round2(Math.max(0, lineTotal - itemDisc));
        }
      }
      allocated = round2(allocated + itemTaxable);
      const gstRate = Number(it.gst_rate || 0);
      const halfRate = gstRate > 0 ? round2(gstRate / 2) : 0;
      const cgstAmt = gstRate > 0 ? round2(itemTaxable * (halfRate / 100)) : 0;
      const sgstAmt = cgstAmt;
      const gstAmt = round2(cgstAmt + sgstAmt);
      return {
        ...it,
        line_total: lineTotal,
        taxable_amount: itemTaxable,
        gst_rate: gstRate,
        cgst_rate: halfRate,
        sgst_rate: halfRate,
        cgst_amount: cgstAmt,
        sgst_amount: sgstAmt,
        gst_amount: gstAmt,
      };
    });

    const groupsMap = {};
    computed.forEach((ln) => {
      if (ln.gst_rate <= 0) return;
      const k = String(ln.gst_rate);
      if (!groupsMap[k]) {
        groupsMap[k] = {
          gst_rate: ln.gst_rate,
          cgst_rate: ln.cgst_rate,
          sgst_rate: ln.sgst_rate,
          taxable_amount: 0,
          cgst_amount: 0,
          sgst_amount: 0,
          gst_amount: 0,
        };
      }
      groupsMap[k].taxable_amount = round2(groupsMap[k].taxable_amount + ln.taxable_amount);
      groupsMap[k].cgst_amount = round2(groupsMap[k].cgst_amount + ln.cgst_amount);
      groupsMap[k].sgst_amount = round2(groupsMap[k].sgst_amount + ln.sgst_amount);
      groupsMap[k].gst_amount = round2(groupsMap[k].gst_amount + ln.gst_amount);
    });
    const taxBreakdown = Object.values(groupsMap).sort((a, b) => a.gst_rate - b.gst_rate);
    const cgstTotal = round2(computed.reduce((s, ln) => s + ln.cgst_amount, 0));
    const sgstTotal = cgstTotal;
    const gstTotal = round2(cgstTotal + sgstTotal);
    const grandTotal = round2(taxableTotal + gstTotal);
    return { computedItems: computed, taxableTotal, taxBreakdown, cgstTotal, sgstTotal, gstTotal, grandTotal };
  };

  const taxSummary = useMemo(
    () => computeCartTaxSummary(items, subtotal, discountAmount),
    [items, subtotal, discountAmount]
  );

  const taxableAmount = taxSummary.taxableTotal;
  const taxBreakdown = taxSummary.taxBreakdown;
  const gstTotal = taxSummary.gstTotal;
  const netPayable = taxSummary.grandTotal;
  const receivedNum = Math.min(netPayable, Math.max(0, Number(receivedInput) || 0));
  const dueAmount = round2(Math.max(0, netPayable - receivedNum));
  const billStatus = netPayable === 0 ? 'DUE' : dueAmount === 0 ? 'PAID' : receivedNum > 0 ? 'PARTIAL' : 'DUE';

  const filteredPatients = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q || selectedPatient) return patients.slice(0, 8);
    return patients
      .filter((p) => p.full_name.toLowerCase().includes(q) || p.mobile.toLowerCase().includes(q) || p.patient_code.toLowerCase().includes(q))
      .slice(0, 8);
  }, [patients, patientQuery, selectedPatient]);

  useEffect(() => {
    setPatientHighlight(0);
  }, [patientQuery, billingDeptKey]);

  useEffect(() => {
    if (!patientDropdownOpen || !patientDropdownRef.current) return;
    const btn = patientDropdownRef.current.children[patientHighlight];
    if (btn) btn.scrollIntoView({ block: 'nearest' });
  }, [patientHighlight, patientDropdownOpen]);

  useEffect(() => {
    if (!serviceDropdownOpen || !serviceDropdownRef.current) return;
    const btn = serviceDropdownRef.current.children[serviceHighlight];
    if (btn) btn.scrollIntoView({ block: 'nearest' });
  }, [serviceHighlight, serviceDropdownOpen]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!savedReceipt) {
        patientInputRef.current?.focus();
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [billingDeptKey]);

  const selectPatientAndAdvance = (p) => {
    setSelectedPatient(p);
    setPatientQuery(`${p.full_name} (${p.mobile}) — ${p.patient_code}`);
    if (p.referred_by_doctor_id) setDoctorId(p.referred_by_doctor_id);
    setPatientDropdownOpen(false);
    setTimeout(() => doctorSelectRef.current?.focus(), 20);
  };

  const selectedDoctor = doctors.find((d) => d.id === doctorId);

  const addServiceItem = (svc) => {
    const itemDept = svc.department || billingDeptApi;
    if (billingDeptKey !== 'common' && itemDept !== billingDeptApi) {
      addToast({
        title: 'Department Restricted',
        message: `${svc.name} belongs to ${itemDept} and cannot be added in ${billingDeptApi} billing.`,
        type: 'error',
      });
      return;
    }
    setItems((prev) => {
      const existing = prev.find((i) => i.code === svc.code);
      let next;
      if (existing) {
        next = prev.map((i) => (i.code === svc.code ? { ...i, quantity: i.quantity + 1 } : i));
      } else {
        next = [
          ...prev,
          {
            item_type: svc.item_type,
            department: itemDept,
            code: svc.code,
            name: svc.name,
            category: svc.category,
            unit_price: svc.price,
            gst_rate: Number(svc.gst_rate || 0),
            quantity: 1,
          },
        ];
      }
      const nextSub = round2(next.reduce((s, it) => s + round2(it.unit_price * it.quantity), 0));
      const nextDiscVal = Math.max(0, Number(discountValue) || 0);
      const nextDisc =
        discountType === 'PERCENT'
          ? round2(nextSub * (Math.min(100, nextDiscVal) / 100))
          : round2(Math.min(nextSub, nextDiscVal));
      const nextCalc = computeCartTaxSummary(next, nextSub, nextDisc);
      setReceivedInput(String(nextCalc.grandTotal));
      return next;
    });
    setServiceQuery('');
    setServiceUserNavigated(false);
    setServiceDropdownOpen(false);
    skipNextServiceFocusOpenRef.current = true;
    setTimeout(() => serviceInputRef.current?.focus(), 20);
  };

  const syncReceivedWithCart = (nextList) => {
    if (nextList.length === 0) {
      setReceivedInput('');
      return;
    }
    const nextSub = round2(nextList.reduce((s, it) => s + round2(it.unit_price * it.quantity), 0));
    const nextDiscVal = Math.max(0, Number(discountValue) || 0);
    const nextDisc =
      discountType === 'PERCENT'
        ? round2(nextSub * (Math.min(100, nextDiscVal) / 100))
        : round2(Math.min(nextSub, nextDiscVal));
    const nextCalc = computeCartTaxSummary(nextList, nextSub, nextDisc);
    setReceivedInput(String(nextCalc.grandTotal));
  };

  const updateQty = (code, delta) => {
    setItems((prev) => {
      const next = prev.map((it) => (it.code === code ? { ...it, quantity: Math.max(1, it.quantity + delta) } : it));
      syncReceivedWithCart(next);
      return next;
    });
  };

  const removeItem = (code) => {
    setItems((prev) => {
      const next = prev.filter((it) => it.code !== code);
      syncReceivedWithCart(next);
      return next;
    });
  };

  const handleReset = (silent = false) => {
    setSelectedPatient(null);
    setPatientQuery('');
    setDoctorId(doctors[0]?.id || '');
    setItems([]);
    setDiscountValue(0);
    setReceivedInput('');
    const names = activePaymentModes.map((m) => m.name);
    const preferred = clinicSettings?.default_payment_mode;
    setPaymentMode(preferred && names.includes(preferred) ? preferred : (names[0] || ''));
    setReferenceId('');
    if (!silent) {
      addToast({ title: 'Cleared', message: 'Cleared billing form. Ready for new patient.', type: 'success' });
      setTimeout(() => patientInputRef.current?.focus(), 30);
    }
  };

  const handleSave = async (andPrint = false) => {
    if (!selectedPatient) {
      addToast({
        title: 'Patient Required',
        message: 'Please select an existing patient or click Quick Add [Ctrl+N].',
        type: 'error',
      });
      patientInputRef.current?.focus();
      return;
    }
    if (items.length === 0) {
      addToast({
        title: 'Service Required',
        message: 'Please add at least one pathology test, therapy, or package.',
        type: 'error',
      });
      serviceInputRef.current?.focus();
      return;
    }
    if (billingDeptKey !== 'common') {
      const bad = items.find((it) => it.department && it.department !== billingDeptApi);
      if (bad) {
        addToast({
          title: 'Department Mismatch',
          message: `${bad.name} belongs to ${bad.department}, not ${billingDeptApi}.`,
          type: 'error',
        });
        return;
      }
    }
    setSaving(true);
    try {
      const payload = {
        patient_id: selectedPatient.id,
        doctor_id: doctorId || null,
        department: billingDeptApi,
        counter_id: activeCounter?.id || null,
        items: items.map((it) => ({
          item_type: it.item_type,
          department: it.department || undefined,
          item_code: it.code,
          item_name: it.name,
          category: it.category,
          unit_price: it.unit_price,
          quantity: it.quantity,
          gst_rate: Number(it.gst_rate || 0),
        })),
        discount_type: discountType,
        discount_value: Number(discountValue) || 0,
        paid_amount: receivedNum,
        payment_mode: paymentMode,
        reference_id: referenceId,
        notes: 'Counter invoice',
      };
      const res = await api.post('/invoices', payload);
      addToast({
        title: 'Invoice Saved',
        message: `${res.data.invoice_no} created (${res.data.status}).`,
        type: 'success',
      });
      refreshBadges();
      const createdInvId = res.data.invoice_id;
      handleReset(true);
      loadMasters();
      if (andPrint) {
        setSavedReceipt(null);
        const targetPrinter =
          activeCounter?.printer_name ||
          (receiptFormat === 'a4'
            ? printersInfo?.a4_printer || clinicSettings?.default_printer_name || printersInfo?.receipt_printer
            : printersInfo?.receipt_printer || clinicSettings?.default_printer_name || printersInfo?.a4_printer) ||
          printersInfo?.configured_default ||
          printersInfo?.system_default ||
          null;
        try {
          const pRes = await api.post('/printers/print-receipt', {
            invoice_id: createdInvId,
            counter_id: activeCounter?.id || null,
            printer_name: targetPrinter,
            format_mode: receiptFormat,
            paper_width_mm: receiptFormat === 'a4' ? 210 : Number(paperWidthMm || printersInfo?.receipt_width_mm || 80),
            copies: 1,
          });
          addToast({
            title: 'Sent to Local Printer',
            message: `${pRes.data?.invoice_no || res.data.invoice_no} sent directly to ${pRes.data?.printer || targetPrinter || 'Local Printer'}.`,
            type: 'success',
          });
        } catch (printErr) {
          addToast({
            title: 'Local Print Error',
            message: printErr.response?.data?.detail || 'Could not print directly to local printer.',
            type: 'error',
          });
        }
        setTimeout(() => patientInputRef.current?.focus(), 50);
      } else {
        const previewRes = await api.get(`/invoices/${createdInvId}/receipt-preview`);
        setSavedReceipt({ invoiceId: createdInvId, data: previewRes.data });
      }
    } catch (err) {
      addToast({
        title: 'Save Failed',
        message: err.response?.data?.detail || 'Could not save invoice.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  // Screen-specific shortcuts (F3, F4, F6, F8, F9, F10, Ctrl+D)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F3') { e.preventDefault(); patientInputRef.current?.focus(); }
      else if (e.key === 'F4') { e.preventDefault(); doctorSelectRef.current?.focus(); }
      else if (e.key === 'F6') { e.preventDefault(); serviceInputRef.current?.focus(); }
      else if (e.key === 'F8') { e.preventDefault(); receivedInputRef.current?.focus(); }
      else if (e.key === 'F9') { e.preventDefault(); handleSave(false); }
      else if (e.key === 'F10') { e.preventDefault(); handleSave(true); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        discountInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="space-y-4">
      {savedReceipt && (
        <div className="rounded-xl border-2 border-primary/40 bg-card shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-primary/5 border-b border-border no-print">
            <div>
              <div className="text-sm font-black text-foreground">
                Receipt Ready — {savedReceipt.data?.invoice_no} ({savedReceipt.data?.receipt_no})
              </div>
              <div className="text-xs text-muted-foreground">
                Physical receipt shown below. Send directly to your local printer or start the next bill.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ReceiptActionBar
                invoiceId={savedReceipt.invoiceId}
                formatMode={receiptFormat}
                onChangeFormat={setReceiptFormat}
                paperWidthMm={paperWidthMm}
                onChangeWidth={setPaperWidthMm}
                onOpenFullPage={() => navigate(`/billing/invoices/${savedReceipt.invoiceId}/receipt`)}
              />
              <button
                type="button"
                onClick={() => setSavedReceipt(null)}
                className="h-8 px-3 rounded-md bg-slate-900 text-white dark:bg-primary dark:text-primary-foreground text-xs font-bold"
              >
                + Next Bill
              </button>
            </div>
          </div>
          <div className="p-5 bg-slate-100/80 dark:bg-slate-900/50 flex justify-center">
            <ReceiptPaper data={savedReceipt.data} formatMode={receiptFormat} paperWidthMm={paperWidthMm} />
          </div>
        </div>
      )}

      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            {billingDeptKey === 'common' ? 'New Bill — Common' : `New Bill — ${billingDeptApi}`}
          </h1>
          <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${activePanel.badgeCls}`}>
            {activePanel.shortLabel}
          </span>
          <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/20 font-mono text-xs font-bold text-primary">
            {invoiceNo}
          </span>
          <span className="text-xs font-mono text-muted-foreground">
            • {todayDisplay}
          </span>
          {activeCounters.length > 0 && (
            canSwitchCounter && activeCounters.length > 1 ? (
              <select
                aria-label="Bill Counter"
                data-testid="newbill-counter-select"
                value={activeCounter?.id || ''}
                onChange={(e) => selectCounter(Number(e.target.value))}
                className="h-7 rounded-md border border-border bg-card px-2 text-xs font-bold text-foreground"
              >
                {activeCounters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            ) : (
              <span className="px-2 py-0.5 rounded bg-muted border border-border text-[11px] font-bold text-foreground">
                {activeCounterName}
              </span>
            )
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleReset(false)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset [F2]</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-card hover:bg-accent text-xs font-semibold"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save</span>
            <kbd className="text-[9px] font-mono px-1 rounded border border-border bg-muted">F9</kbd>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Save &amp; Print</span>
            <kbd className="text-[9px] font-mono px-1 rounded bg-primary-foreground/20">F10</kbd>
          </button>
        </div>
      </div>

      {/* Department Billing Panel Switcher */}
      <div
        data-testid="billing-dept-switcher"
        className="rounded-xl border border-border/80 bg-card p-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2.5 no-print"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {BILLING_PANELS.map((panel) => {
            const active = panel.key === billingDeptKey;
            return (
              <button
                key={panel.key}
                type="button"
                data-testid={`dept-tab-${panel.key}`}
                onClick={() => {
                  const next = {};
                  if (panel.key !== 'common') next.dept = panel.key;
                  const pid = searchParams.get('patientId');
                  if (pid) next.patientId = pid;
                  setSearchParams(next);
                }}
                className={`h-8 px-3 rounded-md text-xs font-bold border transition-all ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                    : 'bg-background text-muted-foreground border-border hover:bg-muted'
                }`}
              >
                {panel.label}
              </button>
            );
          })}
        </div>
        <div className="text-[11px] text-muted-foreground font-medium">
          {activePanel.desc} • Patients shown: <strong className="text-foreground">{patients.length}</strong> • Services:{' '}
          <strong className="text-foreground">{visibleCatalog.length}</strong>
        </div>
      </div>

      {/* Keyboard Flow Hint Bar */}
      <div className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-foreground no-print">
        <span className="font-semibold text-primary">
          100% Keyboard Billing Flow:
        </span>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
          <span className="px-1.5 py-0.5 rounded bg-background border border-border text-foreground">Patient [F3]</span>
          <span>→ Enter →</span>
          <span className="px-1.5 py-0.5 rounded bg-background border border-border text-foreground">Doctor [F4]</span>
          <span>→ Enter →</span>
          <span className="px-1.5 py-0.5 rounded bg-background border border-border text-foreground">Add Services [F6]</span>
          <span>→ Enter →</span>
          <span className="px-1.5 py-0.5 rounded bg-background border border-border text-foreground">Discount [Ctrl+D]</span>
          <span>→ Enter →</span>
          <span className="px-1.5 py-0.5 rounded bg-background border border-border text-foreground">Received [F8]</span>
          <span>→ Enter →</span>
          <span className="px-1.5 py-0.5 rounded bg-background border border-border text-foreground">Mode (←/→)</span>
          <span>→ Enter →</span>
          <span className="px-1.5 py-0.5 rounded bg-primary text-primary-foreground font-bold">Save &amp; Print [F10]</span>
        </div>
      </div>

      {/* Main 12-Col POS Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start no-print">
        {/* Left 8 Cols */}
        <div className="lg:col-span-8 space-y-4">
          {/* Patient & Doctor Card */}
          <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Patient Search */}
            <div className="relative space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <User className="h-3.5 w-3.5 text-primary" />
                  <span>Patient</span>
                  <kbd className="text-[9px] font-mono px-1 rounded border border-border bg-muted">F3</kbd>
                </label>
                <button
                  type="button"
                    onClick={() =>
                    setPatientModal({
                      open: true,
                      patient: null,
                      defaultDepartment: billingDeptApi,
                      onSuccess: (created) => {
                        setPatients((p) => [created, ...p]);
                        selectPatientAndAdvance(created);
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                >
                  <UserPlus className="h-3 w-3" />
                  <span>+ Quick Add [Ctrl+N]</span>
                </button>
              </div>

              <input
                ref={patientInputRef}
                data-testid="newbill-patient-input"
                type="text"
                value={patientQuery}
                onFocus={() => setPatientDropdownOpen(true)}
                onBlur={() => setTimeout(() => setPatientDropdownOpen(false), 180)}
                onChange={(e) => {
                  setPatientQuery(e.target.value);
                  setSelectedPatient(null);
                  setPatientDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setPatientDropdownOpen(true);
                    setPatientHighlight((h) => Math.min(filteredPatients.length - 1, h + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setPatientDropdownOpen(true);
                    setPatientHighlight((h) => Math.max(0, h - 1));
                  } else if (e.key === 'Escape') {
                    setPatientDropdownOpen(false);
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (selectedPatient && !patientDropdownOpen) {
                      doctorSelectRef.current?.focus();
                    } else if (patientDropdownOpen && filteredPatients[patientHighlight]) {
                      selectPatientAndAdvance(filteredPatients[patientHighlight]);
                    } else if (filteredPatients.length > 0) {
                      selectPatientAndAdvance(filteredPatients[0]);
                    }
                  }
                }}
                placeholder={`Search ${billingDeptKey === 'common' ? '' : `${billingDeptApi} `}patient name, mobile, ID... [F3]`}
                className="w-full h-9 rounded-md border border-primary/60 bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />

              {patientDropdownOpen && filteredPatients.length > 0 && (
                <div
                  ref={patientDropdownRef}
                  className="absolute left-0 right-0 top-full mt-1 z-30 rounded-lg border border-border bg-popover shadow-xl overflow-hidden max-h-64 overflow-y-auto"
                >
                  {filteredPatients.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={() => selectPatientAndAdvance(p)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors ${
                        idx === patientHighlight ? 'bg-primary text-primary-foreground' : 'hover:bg-primary/10 text-foreground'
                      }`}
                    >
                      <div>
                        <span className="font-bold">{p.full_name}</span>{' '}
                        <span className={`font-mono ${idx === patientHighlight ? 'opacity-90' : 'text-muted-foreground'}`}>
                          ({p.mobile})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[10px]">
                        <span>{p.age}Y/{p.gender}</span>
                        <span className={`px-1.5 py-0.5 rounded ${idx === patientHighlight ? 'bg-white/20' : 'bg-muted'}`}>
                          {p.patient_code}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Doctor Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Stethoscope className="h-3.5 w-3.5 text-primary" />
                  <span>Doctor</span>
                  <kbd className="text-[9px] font-mono px-1 rounded border border-border bg-muted">F4</kbd>
                </label>
                {selectedDoctor && (
                  <span className="text-[11px] text-primary font-semibold truncate max-w-[180px]">
                    {selectedDoctor.specialization}
                  </span>
                )}
              </div>

              <select
                ref={doctorSelectRef}
                data-testid="newbill-doctor-select"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    serviceInputRef.current?.focus();
                  }
                }}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">Direct Walk-in / Self</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.specialization} ({d.clinic_affiliation})
                  </option>
                ))}
              </select>

              {selectedDoctor && (
                <div className="text-[11px] text-muted-foreground truncate">
                  <strong className="text-foreground">{selectedDoctor.name}</strong> • {selectedDoctor.specialization} •{' '}
                  {selectedDoctor.clinic_affiliation}
                </div>
              )}
            </div>
          </div>

          {/* Search & Add Services Card */}
          <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-visible">
            <div className="p-4 border-b border-border/80 space-y-2.5 relative">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Search className="h-3.5 w-3.5 text-primary" />
                  <span>
                    {billingDeptKey === 'common'
                      ? 'Search & Add Services (Physiotherapy, Panchakarma, Pathology)'
                      : `Search & Add ${billingDeptApi} Services Only`}
                  </span>
                  <kbd className="text-[9px] font-mono px-1 rounded border border-border bg-muted">F6</kbd>
                </label>
                {billingDeptKey === 'common' ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-muted-foreground">Department:</span>
                    <select
                      aria-label="Filter Services by Department"
                      data-testid="common-dept-select"
                      value={commonDeptFilter}
                      onChange={(e) => {
                        setCommonDeptFilter(e.target.value);
                        setServiceDropdownOpen(true);
                        setTimeout(() => serviceInputRef.current?.focus(), 20);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          setServiceDropdownOpen(true);
                          serviceInputRef.current?.focus();
                        }
                      }}
                      className="h-8 rounded-md border border-primary/40 bg-background px-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="all">All Departments</option>
                      <option value="Physiotherapy">1. Physiotherapy</option>
                      <option value="Panchakarma">2. Panchakarma</option>
                      <option value="Pathology">3. Pathology</option>
                    </select>
                  </div>
                ) : (
                  <span className="text-[10px] font-mono text-muted-foreground">
                    Locked to {billingDeptApi} Department • Enter = Add • Delete = Remove
                  </span>
                )}
              </div>

              <input
                ref={serviceInputRef}
                data-testid="newbill-service-input"
                type="text"
                value={serviceQuery}
                onFocus={() => {
                  if (skipNextServiceFocusOpenRef.current) {
                    skipNextServiceFocusOpenRef.current = false;
                    return;
                  }
                  setServiceDropdownOpen(true);
                }}
                onClick={() => setServiceDropdownOpen(true)}
                onBlur={() => setTimeout(() => setServiceDropdownOpen(false), 180)}
                onChange={(e) => {
                  setServiceQuery(e.target.value);
                  setServiceUserNavigated(false);
                  setServiceDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setServiceDropdownOpen(true);
                    setServiceUserNavigated(true);
                    setServiceHighlight((h) => Math.min(visibleCatalog.length - 1, h + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setServiceDropdownOpen(true);
                    setServiceUserNavigated(true);
                    setServiceHighlight((h) => Math.max(0, h - 1));
                  } else if (e.key === 'Escape') {
                    setServiceDropdownOpen(false);
                  } else if (e.key === 'Delete' && serviceQuery === '' && items.length > 0) {
                    e.preventDefault();
                    removeItem(items[items.length - 1].code);
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (
                      serviceDropdownOpen &&
                      visibleCatalog[serviceHighlight] &&
                      (serviceQuery.trim().length > 0 || serviceUserNavigated || items.length === 0)
                    ) {
                      addServiceItem(visibleCatalog[serviceHighlight]);
                    } else if (items.length > 0) {
                      setServiceDropdownOpen(false);
                      discountInputRef.current?.focus();
                      discountInputRef.current?.select();
                    } else if (visibleCatalog[0]) {
                      addServiceItem(visibleCatalog[0]);
                    }
                  }
                }}
                placeholder={
                  items.length > 0
                    ? `${activePanel.servicePlaceholder} (Type to add more, or press Enter → Discount)`
                    : activePanel.servicePlaceholder
                }
                className="w-full h-9 rounded-md border border-primary/50 bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />

              {serviceDropdownOpen && visibleCatalog.length > 0 && (
                <div
                  ref={serviceDropdownRef}
                  className="absolute left-4 right-4 top-full -mt-1 z-30 rounded-lg border border-border bg-popover shadow-xl max-h-72 overflow-y-auto divide-y divide-border/50"
                >
                  {visibleCatalog.map((svc, idx) => (
                    <button
                      key={`${svc.item_type}-${svc.code}`}
                      type="button"
                      onMouseDown={() => addServiceItem(svc)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors ${
                        idx === serviceHighlight ? 'bg-primary text-primary-foreground' : 'hover:bg-primary/10'
                      }`}
                    >
                      <div>
                        <div className="font-bold flex flex-wrap items-center gap-1.5">
                          <span className="font-mono">{svc.code}</span>
                          <span>• {svc.name}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              idx === serviceHighlight
                                ? 'bg-white/20 text-white'
                                : DEPT_PILL_STYLE[svc.department] || DEPT_PILL_STYLE.Common
                            }`}
                          >
                            {svc.department}
                          </span>
                        </div>
                        <div className={`text-[10px] font-bold uppercase ${idx === serviceHighlight ? 'opacity-90' : 'text-muted-foreground'}`}>
                          {svc.badge}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-sm">{formatINR(svc.price)}</div>
                        <div className={`text-[10px] font-semibold ${idx === serviceHighlight ? 'opacity-90' : 'text-muted-foreground'}`}>
                          GST {Number(svc.gst_rate || 0)}%
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2.5 px-3 text-left font-bold w-10">#</th>
                    <th className="py-2.5 px-3 text-left font-bold">CODE</th>
                    <th className="py-2.5 px-3 text-left font-bold">DEPARTMENT</th>
                    <th className="py-2.5 px-3 text-left font-bold">SERVICE NAME</th>
                    <th className="py-2.5 px-3 text-right font-bold">RATE (₹)</th>
                    <th className="py-2.5 px-3 text-center font-bold">QUANTITY</th>
                    <th className="py-2.5 px-3 text-right font-bold">GST</th>
                    <th className="py-2.5 px-3 text-right font-bold">AMOUNT (₹)</th>
                    <th className="py-2.5 px-3 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {taxSummary.computedItems.map((it, idx) => (
                    <tr key={it.code} className="h-11 hover:bg-muted/20">
                      <td className="px-3 font-mono text-muted-foreground">{idx + 1}</td>
                      <td className="px-3 font-mono font-bold">{it.code}</td>
                      <td className="px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            DEPT_PILL_STYLE[it.department] || DEPT_PILL_STYLE.Common
                          }`}
                        >
                          {it.department || billingDeptApi}
                        </span>
                      </td>
                      <td className="px-3 font-semibold text-foreground">{it.name}</td>
                      <td className="px-3 text-right font-mono text-muted-foreground">{formatINR(it.unit_price)}</td>
                      <td className="px-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQty(it.code, -1)}
                            className="h-6 w-6 rounded border border-border hover:bg-muted flex items-center justify-center"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="font-mono font-bold w-5 text-center">{it.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(it.code, 1)}
                            className="h-6 w-6 rounded border border-border hover:bg-muted flex items-center justify-center"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 text-right font-mono text-xs">
                        {it.gst_rate > 0 ? (
                          <span className="inline-flex flex-col items-end">
                            <span className="font-bold text-amber-700 dark:text-amber-400">{it.gst_rate}%</span>
                            <span className="text-[10px] text-muted-foreground">{formatINR(it.gst_amount)}</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">0%</span>
                        )}
                      </td>
                      <td className="px-3 text-right font-mono font-bold">
                        {formatINR(it.unit_price * it.quantity)}
                      </td>
                      <td className="px-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeItem(it.code)}
                          aria-label="Remove item"
                          className="p-1 text-muted-foreground hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {items.length === 0 && (
                <div className="py-20 flex flex-col items-center justify-center text-center px-4 space-y-2.5">
                  <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                    <Search className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-bold text-foreground">Start your bill</div>
                  <p className="text-xs text-muted-foreground">
                    {billingDeptKey === 'common'
                      ? 'Choose a Department or search across Physiotherapy, Panchakarma & Pathology'
                      : `Search for an active ${billingDeptApi} service or package`}
                    <br />
                    <span className="font-mono text-[11px]">Press F6 to add a service</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => serviceInputRef.current?.focus()}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold shadow-2xs"
                  >
                    <kbd className="text-[10px] font-mono px-1 rounded bg-muted">F6</kbd>
                    <span>Add Service</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Bill Summary & Payment */}
        <div className="lg:col-span-4 rounded-xl border border-border/80 bg-card p-4 shadow-2xs space-y-4">
          {/* Bill Summary */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">BILL SUMMARY</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  billStatus === 'PAID'
                    ? 'bg-emerald-500/10 text-emerald-700'
                    : billStatus === 'PARTIAL'
                    ? 'bg-amber-500/10 text-amber-700'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                • {billStatus}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Service Amount</span>
              <span className="font-mono font-bold text-foreground">{formatINR(subtotal)}</span>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Discount</span>
                <kbd className="text-[9px] font-mono px-1 rounded border border-border bg-muted">Ctrl+D</kbd>
              </div>
              <div className="flex items-center gap-1">
                <input
                  ref={discountInputRef}
                  data-testid="newbill-discount-input"
                  type="number"
                  min={0}
                  max={discountType === 'PERCENT' ? 100 : subtotal}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      receivedInputRef.current?.focus();
                      receivedInputRef.current?.select();
                    } else if (e.key.toLowerCase() === 'f' || e.key === '%') {
                      e.preventDefault();
                      setDiscountType((t) => (t === 'PERCENT' ? 'FLAT' : 'PERCENT'));
                    }
                  }}
                  className="w-16 h-7 rounded border border-input bg-background px-2 text-right font-mono text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  ref={discountTypeBtnRef}
                  type="button"
                  onClick={() => setDiscountType((t) => (t === 'PERCENT' ? 'FLAT' : 'PERCENT'))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      receivedInputRef.current?.focus();
                      receivedInputRef.current?.select();
                    }
                  }}
                  className="h-7 px-2 rounded border border-border text-[10px] font-bold bg-primary text-primary-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {discountType === 'PERCENT' ? '% | ₹ Flat' : '₹ Flat | %'}
                </button>
              </div>
              <span className="font-mono font-semibold text-emerald-600">-{formatINR(discountAmount)}</span>
            </div>

            <div className="flex items-center justify-between text-xs pt-1 border-t border-border/60" data-testid="bill-taxable-row">
              <span className="font-semibold text-foreground">Taxable Amount</span>
              <span className="font-mono font-bold text-foreground">{formatINR(taxableAmount)}</span>
            </div>

            {taxBreakdown.length > 0 && (
              <div className="space-y-1 text-xs" data-testid="bill-gst-rows">
                {taxBreakdown.map((g) => (
                  <React.Fragment key={g.gst_rate}>
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>CGST ({g.cgst_rate}%)</span>
                      <span className="font-mono font-semibold text-foreground">{formatINR(g.cgst_amount)}</span>
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>SGST ({g.sgst_rate}%)</span>
                      <span className="font-mono font-semibold text-foreground">{formatINR(g.sgst_amount)}</span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            )}

            <div className="rounded-lg border border-border bg-muted/20 p-3 flex items-center justify-between" data-testid="bill-grand-total-row">
              <span className="text-xs font-bold text-foreground">Grand Total</span>
              <span className="text-xl font-black font-mono text-primary">{formatINR(netPayable)}</span>
            </div>
          </div>

          <hr className="border-border/80" />

          {/* Payment Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <span>PAYMENT</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-1.5">
                  Received <kbd className="text-[9px] font-mono px-1 rounded border border-border bg-muted">F8</kbd>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setReceivedInput(String(netPayable))}
                    className="px-2 py-0.5 rounded border border-border bg-muted/50 text-[10px] font-bold hover:bg-muted"
                  >
                    Full
                  </button>
                  <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 text-[10px] font-bold font-mono">
                    Due ({formatINR(dueAmount, 0)})
                  </span>
                </div>
              </div>

              <div className="relative">
                <input
                  ref={receivedInputRef}
                  data-testid="newbill-received-input"
                  type="number"
                  min={0}
                  max={netPayable}
                  step="any"
                  value={receivedInput}
                  onChange={(e) => setReceivedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const activeBtn = paymentModeRefs.current[paymentMode] || paymentModeRefs.current[activePaymentModes[0]?.name];
                      activeBtn?.focus();
                    } else if (e.key.toLowerCase() === 'f') {
                      e.preventDefault();
                      setReceivedInput(String(netPayable));
                    }
                  }}
                  placeholder="₹0"
                  className="w-full h-10 rounded-md border border-input bg-muted/30 pl-3 pr-12 text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-muted-foreground">
                  INR
                </span>
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                PAYMENT MODE
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activePaymentModes.map((m, mIdx) => {
                  const active = paymentMode === m.name;
                  return (
                    <button
                      key={m.id}
                      ref={(el) => { paymentModeRefs.current[m.name] = el; }}
                      data-testid={`newbill-mode-${m.name}`}
                      type="button"
                      onClick={() => setPaymentMode(m.name)}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                          e.preventDefault();
                          const nextMode = activePaymentModes[(mIdx + 1) % activePaymentModes.length];
                          if (nextMode) {
                            setPaymentMode(nextMode.name);
                            paymentModeRefs.current[nextMode.name]?.focus();
                          }
                        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                          e.preventDefault();
                          const prevMode = activePaymentModes[(mIdx - 1 + activePaymentModes.length) % activePaymentModes.length];
                          if (prevMode) {
                            setPaymentMode(prevMode.name);
                            paymentModeRefs.current[prevMode.name]?.focus();
                          }
                        } else if (e.key === 'Enter') {
                          e.preventDefault();
                          savePrintBtnRef.current?.focus();
                        }
                      }}
                      className={`flex-1 min-w-[64px] h-8 px-2 rounded-md border text-xs font-bold transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                          : 'bg-background text-muted-foreground border-border hover:bg-muted'
                      }`}
                    >
                      {m.short_label || m.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 flex items-center justify-between text-xs">
              <div>
                <div className="text-[10px] font-bold uppercase text-primary">{billStatus}</div>
                <div className="text-[11px] font-semibold text-foreground">
                  {dueAmount === 0 ? 'PAID IN FULL' : `BALANCE DUE`}
                </div>
              </div>
              <div className="text-right font-mono font-bold text-primary">
                {formatINR(dueAmount)}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              ref={savePrintBtnRef}
              data-testid="newbill-save-print-btn"
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSave(true);
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  saveOnlyBtnRef.current?.focus();
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  const activeBtn = paymentModeRefs.current[paymentMode] || paymentModeRefs.current[activePaymentModes[0]?.name];
                  activeBtn?.focus();
                }
              }}
              className="w-full h-10 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold shadow-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            >
              <Printer className="h-4 w-4" />
              <span>Save &amp; Print [F10]</span>
            </button>
            <button
              ref={saveOnlyBtnRef}
              data-testid="newbill-save-only-btn"
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSave(false);
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  savePrintBtnRef.current?.focus();
                }
              }}
              className="w-full h-9 rounded-md border border-input bg-card hover:bg-accent text-xs font-bold inline-flex items-center justify-center disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            >
              Save Bill Only [F9]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
