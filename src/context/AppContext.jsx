import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Live sidebar badge counters
  const [badges, setBadges] = useState({
    scheduledSessions: 0,
    pendingInvoices: 0,
    totalSessions: 0,
    physioPackages: 0,
    physioTherapies: 0,
    labOrders: 0,
    pathologyPackages: 0,
    pathologyTests: 0,
    panchakarmaSessions: 0,
    panchakarmaPackages: 0,
    panchakarmaTreatments: 0,
  });

  // Clinic & Counter Settings (persisted in SQLite)
  const [clinicSettings, setClinicSettings] = useState({
    clinic_name: '',
    branch_label: '',
    phone: '',
    email: '',
    address: '',
    gstin: '',
    reg_no: '',
    invoice_prefix: '',
    receipt_prefix: '',
    default_payment_mode: '',
    default_print_format: 'Thermal',
    default_printer_name: '',
    receipt_footer: '',
    show_doctor_on_receipt: true,
    operator_name: '',
    operator_initials: '',
    operator_role: 'Admin',
    enable_delete_option: false,
    enable_delete_all_records: false,
    enable_export_options: false,
    default_dark_mode: false,
    logo_data_url: '',
    updated_at: '',
  });
  const [activePrintJob, setActivePrintJob] = useState(null);
  const [printersInfo, setPrintersInfo] = useState({ printers: [], system_default: '', configured_default: '' });
  const [paymentModes, setPaymentModes] = useState([]);
  const [counters, setCounters] = useState([]);
  const [selectedCounterId, setSelectedCounterId] = useState(() => {
    try {
      const v = localStorage.getItem('alfacare_active_counter_id');
      return v ? Number(v) : null;
    } catch {
      return null;
    }
  });

  // Global modals
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [patientModal, setPatientModal] = useState({ open: false, patient: null, onSuccess: null });
  const [doctorModal, setDoctorModal] = useState({ open: false, doctor: null, onSuccess: null });
  const [paymentModal, setPaymentModal] = useState({ open: false, invoice: null, onSuccess: null });
  const [receiptModal, setReceiptModal] = useState({ open: false, invoiceId: null, paymentId: null });
  const [deleteModal, setDeleteModal] = useState({
    open: false,
    recordName: '',
    recordDetails: '',
    successTitle: 'Record Deleted',
    onConfirm: null,
  });
  const [deleteAllModal, setDeleteAllModal] = useState({
    open: false,
    moduleName: '',
    affectedCount: 0,
    onConfirm: null,
  });

  // Toast notifications (matches top-right red/emerald toast banner)
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ title, message, type = 'error' }) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshBadges = useCallback(async () => {
    try {
      const res = await api.get('/dashboard?range=today&chart_range=7d');
      setBadges({
        scheduledSessions: res.data.kpis?.scheduled_badge ?? 0,
        pendingInvoices: res.data.kpis?.outstanding_count ?? 0,
        totalSessions: res.data.kpis?.total_sessions_count ?? 0,
        physioPackages: res.data.kpis?.physio_packages_count ?? 0,
        physioTherapies: res.data.kpis?.physio_therapies_count ?? 0,
        labOrders: res.data.kpis?.lab_orders_count ?? 0,
        pathologyPackages: res.data.kpis?.pathology_packages_count ?? 0,
        pathologyTests: res.data.kpis?.pathology_tests_count ?? 0,
        panchakarmaSessions: res.data.kpis?.panchakarma_sessions_count ?? 0,
        panchakarmaPackages: res.data.kpis?.panchakarma_packages_count ?? 0,
        panchakarmaTreatments: res.data.kpis?.panchakarma_treatments_count ?? 0,
      });
    } catch {
      // silent fallback
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.get('/settings');
      if (res.data) {
        setClinicSettings(res.data);
        setDarkMode(Boolean(res.data.default_dark_mode));
      }
    } catch {
      // silent fallback to defaults
    }
  }, []);

  const refreshPrinters = useCallback(async () => {
    try {
      const res = await api.get('/printers');
      if (res.data) setPrintersInfo(res.data);
    } catch {
      // silent fallback
    }
  }, []);

  const refreshPaymentModes = useCallback(async () => {
    try {
      const res = await api.get('/payment-modes');
      if (res.data?.items) setPaymentModes(res.data.items);
    } catch {
      // silent fallback
    }
  }, []);

  const refreshCounters = useCallback(async () => {
    try {
      const res = await api.get('/counters');
      if (res.data?.items) setCounters(res.data.items);
    } catch {
      // silent fallback
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    refreshBadges();
    refreshSettings();
    refreshPrinters();
    refreshPaymentModes();
    refreshCounters();
  }, [isAuthenticated, refreshBadges, refreshSettings, refreshPrinters, refreshPaymentModes, refreshCounters]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  useEffect(() => {
    const name = clinicSettings?.clinic_name?.trim();
    document.title = name
      ? `${name} — Pathology & Physiotherapy Management`
      : 'Alfa Care — Pathology & Physiotherapy Management';
  }, [clinicSettings?.clinic_name]);

  const requestDelete = useCallback(({ recordName, recordDetails = '', successTitle = 'Record Deleted', onConfirm }) => {
    setDeleteModal({
      open: true,
      recordName,
      recordDetails,
      successTitle,
      onConfirm,
    });
  }, []);

  const closeDeleteModal = useCallback(() => {
    setDeleteModal({
      open: false,
      recordName: '',
      recordDetails: '',
      successTitle: 'Record Deleted',
      onConfirm: null,
    });
  }, []);

  const requestDeleteAll = useCallback(({ moduleName, affectedCount = 0, onConfirm }) => {
    setDeleteAllModal({
      open: true,
      moduleName,
      affectedCount,
      onConfirm,
    });
  }, []);

  const closeDeleteAllModal = useCallback(() => {
    setDeleteAllModal({
      open: false,
      moduleName: '',
      affectedCount: 0,
      onConfirm: null,
    });
  }, []);

  const canDelete = Boolean(clinicSettings?.enable_delete_option);
  const canExport = Boolean(clinicSettings?.enable_export_options);
  const isAdminOrOwner = Boolean(
    user && ['ADMIN', 'OWNER'].includes(String(user.role || '').toUpperCase())
  );
  const canDeleteAll = Boolean(
    canDelete && clinicSettings?.enable_delete_all_records && isAdminOrOwner
  );

  const activeCounters = counters.filter((c) => c.is_active);
  const canSwitchCounter = Boolean(isAdminOrOwner || !user?.assigned_counter_id);
  const activeCounter = (() => {
    if (!activeCounters.length) return null;
    if (!canSwitchCounter && user?.assigned_counter_id) {
      const fixed = activeCounters.find((c) => c.id === user.assigned_counter_id);
      if (fixed) return fixed;
    }
    if (selectedCounterId) {
      const chosen = activeCounters.find((c) => c.id === Number(selectedCounterId));
      if (chosen) return chosen;
    }
    if (user?.assigned_counter_id) {
      const assigned = activeCounters.find((c) => c.id === user.assigned_counter_id);
      if (assigned) return assigned;
    }
    return activeCounters.find((c) => c.is_default) || activeCounters[0];
  })();

  const activeCounterName = activeCounter?.name || clinicSettings?.operator_name || 'Counter 1';

  const selectCounter = useCallback((id) => {
    const numId = id ? Number(id) : null;
    setSelectedCounterId(numId);
    try {
      if (numId) localStorage.setItem('alfacare_active_counter_id', String(numId));
      else localStorage.removeItem('alfacare_active_counter_id');
    } catch {
      // ignore
    }
  }, []);

  const isVirtualPrinter = (name = '') => {
    const l = String(name || '').toLowerCase();
    return l.includes('onenote') || l.includes('microsoft print to pdf') || l.includes('xps document');
  };

  const localReportPrinter = (() => {
    if (printersInfo?.a4_printer) return printersInfo.a4_printer;
    if (clinicSettings?.default_printer_name && !isVirtualPrinter(clinicSettings.default_printer_name)) {
      return clinicSettings.default_printer_name;
    }
    if (printersInfo?.system_default && !isVirtualPrinter(printersInfo.system_default)) {
      return printersInfo.system_default;
    }
    return '';
  })();

  const triggerTablePrint = useCallback(async (job) => {
    const fallbackBrowserPrint = () => {
      setActivePrintJob({
        companyName: clinicSettings?.clinic_name,
        printedBy: activeCounterName,
        ...job,
      });
      const cleanup = () => {
        setActivePrintJob(null);
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      setTimeout(() => {
        window.print();
      }, 60);
    };

    if (!job?.browserOnly && localReportPrinter && Array.isArray(job?.columns) && job.columns.length > 0) {
      try {
        const res = await api.post('/printers/print-table', {
          title: job.title || 'Report Table',
          filter_summary: job.filterSummary || '',
          columns: job.columns.map((c) => ({
            key: c.key,
            header: c.header,
            kind: c.kind || 'text',
            align: c.align || 'left',
            sum: Boolean(c.sum),
            wide: Boolean(c.wide),
            empty: c.empty || '',
          })),
          rows: job.rows || [],
          counter_id: activeCounter?.id || null,
          counter_name: activeCounterName,
          printer_name: localReportPrinter,
          orientation: job.orientation || (job.columns.length >= 7 ? 'landscape' : 'portrait'),
          empty_text: job.emptyText || 'No records found matching the selected filters.',
        });
        if (res.data?.status === 'saved_pdf') {
          addToast({
            title: 'Report PDF Saved',
            message: `Saved to ${res.data.pdf_path}`,
            type: 'success',
          });
          return;
        }
        addToast({
          title: 'Sent to Local Printer',
          message: `Printed cleanly to ${res.data?.printer || localReportPrinter} (${res.data?.orientation || 'A4'}).`,
          type: 'success',
        });
        return;
      } catch (err) {
        addToast({
          title: 'Local Printer Unavailable',
          message: err.response?.data?.detail || 'Opening browser print preview instead.',
          type: 'error',
        });
      }
    }

    fallbackBrowserPrint();
  }, [clinicSettings?.clinic_name, activeCounter?.id, activeCounterName, localReportPrinter, addToast]);

  const openQuickReceivePayment = useCallback(async (invoice = null, onSuccess = null) => {
    if (invoice) {
      setPaymentModal({ open: true, invoice, onSuccess });
      return;
    }
    try {
      const res = await api.get('/invoices?outstanding_only=true');
      const first = res.data.items?.[0];
      if (!first) {
        addToast({ title: 'No Pending Dues', message: 'All invoices are currently settled.', type: 'success' });
        return;
      }
      setPaymentModal({
        open: true,
        invoice: {
          invoice_id: first.id,
          invoice_no: first.invoice_no,
          patient_name: first.patient_name,
          patient_code: first.patient_code,
          patient_mobile: first.patient_mobile,
          total: first.net_amount,
          paid: first.paid_amount,
          due: first.due_amount,
        },
        onSuccess,
      });
    } catch {
      addToast({ title: 'Error', message: 'Failed to load pending invoices.', type: 'error' });
    }
  }, [addToast]);

  const openLastReceipt = useCallback(async () => {
    try {
      const res = await api.get('/payments');
      const items = res.data.items || [];
      if (!items.length) {
        addToast({ title: 'No Receipts', message: 'No payment receipts found yet.', type: 'error' });
        return;
      }
      const last = items[items.length - 1];
      setReceiptModal({ open: true, invoiceId: last.invoice_id, paymentId: last.id });
    } catch {
      addToast({ title: 'Error', message: 'Unable to open latest receipt.', type: 'error' });
    }
  }, [addToast]);

  return (
    <AppContext.Provider
      value={{
        darkMode,
        setDarkMode,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileMenuOpen,
        setMobileMenuOpen,
        badges,
        refreshBadges,
        clinicSettings,
        setClinicSettings,
        refreshSettings,
        printersInfo,
        refreshPrinters,
        paymentModes,
        activePaymentModes: paymentModes.filter((m) => m.is_active),
        refreshPaymentModes,
        counters,
        activeCounters,
        activeCounter,
        activeCounterName,
        canSwitchCounter,
        selectCounter,
        refreshCounters,
        commandOpen,
        setCommandOpen,
        shortcutsOpen,
        setShortcutsOpen,
        patientModal,
        setPatientModal,
        doctorModal,
        setDoctorModal,
        paymentModal,
        setPaymentModal,
        receiptModal,
        setReceiptModal,
        canDelete,
        canDeleteAll,
        canExport,
        localReportPrinter,
        isAdminOrOwner,
        activePrintJob,
        triggerTablePrint,
        deleteModal,
        requestDelete,
        closeDeleteModal,
        deleteAllModal,
        requestDeleteAll,
        closeDeleteAllModal,
        openQuickReceivePayment,
        openLastReceipt,
        toasts,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
