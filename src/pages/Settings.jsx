import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Building2,
  Upload,
  Image as ImageIcon,
  Receipt,
  SlidersHorizontal,
  Save,
  RotateCcw,
  Keyboard,
  Printer,
  Moon,
  Sun,
  CheckCircle2,
  Search,
  History,
  Star,
  X,
  ArrowUpRight,
  ArrowLeft,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  Clock,
  Users,
  UserPlus,
  Ban,
  FileSpreadsheet,
  Monitor,
  Plus,
  Pencil,
} from 'lucide-react';
import api from '../api/client';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import DeleteButton from '../components/common/DeleteButton';
import DeleteAllButton from '../components/common/DeleteAllButton';
import TableExportActions from '../components/common/TableExportActions';

const VALID_SECTIONS = new Set(['clinic', 'billing', 'printers', 'counter', 'deletion', 'exports', 'users']);
const DEFAULT_RECENT = ['clinic', 'billing', 'printers', 'counter', 'deletion', 'exports', 'users'];

export default function Settings() {
  const { section } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tabParam = searchParams.get('tab');

  const activeSection = VALID_SECTIONS.has(section)
    ? section
    : VALID_SECTIONS.has(tabParam)
    ? tabParam
    : null;

  const { user: authUser } = useAuth();
  const {
    clinicSettings,
    setClinicSettings,
    refreshSettings,
    printersInfo,
    refreshPrinters,
    activePaymentModes,
    counters,
    activeCounters,
    activeCounter,
    selectCounter,
    refreshCounters,
    darkMode,
    setDarkMode,
    setShortcutsOpen,
    refreshBadges,
    isAdminOrOwner,
    addToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [form, setForm] = useState(clinicSettings);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoFileInputRef = useRef(null);
  const [printers, setPrinters] = useState([]);
  const [testingPrint, setTestingPrint] = useState(false);
  const [receiptPrinter, setReceiptPrinter] = useState('');
  const [receiptWidthMm, setReceiptWidthMm] = useState(80);
  const [a4Printer, setA4Printer] = useState('');
  const [savingRouting, setSavingRouting] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [showTrashTable, setShowTrashTable] = useState(false);
  const [trashSubTab, setTrashSubTab] = useState('trash'); // 'trash' | 'audit'
  const [trashModuleFilter, setTrashModuleFilter] = useState('all');
  const [trashSearch, setTrashSearch] = useState('');
  const [trashData, setTrashData] = useState({ total_count: 0, retention_days: 7, modules: [], items: [] });
  const [loadingTrash, setLoadingTrash] = useState(false);
  const [restoringKey, setRestoringKey] = useState('');
  const [usersList, setUsersList] = useState([]);
  const [sessionsList, setSessionsList] = useState([]);
  const [newUserForm, setNewUserForm] = useState({ username: '', full_name: '', role: 'Staff', assigned_counter_id: '' });
  const [savingUser, setSavingUser] = useState(false);

  const emptyCounterForm = {
    code: '',
    name: '',
    initials: '',
    description: '',
    printer_name: '',
    is_default: false,
    is_active: true,
  };
  const [counterForm, setCounterForm] = useState(emptyCounterForm);
  const [editingCounterId, setEditingCounterId] = useState(null);
  const [showCounterForm, setShowCounterForm] = useState(false);
  const [savingCounter, setSavingCounter] = useState(false);

  const loadUsersAndSessions = async () => {
    if (!isAdminOrOwner) return;
    try {
      const [uRes, sRes] = await Promise.all([api.get('/auth/users'), api.get('/auth/sessions')]);
      setUsersList(uRes.data?.items || []);
      setSessionsList(sRes.data?.items || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (activeSection === 'users') {
      loadUsersAndSessions();
      refreshCounters();
    } else if (activeSection === 'counter') {
      refreshCounters();
    }
  }, [activeSection, isAdminOrOwner, refreshCounters]);

  const loadAuditLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await api.get('/settings/audit-logs?limit=50');
      setAuditLogs(res.data?.items || []);
    } catch {
      // ignore
    } finally {
      setLoadingLogs(false);
    }
  };

  const loadTrashBin = async (mod = trashModuleFilter, qText = trashSearch) => {
    setLoadingTrash(true);
    try {
      const res = await api.get(
        `/settings/trash?module=${encodeURIComponent(mod)}&search=${encodeURIComponent(qText)}`
      );
      setTrashData(res.data || { total_count: 0, retention_days: 7, modules: [], items: [] });
    } catch {
      // ignore
    } finally {
      setLoadingTrash(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'deletion') {
      loadAuditLogs();
      loadTrashBin(trashModuleFilter, trashSearch);
    }
  }, [activeSection, trashModuleFilter, trashSearch]);

  const handleRestoreItem = async (item) => {
    const key = `${item.module}:${item.record_id}`;
    setRestoringKey(key);
    try {
      const res = await api.post('/settings/trash/restore', {
        module: item.module,
        record_id: item.record_id,
      });
      addToast({ title: 'Record Restored', message: res.data?.message || 'Record reverted.', type: 'success' });
      loadTrashBin();
      loadAuditLogs();
      refreshBadges();
    } catch (err) {
      addToast({
        title: 'Restore Failed',
        message: err.response?.data?.detail || 'Could not restore record.',
        type: 'error',
      });
    } finally {
      setRestoringKey('');
    }
  };

  const handleRestoreAll = async () => {
    setRestoringKey('ALL');
    try {
      const res = await api.post('/settings/trash/restore-all', {
        module: trashModuleFilter || 'all',
      });
      addToast({ title: 'Records Restored', message: res.data?.message || 'All selected records reverted.', type: 'success' });
      loadTrashBin();
      loadAuditLogs();
      refreshBadges();
    } catch (err) {
      addToast({
        title: 'Bulk Restore Failed',
        message: err.response?.data?.detail || 'Could not restore records.',
        type: 'error',
      });
    } finally {
      setRestoringKey('');
    }
  };

  const handlePermanentPurge = async (item) => {
    const key = `purge:${item.module}:${item.record_id}`;
    setRestoringKey(key);
    try {
      const res = await api.delete(`/settings/trash/${encodeURIComponent(item.module)}/${encodeURIComponent(item.record_id)}`);
      addToast({ title: 'Permanently Deleted', message: res.data?.message || 'Record purged.', type: 'success' });
      loadTrashBin();
      loadAuditLogs();
    } catch (err) {
      addToast({
        title: 'Purge Blocked',
        message: err.response?.data?.detail || 'Could not permanently delete record.',
        type: 'error',
      });
    } finally {
      setRestoringKey('');
    }
  };

  const [recentIds, setRecentIds] = useState(() => {
    try {
      const raw = localStorage.getItem('alfacare_recent_settings');
      if (raw) return JSON.parse(raw);
    } catch {}
    return DEFAULT_RECENT;
  });

  const [starredIds, setStarredIds] = useState(() => {
    try {
      const raw = localStorage.getItem('alfacare_starred_settings');
      if (raw) return JSON.parse(raw);
    } catch {}
    return ['clinic', 'billing'];
  });

  useEffect(() => {
    setForm(clinicSettings);
  }, [clinicSettings]);

  useEffect(() => {
    if (printersInfo?.printers?.length) {
      setPrinters(printersInfo.printers);
      setReceiptPrinter(printersInfo.receipt_printer || printersInfo.system_default || '');
      setReceiptWidthMm(printersInfo.receipt_width_mm || 80);
      setA4Printer(printersInfo.a4_printer || '');
    } else {
      api
        .get('/printers')
        .then((res) => {
          setPrinters(res.data.printers || []);
          setReceiptPrinter(res.data.receipt_printer || res.data.system_default || '');
          setReceiptWidthMm(res.data.receipt_width_mm || 80);
          setA4Printer(res.data.a4_printer || '');
        })
        .catch(() => {});
    }
  }, [printersInfo]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLogoFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      addToast({
        title: 'Invalid Image Format',
        message: 'Please upload a PNG, JPG, or WEBP logo image.',
        type: 'error',
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      addToast({
        title: 'File Too Large',
        message: 'Logo image must be 2 MB or smaller.',
        type: 'error',
      });
      return;
    }

    setUploadingLogo(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      const res = await api.post('/settings/logo', { logo_data_url: dataUrl });
      setClinicSettings(res.data);
      setForm(res.data);
      addToast({
        title: 'Logo Uploaded',
        message: 'Your clinic / medical store logo is now live across the header and receipts.',
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Upload Failed',
        message: err.response?.data?.detail || err.message || 'Could not upload logo.',
        type: 'error',
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    setUploadingLogo(true);
    try {
      const res = await api.delete('/settings/logo');
      setClinicSettings(res.data);
      setForm(res.data);
      addToast({
        title: 'Logo Reset',
        message: 'Restored default Alfa Care logo.',
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Reset Failed',
        message: err.response?.data?.detail || 'Could not reset logo.',
        type: 'error',
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.clinic_name?.trim() || !form.branch_label?.trim()) {
      addToast({
        title: 'Validation Error',
        message: 'Clinic Name and Branch Label are required.',
        type: 'error',
      });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        clinic_name: form.clinic_name.trim(),
        branch_label: form.branch_label.trim(),
        phone: form.phone || '',
        email: form.email || '',
        address: form.address || '',
        gstin: form.gstin || '',
        reg_no: form.reg_no || '',
        invoice_prefix: form.invoice_prefix || 'INV-2026-',
        receipt_prefix: form.receipt_prefix || 'RC-2026-',
        default_payment_mode: form.default_payment_mode || activePaymentModes?.[0]?.name || 'UPI',
        default_print_format: form.default_print_format || 'A4',
        default_printer_name: form.default_printer_name || '',
        receipt_footer: form.receipt_footer || '',
        show_doctor_on_receipt: Boolean(form.show_doctor_on_receipt),
        operator_name: form.operator_name || 'Counter 1',
        operator_initials: (form.operator_initials || 'RC').slice(0, 4).toUpperCase(),
        operator_role: form.operator_role || 'Admin',
        enable_delete_option: Boolean(form.enable_delete_option),
        enable_delete_all_records: Boolean(form.enable_delete_option && form.enable_delete_all_records),
        enable_export_options: Boolean(form.enable_export_options ?? true),
        default_dark_mode: Boolean(form.default_dark_mode),
      };
      const res = await api.put('/settings', payload);
      setClinicSettings(res.data);
      setDarkMode(Boolean(res.data.default_dark_mode));
      addToast({
        title: 'Settings Saved',
        message: 'Clinic & counter configuration updated in SQLite.',
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Save Failed',
        message: err.response?.data?.detail || 'Could not update clinic settings.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetForm = () => {
    setForm(clinicSettings);
    addToast({
      title: 'Changes Reverted',
      message: 'Restored last saved configuration.',
      type: 'success',
    });
  };

  const directorySections = useMemo(
    () => [
      {
        title: 'Clinic & Identity Configuration',
        accent: 'bg-teal-500',
        items: [
          {
            id: 'clinic',
            title: 'Clinic Profile & Identity',
            subtitle: 'Medical store / clinic logo, center name, branch badge, phone, email, reg no. & address',
            badge: form.gstin || form.branch_label || 'Configured',
            icon: Building2,
            iconTone: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
            path: '/settings/clinic',
          },
        ],
      },
      {
        title: 'Billing, Printers & Counter Operations',
        accent: 'bg-indigo-500',
        items: [
          {
            id: 'billing',
            title: 'Billing, Prefix & Receipt Defaults',
            subtitle: 'Invoice/receipt prefixes, default payment mode, print format & footer notes',
            badge: `${form.default_payment_mode || 'Default'} • ${form.default_print_format || 'Thermal'}`,
            icon: Receipt,
            iconTone: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
            path: '/settings/billing',
          },
          {
            id: 'printers',
            title: 'Local Printers & Role Routing',
            subtitle: 'Thermal counter slip printer, 80/58mm roll width, A4 printer & test slip',
            badge: `${printers.length} Printers`,
            icon: Printer,
            iconTone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
            path: '/settings/printers',
          },
          {
            id: 'counter',
            title: 'Counter & UI Preferences',
            subtitle: 'Multi-counter setup (Counter 1, Counter 2...), active desk, dark mode & shortcuts',
            badge: `${counters.length || 1} Counter${counters.length === 1 ? '' : 's'} • ${activeCounter?.name || form.operator_name || 'Counter 1'}`,
            icon: SlidersHorizontal,
            iconTone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
            path: '/settings/counter',
          },
        ],
      },
      {
        title: 'Data Safety & Deletion Controls',
        accent: 'bg-rose-500',
        items: [
          {
            id: 'exports',
            title: 'Export, Excel & PDF Controls',
            subtitle: 'Global ON/OFF toggle for Excel, PDF & Print buttons on all tables',
            badge: `Exports: ${(form.enable_export_options ?? true) ? 'ON' : 'OFF'}`,
            icon: FileSpreadsheet,
            iconTone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
            path: '/settings/exports',
          },
          {
            id: 'deletion',
            title: 'Delete & Data Safety Controls',
            subtitle: 'Global Enable Delete Option, Delete All Records, role access & audit trail',
            badge: `Del: ${form.enable_delete_option ? 'ON' : 'OFF'} • All: ${
              form.enable_delete_option && form.enable_delete_all_records ? 'ON' : 'OFF'
            }`,
            icon: ShieldAlert,
            iconTone: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
            path: '/settings/deletion',
          },
          ...(isAdminOrOwner
            ? [
                {
                  id: 'users',
                  title: 'Users & Telegram Auth Access',
                  subtitle: 'Manage Admin, Owner & Staff usernames, login access & active sessions',
                  badge: `${authUser?.role || 'Admin'} (${authUser?.username || ''})`,
                  icon: Users,
                  iconTone: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
                  path: '/settings/users',
                },
              ]
            : []),
        ],
      },
    ],
    [form, printers.length, isAdminOrOwner, authUser]
  );

  const allCards = useMemo(() => directorySections.flatMap((s) => s.items), [directorySections]);

  const recentCards = useMemo(
    () =>
      recentIds
        .map((id) => allCards.find((it) => it.id === id))
        .filter(Boolean)
        .slice(0, 4),
    [recentIds, allCards]
  );

  const openSection = (card) => {
    const nextRecent = [card.id, ...recentIds.filter((id) => id !== card.id)].slice(0, 4);
    setRecentIds(nextRecent);
    try {
      localStorage.setItem('alfacare_recent_settings', JSON.stringify(nextRecent));
    } catch {}
    navigate(card.path);
  };

  const toggleStar = (e, id) => {
    e.stopPropagation();
    const next = starredIds.includes(id)
      ? starredIds.filter((s) => s !== id)
      : [...starredIds, id];
    setStarredIds(next);
    try {
      localStorage.setItem('alfacare_starred_settings', JSON.stringify(next));
    } catch {}
  };

  const q = search.trim().toLowerCase();
  const filteredDirectory = useMemo(() => {
    if (!q) return directorySections;
    return directorySections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (it) =>
            it.title.toLowerCase().includes(q) ||
            it.subtitle.toLowerCase().includes(q) ||
            sec.title.toLowerCase().includes(q)
        ),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [directorySections, q]);

  // Settings Hub (block-wise layout matching Masters.jsx)
  if (!activeSection) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-foreground">
              System &amp; Settings Directory
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Centralized configuration for Clinic Profile, Billing Defaults, Local Printers, and Counter Preferences.
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-card p-1.5 shadow-2xs">
            <div className="px-2.5 py-1 hidden sm:flex flex-col leading-tight">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                SQLite Persisted
              </span>
              <span className="text-[11px] font-semibold text-muted-foreground font-mono">
                {allCards.length} Modules • {printers.length} Printers
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/settings/clinic')}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90 transition-colors"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Clinic Profile</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/settings/printers')}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-background text-xs font-semibold text-foreground hover:bg-accent transition-colors"
            >
              <Printer className="h-3.5 w-3.5 text-primary" />
              <span>Printers</span>
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Settings Directory..."
            className="h-10 w-full rounded-xl border border-border/80 bg-card pl-10 pr-9 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground shadow-2xs focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Recently Opened Chips */}
        {!q && recentCards.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <History className="h-3.5 w-3.5" />
              <span>Recently Opened</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {recentCards.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openSection(item)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/80 bg-card text-xs font-semibold text-foreground hover:border-primary/50 hover:bg-primary/5 transition-colors shadow-2xs"
                  >
                    <Icon className="h-3.5 w-3.5 text-primary" />
                    <span>{item.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Categorized Settings Blocks */}
        <div className="space-y-7">
          {filteredDirectory.map((sec) => (
            <section key={sec.title} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${sec.accent}`} />
                <h2 className="text-sm font-bold text-foreground tracking-tight">
                  {sec.title}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  const starred = starredIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => openSection(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openSection(item);
                        }
                      }}
                      className={`group flex items-start gap-3.5 rounded-xl border bg-card p-4 text-left transition-all duration-150 cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                        starred
                          ? 'border-primary/60 ring-1 ring-primary/15 shadow-xs'
                          : 'border-border/80 shadow-2xs hover:border-primary/50'
                      }`}
                    >
                      <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${item.iconTone}`}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-bold text-foreground group-hover:text-primary transition-colors truncate">
                            {item.title}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => toggleStar(e, item.id)}
                            aria-label={starred ? 'Remove favorite' : 'Mark favorite'}
                            className="p-0.5 rounded hover:bg-muted/70 shrink-0 transition-colors"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                starred
                                  ? 'text-amber-500 fill-amber-400'
                                  : 'text-muted-foreground/40 group-hover:text-muted-foreground'
                              }`}
                            />
                          </button>
                        </div>

                        <p className="text-xs text-muted-foreground leading-snug mt-1">
                          {item.subtitle}
                        </p>

                        <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/50 gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-mono font-bold truncate max-w-[140px]">
                            {item.badge}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-muted-foreground group-hover:text-primary transition-colors shrink-0">
                            <span>Configure</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {filteredDirectory.length === 0 && (
            <div className="rounded-xl border border-border/80 bg-card p-8 text-center text-xs text-muted-foreground">
              No settings match &ldquo;{search}&rdquo;.
            </div>
          )}
        </div>
      </div>
    );
  }

  const sectionMeta = allCards.find((c) => c.id === activeSection) || allCards[0];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              {sectionMeta.title}
            </h1>
            <span className="px-2 py-0.5 rounded-md border border-primary/20 bg-primary/10 text-primary text-xs font-bold">
              SQLite Persisted
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {sectionMeta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {form.updated_at && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/80 bg-card text-[11px] font-medium text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Last saved: {form.updated_at}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-input bg-card text-xs font-semibold hover:bg-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Settings</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {activeSection === 'clinic' && (
          <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-5">
            <div className="border-b border-border/70 pb-3">
              <h2 className="text-sm font-bold text-foreground">Clinic Profile &amp; Header Identity</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Shown in the header bar, printed A4 invoices, and 3-inch thermal receipts.
              </p>
            </div>

            {/* Medical Store / Clinic Logo Upload */}
            <div className="rounded-lg border border-border/80 bg-muted/20 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-xl border border-border bg-white p-1.5 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                  <img
                    src={form.logo_data_url || '/logo.png'}
                    alt="Store Logo Preview"
                    data-testid="clinic-logo-preview"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground">Medical Store / Clinic Logo</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        form.logo_data_url
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {form.logo_data_url ? 'Custom Logo Active' : 'Default Logo'}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Upload PNG, JPG or WEBP (max 2 MB). Appears in the left sidebar and printed receipts.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={logoFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  data-testid="clinic-logo-input"
                  onChange={handleLogoFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingLogo}
                  onClick={() => logoFileInputRef.current?.click()}
                  data-testid="upload-clinic-logo-btn"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingLogo ? 'Uploading...' : form.logo_data_url ? 'Change Logo' : 'Upload Logo'}</span>
                </button>
                {form.logo_data_url && (
                  <button
                    type="button"
                    disabled={uploadingLogo}
                    onClick={handleRemoveLogo}
                    data-testid="remove-clinic-logo-btn"
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-rose-500/40 bg-rose-500/5 text-rose-600 text-xs font-semibold hover:bg-rose-500/10 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Reset Default</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Clinic / Center Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.clinic_name || ''}
                  onChange={(e) => handleChange('clinic_name', e.target.value)}
                  placeholder="Alfa Care Pathology & Physiotherapy"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Header Branch Badge <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.branch_label || ''}
                  onChange={(e) => handleChange('branch_label', e.target.value)}
                  placeholder="Main Pathology & Rehab Clinic"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={form.phone || ''}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  placeholder="+91 98201 55440"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Clinic Email
                </label>
                <input
                  type="email"
                  value={form.email || ''}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="care@alfaclinic.in"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Lab Registration No.
                </label>
                <input
                  type="text"
                  value={form.reg_no || ''}
                  onChange={(e) => handleChange('reg_no', e.target.value)}
                  placeholder="MH/MUM/LAB/2026-0412"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  GSTIN / Tax ID
                </label>
                <input
                  type="text"
                  value={form.gstin || ''}
                  onChange={(e) => handleChange('gstin', e.target.value)}
                  placeholder="27AABCA9012K1Z5"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Clinic Address
                </label>
                <textarea
                  rows={2}
                  value={form.address || ''}
                  onChange={(e) => handleChange('address', e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>
        )}

        {activeSection === 'billing' && (
          <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
            <div className="border-b border-border/70 pb-3">
              <h2 className="text-sm font-bold text-foreground">Billing, Prefix &amp; Receipt Defaults</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Configure receipt formatting, default mode of payment, and footer notes.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Invoice Number Prefix
                </label>
                <input
                  type="text"
                  value={form.invoice_prefix || ''}
                  onChange={(e) => handleChange('invoice_prefix', e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Receipt Number Prefix
                </label>
                <input
                  type="text"
                  value={form.receipt_prefix || ''}
                  onChange={(e) => handleChange('receipt_prefix', e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Default Payment Mode
                </label>
                <select
                  value={form.default_payment_mode || (activePaymentModes?.[0]?.name || '')}
                  onChange={(e) => handleChange('default_payment_mode', e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {(activePaymentModes || []).map((m) => (
                    <option key={m.id} value={m.name}>{m.name}</option>
                  ))}
                  {form.default_payment_mode &&
                    !(activePaymentModes || []).some((m) => m.name === form.default_payment_mode) && (
                      <option value={form.default_payment_mode}>{form.default_payment_mode}</option>
                    )}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Default Print Format
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['A4', 'Thermal'].map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => handleChange('default_print_format', fmt)}
                      className={`h-9 rounded-md border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        form.default_print_format === fmt
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-input bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>{fmt === 'A4' ? 'A4 Sheet' : 'Thermal 3-Inch'}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Receipt Footer Note
                </label>
                <textarea
                  rows={2}
                  value={form.receipt_footer || ''}
                  onChange={(e) => handleChange('receipt_footer', e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="md:col-span-2 flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-semibold text-foreground">Show Referring Doctor on Printed Receipt</div>
                  <div className="text-[11px] text-muted-foreground">
                    Prints referral doctor details below patient demographics on A4 &amp; Thermal slips.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(form.show_doctor_on_receipt)}
                  onChange={(e) => handleChange('show_doctor_on_receipt', e.target.checked)}
                  className="h-4 w-4 accent-primary rounded cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {activeSection === 'printers' && (
          <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
              <div>
                <h2 className="text-sm font-bold text-foreground">ALFA Role-Based Local Printer Routing</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Assign hardware printers separately for Counter Thermal Receipts (80mm/58mm) and A4 Reports.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await api.get('/printers?refresh=true');
                  setPrinters(res.data.printers || []);
                  refreshPrinters();
                  addToast({
                    title: 'Printers Refreshed',
                    message: `Found ${(res.data.printers || []).length} Windows printer(s).`,
                    type: 'success',
                  });
                }}
                className="inline-flex items-center gap-1 h-8 px-3 rounded border border-input bg-background text-xs font-semibold hover:bg-accent"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Refresh System Printers</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  1. Receipt / Cash Bill Printer (Thermal)
                </label>
                <select
                  value={receiptPrinter}
                  onChange={(e) => {
                    setReceiptPrinter(e.target.value);
                    handleChange('default_printer_name', e.target.value);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">-- Select Counter Printer --</option>
                  {printers
                    .filter((p) => !p.name.toLowerCase().includes('onenote'))
                    .map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} ({p.availability || 'Available'}) {p.is_thermal ? '[Thermal]' : ''}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Roll Width
                </label>
                <select
                  value={receiptWidthMm}
                  onChange={(e) => setReceiptWidthMm(Number(e.target.value))}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs font-semibold"
                >
                  <option value={80}>80mm (3-Inch)</option>
                  <option value={58}>58mm (2-Inch)</option>
                </select>
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  2. A4 Invoice, Lab Report &amp; Table Print Printer
                </label>
                <p className="text-[11px] text-muted-foreground">
                  Used automatically for direct local printing from Receipts, Business Reports, Patients, Billing, Doctors &amp; all module tables.
                </p>
                <select
                  value={a4Printer}
                  onChange={(e) => setA4Printer(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">-- Select A4 / PDF Printer --</option>
                  {printers
                    .filter((p) => !p.name.toLowerCase().includes('onenote'))
                    .map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} ({p.availability || 'Available'})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={savingRouting}
                onClick={async () => {
                  setSavingRouting(true);
                  try {
                    await api.post('/printers/configure-dual', {
                      receipt_printer: receiptPrinter || '',
                      receipt_width_mm: Number(receiptWidthMm) || 80,
                      a4_printer: a4Printer || '',
                    });
                    refreshPrinters();
                    refreshSettings();
                    addToast({
                      title: 'Printer Routing Saved',
                      message: `Receipt: ${receiptPrinter || 'None'} (${receiptWidthMm}mm) • A4/Table: ${a4Printer || 'System Default'}`,
                      type: 'success',
                    });
                  } catch (err) {
                    addToast({
                      title: 'Routing Save Failed',
                      message: err.response?.data?.detail || 'Could not save printer routing.',
                      type: 'error',
                    });
                  } finally {
                    setSavingRouting(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-2xs hover:bg-primary/90 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingRouting ? 'Saving...' : 'Save Printer Routing'}</span>
              </button>

              <button
                type="button"
                disabled={testingPrint}
                onClick={async () => {
                  setTestingPrint(true);
                  try {
                    const res = await api.post('/printers/test', {
                      printer_name: receiptPrinter || form.default_printer_name || null,
                      paper_width_mm: Number(receiptWidthMm) || 80,
                    });
                    addToast({
                      title: 'Test Slip Sent',
                      message: `Printed HTML test slip to ${res.data.printer}.`,
                      type: 'success',
                    });
                  } catch (err) {
                    addToast({
                      title: 'Printer Error',
                      message: err.response?.data?.detail || 'Could not reach selected printer.',
                      type: 'error',
                    });
                  } finally {
                    setTestingPrint(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-card hover:bg-accent text-xs font-semibold disabled:opacity-50"
              >
                <Printer className="h-3.5 w-3.5 text-primary" />
                <span>{testingPrint ? 'Printing...' : 'Test Thermal Print'}</span>
              </button>
            </div>

            {(printersInfo?.masters || []).length > 0 && (
              <div className="pt-3 border-t border-border/70 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-foreground">
                    Configured Printer Routes ({printersInfo.masters.length})
                  </div>
                  <DeleteAllButton
                    moduleName="Configured Printer Masters"
                    count={printersInfo.masters.length}
                    endpoint="/printers/masters"
                    onDeleted={refreshPrinters}
                  />
                </div>
                <div className="divide-y divide-border/60 rounded-lg border border-border/70 overflow-hidden">
                  {printersInfo.masters.map((pm) => (
                    <div key={pm.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs bg-background">
                      <div className="min-w-0">
                        <div className="font-bold text-foreground flex items-center gap-2">
                          <span>{pm.title}</span>
                          {pm.is_default && (
                            <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">
                              DEFAULT
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground truncate">
                          {pm.device_name} • {pm.printer_role} • {pm.paper_width_mm}mm
                        </div>
                      </div>
                      <DeleteButton
                        recordName={pm.title}
                        recordDetails={`${pm.device_name} (${pm.printer_role})`}
                        endpoint={`/printers/masters/${pm.id}`}
                        onDeleted={refreshPrinters}
                        title="Delete printer route"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeSection === 'counter' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
              <div className="border-b border-border/70 pb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Monitor className="h-4 w-4 text-primary" />
                    <span>Billing Counters Management (Multi-Counter)</span>
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Create Counter 1, Counter 2, Physio Desk, etc. Select active counter on this PC or assign fixed counters to staff users.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-primary/10 text-primary text-xs font-bold">
                    Active Here: {activeCounter?.name || form.operator_name || 'Counter 1'}
                  </span>
                  {isAdminOrOwner && (
                    <button
                      type="button"
                      data-testid="toggle-counter-form-btn"
                      onClick={() => {
                        if (showCounterForm) {
                          setShowCounterForm(false);
                          setEditingCounterId(null);
                          setCounterForm(emptyCounterForm);
                        } else {
                          setEditingCounterId(null);
                          setCounterForm(emptyCounterForm);
                          setShowCounterForm(true);
                        }
                      }}
                      className="h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 inline-flex items-center gap-1.5"
                    >
                      {showCounterForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      <span>{showCounterForm ? 'Hide Form' : 'Add Counter'}</span>
                    </button>
                  )}
                </div>
              </div>

              {isAdminOrOwner && showCounterForm && (
                <div className="rounded-lg border border-border/80 bg-muted/20 p-4 space-y-3">
                  <div className="text-xs font-bold text-foreground flex items-center justify-between">
                    <span>{editingCounterId ? 'Edit Billing Counter' : 'Add New Billing Counter'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCounterForm(false);
                        setEditingCounterId(null);
                        setCounterForm(emptyCounterForm);
                      }}
                      className="text-[11px] font-semibold text-muted-foreground hover:text-foreground underline"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Code *</label>
                      <input
                        data-testid="counter-code-input"
                        value={counterForm.code}
                        onChange={(e) => setCounterForm({ ...counterForm, code: e.target.value.toUpperCase() })}
                        placeholder="e.g. C2"
                        maxLength={20}
                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs font-mono uppercase"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Counter Name *</label>
                      <input
                        data-testid="counter-name-input"
                        value={counterForm.name}
                        onChange={(e) => setCounterForm({ ...counterForm, name: e.target.value })}
                        placeholder="e.g. Counter 2"
                        maxLength={80}
                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Initials</label>
                      <input
                        data-testid="counter-initials-input"
                        value={counterForm.initials}
                        onChange={(e) => setCounterForm({ ...counterForm, initials: e.target.value.toUpperCase() })}
                        placeholder="e.g. C2"
                        maxLength={8}
                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs font-mono uppercase"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Counter Printer (Optional)</label>
                      <select
                        data-testid="counter-printer-select"
                        value={counterForm.printer_name}
                        onChange={(e) => setCounterForm({ ...counterForm, printer_name: e.target.value })}
                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="">Use Global Clinic Default Printer</option>
                        {printers.map((p) => (
                          <option key={p.name} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Desk / Location Note</label>
                      <input
                        data-testid="counter-desc-input"
                        value={counterForm.description}
                        onChange={(e) => setCounterForm({ ...counterForm, description: e.target.value })}
                        placeholder="e.g. Second Floor Physio & Panchakarma Reception"
                        maxLength={200}
                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-4 lg:col-span-2 h-9">
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={counterForm.is_default}
                          onChange={(e) => setCounterForm({ ...counterForm, is_default: e.target.checked })}
                          className="rounded border-input accent-primary"
                        />
                        <span>Default</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={counterForm.is_active}
                          onChange={(e) => setCounterForm({ ...counterForm, is_active: e.target.checked })}
                          className="rounded border-input accent-primary"
                        />
                        <span>Active</span>
                      </label>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        data-testid="counter-save-btn"
                        disabled={savingCounter}
                        onClick={async () => {
                          if (!counterForm.code.trim() || !counterForm.name.trim()) {
                            addToast({ title: 'Validation Error', message: 'Counter Code and Name are required.', type: 'error' });
                            return;
                          }
                          setSavingCounter(true);
                          try {
                            const payload = {
                              ...counterForm,
                              initials: counterForm.initials.trim() || counterForm.code.trim().slice(0, 4).toUpperCase(),
                            };
                            if (editingCounterId) {
                              await api.put(`/counters/${editingCounterId}`, payload);
                              addToast({ title: 'Counter Updated', message: `${payload.name} updated.`, type: 'success' });
                            } else {
                              await api.post('/counters', payload);
                              addToast({ title: 'Counter Added', message: `${payload.name} created successfully.`, type: 'success' });
                            }
                            setCounterForm(emptyCounterForm);
                            setEditingCounterId(null);
                            setShowCounterForm(false);
                            await Promise.all([refreshCounters(), refreshSettings()]);
                          } catch (err) {
                            addToast({ title: 'Counter Save Failed', message: err.response?.data?.detail || 'Could not save counter.', type: 'error' });
                          } finally {
                            setSavingCounter(false);
                          }
                        }}
                        className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 disabled:opacity-50 inline-flex items-center gap-1.5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{editingCounterId ? 'Update' : 'Add Counter'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-border/80 overflow-hidden">
                <div className="px-4 py-2.5 bg-muted/20 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Registered Counters ({counters.length})
                  </span>
                  <TableExportActions
                    compact
                    title="Billing Counters Master"
                    columns={[
                      { key: 'code', header: 'Code', kind: 'text', align: 'center' },
                      { key: 'name', header: 'Counter Name', kind: 'text', align: 'left' },
                      { key: 'initials', header: 'Initials', kind: 'text', align: 'center' },
                      { key: 'description', header: 'Desk Note', kind: 'text', align: 'left' },
                      { key: 'printer_name', header: 'Assigned Printer', kind: 'text', align: 'left' },
                      { key: 'invoices_count', header: 'Invoices', kind: 'number', align: 'right' },
                      { key: 'status_label', header: 'Status', kind: 'status', align: 'center' },
                    ]}
                    rows={counters.map((c) => ({
                      ...c,
                      printer_name: c.printer_name || 'Global Default',
                      status_label: c.is_active ? (c.is_default ? 'DEFAULT' : 'ACTIVE') : 'INACTIVE',
                    }))}
                    filenameBase="alfacare_counters"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                      <tr>
                        <th className="py-2.5 px-3 text-left font-bold">CODE</th>
                        <th className="py-2.5 px-3 text-left font-bold">COUNTER NAME</th>
                        <th className="py-2.5 px-3 text-left font-bold">PRINTER</th>
                        <th className="py-2.5 px-3 text-center font-bold">USAGE</th>
                        <th className="py-2.5 px-3 text-center font-bold">STATUS</th>
                        <th className="py-2.5 px-3 text-right font-bold">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {counters.map((c) => {
                        const isHere = activeCounter?.id === c.id;
                        return (
                          <tr key={c.id} className={isHere ? 'bg-primary/5' : 'hover:bg-muted/20'}>
                            <td className="py-2.5 px-3 font-mono font-bold text-foreground">{c.code}</td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-foreground flex items-center gap-1.5">
                                <span>{c.name}</span>
                                <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono">{c.initials}</span>
                                {c.is_default && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 text-[10px] font-bold">
                                    DEFAULT
                                  </span>
                                )}
                              </div>
                              {c.description && <div className="text-[11px] text-muted-foreground">{c.description}</div>}
                            </td>
                            <td className="py-2.5 px-3 text-muted-foreground">{c.printer_name || 'Clinic Default'}</td>
                            <td className="py-2.5 px-3 text-center font-mono text-[11px]">
                              {c.invoices_count ?? 0} bills • {c.users_count ?? 0} users
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  c.is_active ? 'bg-emerald-500/15 text-emerald-700' : 'bg-rose-500/15 text-rose-600'
                                }`}
                              >
                                {c.is_active ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {c.is_active && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      selectCounter(c.id);
                                      addToast({ title: 'Active Counter Switched', message: `This terminal is now billing as ${c.name}.`, type: 'success' });
                                    }}
                                    disabled={isHere}
                                    className={`px-2 py-1 rounded border text-[11px] font-semibold ${
                                      isHere
                                        ? 'border-primary bg-primary/10 text-primary cursor-default'
                                        : 'border-input bg-background hover:bg-accent text-foreground'
                                    }`}
                                  >
                                    {isHere ? 'Active Here' : 'Use Here'}
                                  </button>
                                )}
                                {isAdminOrOwner && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCounterId(c.id);
                                      setShowCounterForm(true);
                                      setCounterForm({
                                        code: c.code,
                                        name: c.name,
                                        initials: c.initials,
                                        description: c.description || '',
                                        printer_name: c.printer_name || '',
                                        is_default: Boolean(c.is_default),
                                        is_active: Boolean(c.is_active),
                                      });
                                    }}
                                    className="p-1.5 rounded border border-input bg-background hover:bg-accent text-muted-foreground hover:text-foreground"
                                    title="Edit Counter"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {!c.is_default && (
                                  <DeleteButton
                                    recordName={c.name}
                                    recordDetails={`Code: ${c.code}`}
                                    endpoint={`/counters/${c.id}`}
                                    onDeleted={refreshCounters}
                                  />
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
              <div className="border-b border-border/70 pb-3">
                <h2 className="text-sm font-bold text-foreground">Default Counter Label &amp; UI Preferences</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Customize fallback counter label, theme preference, and quick utilities.
                </p>
              </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Active Counter / Operator Name
                </label>
                <input
                  type="text"
                  value={form.operator_name || ''}
                  onChange={(e) => handleChange('operator_name', e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Operator Badge Initials (2–4 chars)
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={form.operator_initials || ''}
                  onChange={(e) => handleChange('operator_initials', e.target.value.toUpperCase())}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-mono uppercase text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="md:col-span-2 flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-3.5 py-3">
                <div className="flex items-center gap-2.5">
                  {darkMode ? <Moon className="h-4 w-4 text-primary" /> : <Sun className="h-4 w-4 text-amber-500" />}
                  <div>
                    <div className="text-xs font-semibold text-foreground">Default Dark Mode Appearance</div>
                    <div className="text-[11px] text-muted-foreground">
                      Toggles slate dark surface colors across sidebar, header, cards, and data tables.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !form.default_dark_mode;
                    handleChange('default_dark_mode', next);
                    setDarkMode(next);
                  }}
                  className={`h-8 px-3 rounded-md border text-xs font-semibold transition-colors ${
                    form.default_dark_mode
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-input hover:bg-accent'
                  }`}
                >
                  {form.default_dark_mode ? 'Dark Enabled' : 'Light Mode'}
                </button>
              </div>

              <div className="md:col-span-2 flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-3.5 py-3">
                <div className="flex items-center gap-2.5">
                  <Keyboard className="h-4 w-4 text-primary" />
                  <div>
                    <div className="text-xs font-semibold text-foreground">POS &amp; Counter Keyboard Shortcuts</div>
                    <div className="text-[11px] text-muted-foreground">
                      View quick-billing keys (`F2`–`F12`, `Ctrl+K`, `Ctrl+N`, `Ctrl+P`, `?`).
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShortcutsOpen(true)}
                  className="h-8 px-3 rounded-md border border-input bg-background text-xs font-semibold hover:bg-accent"
                >
                  Open Reference (?)
                </button>
              </div>
            </div>
          </div>
          </div>
        )}

        {activeSection === 'deletion' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
              <div className="border-b border-border/70 pb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    <span>Global Delete &amp; Bulk Safety Controls</span>
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Control individual Delete actions and Admin/Owner Bulk Delete across every module (enforced on both UI and FastAPI backend).
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-md border border-border bg-muted/40 text-[11px] font-bold">
                  Authenticated Role: {authUser?.role || 'Staff'}
                </span>
              </div>

              <div className="rounded-lg border border-border/70 bg-muted/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Signed in as </span>
                  <strong className="text-foreground">{authUser?.full_name || authUser?.username}</strong>{' '}
                  <span className="font-mono text-muted-foreground">({authUser?.username})</span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Only <strong className="text-foreground">Admin</strong> or{' '}
                  <strong className="text-foreground">Owner</strong> users can enable Delete All or restore records.
                </span>
              </div>

              {/* Control 1: Enable Delete Option */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 p-4">
                <div className="space-y-0.5 max-w-2xl">
                  <div className="text-xs font-bold text-foreground flex items-center gap-2">
                    <span>Enable Delete Option</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        form.enable_delete_option
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {form.enable_delete_option ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    When ON, shows Delete buttons with a confirmation modal across Masters, Patients, Doctors, Pathology, Physiotherapy, Panchakarma, and Billing. When OFF, hides all Delete UI and blocks API deletions.
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-input bg-background p-0.5">
                  {[
                    [true, 'ON'],
                    [false, 'OFF'],
                  ].map(([val, lbl]) => (
                    <button
                      key={lbl}
                      type="button"
                      data-testid={`toggle-delete-option-${lbl.toLowerCase()}`}
                      onClick={() => {
                        handleChange('enable_delete_option', val);
                        if (!val) handleChange('enable_delete_all_records', false);
                      }}
                      className={`h-8 px-4 rounded-md text-xs font-bold transition-colors ${
                        Boolean(form.enable_delete_option) === val
                          ? val
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-700 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Control 2: Enable Delete All Records */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 transition-opacity ${
                  form.enable_delete_option
                    ? 'border-rose-500/30 bg-rose-500/5'
                    : 'border-border/60 bg-muted/10 opacity-70'
                }`}
              >
                <div className="space-y-0.5 max-w-2xl">
                  <div className="text-xs font-bold text-foreground flex items-center gap-2">
                    <span>Enable Delete All Records</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        form.enable_delete_option && form.enable_delete_all_records
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {form.enable_delete_option && form.enable_delete_all_records ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Allows authorized Admin/Owner users to bulk-delete unreferenced records within a selected module list (requires typing <span className="font-mono font-bold">DELETE ALL</span> and keeping Enable Delete Option ON).
                  </p>
                  {!form.enable_delete_option && (
                    <p className="text-[11px] font-semibold text-amber-600">
                      Turn ON &ldquo;Enable Delete Option&rdquo; above before enabling Delete All Records.
                    </p>
                  )}
                </div>

                <div className="inline-flex rounded-lg border border-input bg-background p-0.5">
                  {[
                    [true, 'ON'],
                    [false, 'OFF'],
                  ].map(([val, lbl]) => (
                    <button
                      key={lbl}
                      type="button"
                      disabled={!form.enable_delete_option}
                      data-testid={`toggle-delete-all-${lbl.toLowerCase()}`}
                      onClick={() => handleChange('enable_delete_all_records', val)}
                      className={`h-8 px-4 rounded-md text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                        Boolean(form.enable_delete_option && form.enable_delete_all_records) === val
                          ? val
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-slate-700 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Single Unified Hidden-by-Default Deleted Records & Audit Table */}
            <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
              <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Deleted Records &amp; 7-Day Recovery Bin
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[10px] font-bold">
                        {trashData.total_count ?? 0} In Trash • Auto-Deletes After 7 Days
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Deleted records stay hidden from software tables and can be reverted within 1 week before automatic permanent deletion.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="toggle-trash-table-btn"
                  onClick={() => {
                    const next = !showTrashTable;
                    setShowTrashTable(next);
                    if (next) {
                      loadTrashBin();
                      loadAuditLogs();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-input bg-background hover:bg-accent text-xs font-bold"
                >
                  {showTrashTable ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{showTrashTable ? 'Hide Deleted Records Table' : `Show Deleted Records Table (${trashData.total_count ?? 0})`}</span>
                </button>
              </div>

              {showTrashTable && (
                <div className="border-t border-border/70">
                  <div className="px-5 py-3 bg-muted/20 border-b border-border/60 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="inline-flex rounded-lg bg-muted/70 p-0.5 border border-border/70">
                      <button
                        type="button"
                        onClick={() => setTrashSubTab('trash')}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                          trashSubTab === 'trash'
                            ? 'bg-background text-foreground shadow-2xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        7-Day Recovery Bin ({trashData.total_count ?? 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrashSubTab('audit')}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                          trashSubTab === 'audit'
                            ? 'bg-background text-foreground shadow-2xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Audit History ({auditLogs.length})
                      </button>
                    </div>

                    {trashSubTab === 'trash' ? (
                      <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[240px]">
                        <div className="relative max-w-[210px] w-full">
                          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={trashSearch}
                            onChange={(e) => setTrashSearch(e.target.value)}
                            placeholder="Search deleted record..."
                            className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-2.5 text-xs"
                          />
                        </div>
                        <select
                          value={trashModuleFilter}
                          onChange={(e) => setTrashModuleFilter(e.target.value)}
                          className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-semibold"
                        >
                          <option value="all">All Modules ({trashData.total_count ?? 0})</option>
                          {(trashData.modules || []).map((m) => (
                            <option key={m.key} value={m.key}>
                              {m.label} ({m.count})
                            </option>
                          ))}
                        </select>
                        {isAdminOrOwner && (trashData.items || []).length > 0 && (
                          <button
                            type="button"
                            disabled={restoringKey === 'ALL'}
                            onClick={handleRestoreAll}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>{restoringKey === 'ALL' ? 'Reverting...' : 'Revert All'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => loadTrashBin()}
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-input bg-background hover:bg-accent text-xs font-semibold"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${loadingTrash ? 'animate-spin' : ''}`} />
                          <span>Refresh</span>
                        </button>
                        <TableExportActions
                          compact
                          title="7-Day Deleted Records Recovery Bin"
                          filterSummary={trashModuleFilter !== 'all' ? `Module: ${trashModuleFilter}` : ''}
                          columns={[
                            { key: 'module_label', header: 'Module', kind: 'text', align: 'left' },
                            { key: 'record_name', header: 'Record Name', kind: 'text', align: 'left' },
                            { key: 'record_details', header: 'Details', kind: 'wrap', align: 'left', wide: true },
                            { key: 'deleted_by', header: 'Deleted By', kind: 'text', align: 'left' },
                            { key: 'deleted_at_str', header: 'Deleted On', kind: 'text', align: 'center' },
                            { key: 'purge_at_str', header: 'Auto-Delete Date', kind: 'text', align: 'center' },
                          ]}
                          rows={trashData.items || []}
                          filenameBase="alfacare_deleted_records_bin"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={loadAuditLogs}
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-input bg-background hover:bg-accent text-xs font-semibold"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                          <span>Refresh</span>
                        </button>
                        <TableExportActions
                          compact
                          title="Deletion Audit Trail"
                          columns={[
                            { key: 'created_at', header: 'Timestamp', kind: 'text', align: 'left' },
                            { key: 'action_type', header: 'Type', kind: 'status', align: 'center' },
                            { key: 'module', header: 'Module', kind: 'text', align: 'left' },
                            { key: 'record_ref', header: 'Record', kind: 'wrap', align: 'left', wide: true },
                            { key: 'affected_count', header: 'Affected', kind: 'int', align: 'center', sum: true },
                            { key: 'performed_by', header: 'User', kind: 'text', align: 'left' },
                            { key: 'operator_role', header: 'Role', kind: 'text', align: 'center' },
                          ]}
                          rows={auditLogs}
                          filenameBase="alfacare_deletion_audit"
                        />
                      </div>
                    )}
                  </div>

                  {trashSubTab === 'trash' ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                          <tr>
                            <th className="py-2.5 px-4 text-left font-bold">MODULE</th>
                            <th className="py-2.5 px-4 text-left font-bold">RECORD NAME &amp; DETAILS</th>
                            <th className="py-2.5 px-4 text-left font-bold">DELETED BY</th>
                            <th className="py-2.5 px-4 text-left font-bold">DELETED ON</th>
                            <th className="py-2.5 px-4 text-center font-bold">AUTO-DELETE IN (1 WEEK)</th>
                            <th className="py-2.5 px-4 text-right font-bold">ACTIONS</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {(trashData.items || []).map((item) => {
                            const key = `${item.module}:${item.record_id}`;
                            return (
                              <tr key={key} className="hover:bg-muted/20">
                                <td className="py-2.5 px-4 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded border border-border bg-muted/40 text-[10px] font-bold">
                                    {item.module_label}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4">
                                  <div className="font-bold text-foreground">{item.record_name}</div>
                                  <div className="text-[11px] text-muted-foreground">{item.record_details}</div>
                                </td>
                                <td className="py-2.5 px-4 text-foreground font-medium whitespace-nowrap">
                                  {item.deleted_by}
                                </td>
                                <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                                  {item.deleted_at}
                                </td>
                                <td className="py-2.5 px-4 text-center whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[10px] font-bold">
                                    {item.expires_label}
                                  </span>
                                  <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                                    {item.purge_at}
                                  </div>
                                </td>
                                <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    {isAdminOrOwner && (
                                      <>
                                        <button
                                          type="button"
                                          disabled={Boolean(restoringKey)}
                                          onClick={() => handleRestoreItem(item)}
                                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-400 text-[11px] font-bold disabled:opacity-50"
                                        >
                                          <RotateCcw className="h-3 w-3" />
                                          <span>{restoringKey === key ? 'Reverting...' : 'Revert'}</span>
                                        </button>
                                        <button
                                          type="button"
                                          disabled={Boolean(restoringKey)}
                                          onClick={() => handlePermanentPurge(item)}
                                          title="Delete permanently now"
                                          aria-label="Delete permanently"
                                          className="p-1.5 rounded hover:bg-rose-500/10 text-muted-foreground hover:text-rose-600 disabled:opacity-40"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                          {(trashData.items || []).length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                                No deleted records in the 7-day recovery bin.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                          <tr>
                            <th className="py-2.5 px-4 text-left font-bold">TIMESTAMP</th>
                            <th className="py-2.5 px-4 text-center font-bold">TYPE</th>
                            <th className="py-2.5 px-4 text-left font-bold">MODULE</th>
                            <th className="py-2.5 px-4 text-left font-bold">RECORD</th>
                            <th className="py-2.5 px-4 text-center font-bold">AFFECTED</th>
                            <th className="py-2.5 px-4 text-left font-bold">USER (ROLE)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {auditLogs.map((log) => (
                            <tr key={log.id} className="hover:bg-muted/20">
                              <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                                {log.created_at}
                              </td>
                              <td className="py-2.5 px-4 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    log.action_type === 'BULK' || log.action_type === 'AUTO_PURGE' || log.action_type === 'PERMANENT'
                                      ? 'bg-rose-500/15 text-rose-600'
                                      : log.action_type.startsWith('RESTORE')
                                      ? 'bg-emerald-500/15 text-emerald-700'
                                      : 'bg-amber-500/15 text-amber-700'
                                  }`}
                                >
                                  {log.action_type}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 font-mono font-semibold text-foreground">{log.module}</td>
                              <td className="py-2.5 px-4 text-foreground">{log.record_ref}</td>
                              <td className="py-2.5 px-4 text-center font-mono">
                                <span className="font-bold text-foreground">{log.affected_count}</span>
                                {log.skipped_count > 0 && (
                                  <span className="text-muted-foreground"> ({log.skipped_count} skipped)</span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                <span className="font-semibold text-foreground">{log.performed_by}</span>{' '}
                                <span className="text-[10px] text-muted-foreground">({log.operator_role})</span>
                              </td>
                            </tr>
                          ))}
                          {auditLogs.length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-6 text-center text-xs text-muted-foreground">
                                No deletion audit events recorded yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'exports' && (
          <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
            <div className="border-b border-border/70 pb-3">
              <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                <span>Global Table Export &amp; Print Controls</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Control whether Excel, PDF, and Print table export buttons appear across every data table in the software.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 p-4">
              <div className="space-y-0.5 max-w-2xl">
                <div className="text-xs font-bold text-foreground flex items-center gap-2">
                  <span>Enable Excel, PDF &amp; Print Exports</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      (form.enable_export_options ?? true)
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {(form.enable_export_options ?? true) ? 'ON' : 'OFF'}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  When ON, displays styled Excel, table-only PDF, and clean office Print buttons on every table (Dashboard, Reports, Patients, Doctors, Pathology, Physiotherapy, Panchakarma, Billing, Masters &amp; Settings). When OFF, hides export buttons and blocks Excel downloads on the backend.
                </p>
              </div>

              <div className="inline-flex rounded-lg border border-input bg-background p-0.5">
                {[
                  [true, 'ON'],
                  [false, 'OFF'],
                ].map(([val, lbl]) => (
                  <button
                    key={lbl}
                    type="button"
                    data-testid={`toggle-export-option-${lbl.toLowerCase()}`}
                    onClick={() => handleChange('enable_export_options', val)}
                    className={`h-8 px-4 rounded-md text-xs font-bold transition-colors ${
                      Boolean(form.enable_export_options ?? true) === val
                        ? val
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-700 text-white shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeSection === 'users' && (
          <div className="space-y-4">
            {!isAdminOrOwner ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-xs text-rose-700 font-semibold">
                Access Denied: Only Admin or Owner accounts can manage system users and sessions.
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
                  <div className="border-b border-border/70 pb-3">
                    <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <UserPlus className="h-4 w-4 text-primary" />
                      <span>Add Authorized User (Telegram OTP Login)</span>
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Register staff, owner, or admin usernames. Users sign in using their username and OTP delivered to the authorized Telegram group.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
                    <div>
                      <label className="text-[11px] font-bold uppercase text-muted-foreground">Username *</label>
                      <input
                        value={newUserForm.username}
                        onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                        placeholder="e.g. reception1"
                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-mono lowercase"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-bold uppercase text-muted-foreground">Full Name *</label>
                      <input
                        value={newUserForm.full_name}
                        onChange={(e) => setNewUserForm({ ...newUserForm, full_name: e.target.value })}
                        placeholder="e.g. Counter Staff"
                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase text-muted-foreground">Assigned Counter</label>
                      <select
                        data-testid="new-user-counter-select"
                        value={newUserForm.assigned_counter_id}
                        onChange={(e) => setNewUserForm({ ...newUserForm, assigned_counter_id: e.target.value })}
                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="">Any Counter (Switchable)</option>
                        {activeCounters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.code})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2 flex gap-2">
                      <select
                        value={newUserForm.role}
                        onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                        className="h-9 flex-1 rounded-md border border-input bg-background px-2.5 text-xs font-semibold"
                      >
                        <option value="Staff">Staff</option>
                        <option value="Owner">Owner</option>
                        <option value="Admin">Admin</option>
                      </select>
                      <button
                        type="button"
                        disabled={savingUser}
                        onClick={async () => {
                          if (!newUserForm.username.trim() || !newUserForm.full_name.trim()) {
                            addToast({ title: 'Validation Error', message: 'Username and Full Name are required.', type: 'error' });
                            return;
                          }
                          setSavingUser(true);
                          try {
                            await api.post('/auth/users', {
                              ...newUserForm,
                              assigned_counter_id: newUserForm.assigned_counter_id ? Number(newUserForm.assigned_counter_id) : null,
                            });
                            setNewUserForm({ username: '', full_name: '', role: 'Staff', assigned_counter_id: '' });
                            addToast({ title: 'User Added', message: 'Account created successfully.', type: 'success' });
                            loadUsersAndSessions();
                            refreshCounters();
                          } catch (err) {
                            addToast({ title: 'Create Failed', message: err.response?.data?.detail || 'Could not create user.', type: 'error' });
                          } finally {
                            setSavingUser(false);
                          }
                        }}
                        className="h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 disabled:opacity-50"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-xs uppercase tracking-wider text-foreground">
                      Registered Users ({usersList.length})
                    </span>
                    <TableExportActions
                      compact
                      title="Registered Users"
                      columns={[
                        { key: 'username', header: 'Username', kind: 'text', align: 'left' },
                        { key: 'full_name', header: 'Full Name', kind: 'text', align: 'left' },
                        { key: 'role', header: 'Role', kind: 'text', align: 'center' },
                        { key: 'status_label', header: 'Status', kind: 'status', align: 'center' },
                      ]}
                      rows={usersList.map((u) => ({
                        ...u,
                        status_label: u.is_active && u.can_login ? 'ACTIVE' : 'DISABLED',
                      }))}
                      filenameBase="alfacare_users"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                        <tr>
                          <th className="py-2.5 px-4 text-left font-bold">USERNAME</th>
                          <th className="py-2.5 px-4 text-left font-bold">FULL NAME</th>
                          <th className="py-2.5 px-4 text-center font-bold">ROLE</th>
                          <th className="py-2.5 px-4 text-left font-bold">ASSIGNED COUNTER</th>
                          <th className="py-2.5 px-4 text-center font-bold">STATUS</th>
                          <th className="py-2.5 px-4 text-right font-bold">ACCESS</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {usersList.map((u) => (
                          <tr key={u.id} className="hover:bg-muted/20">
                            <td className="py-2.5 px-4 font-mono font-bold text-foreground">{u.username}</td>
                            <td className="py-2.5 px-4 font-semibold">{u.full_name}</td>
                            <td className="py-2.5 px-4 text-center">
                              <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">{u.role}</span>
                            </td>
                            <td className="py-2.5 px-4">
                              <select
                                aria-label={`Assigned counter for ${u.username}`}
                                value={u.assigned_counter_id || ''}
                                onChange={async (e) => {
                                  const val = e.target.value;
                                  await api.patch(`/auth/users/${u.id}`, val
                                    ? { assigned_counter_id: Number(val), clear_assigned_counter: false }
                                    : { clear_assigned_counter: true }
                                  );
                                  addToast({ title: 'Counter Updated', message: `Updated counter assignment for ${u.username}.`, type: 'success' });
                                  loadUsersAndSessions();
                                  refreshCounters();
                                }}
                                className="h-7 rounded border border-input bg-background px-2 text-[11px] font-semibold"
                              >
                                <option value="">Any Counter (Switchable)</option>
                                {activeCounters.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name} ({c.code})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${u.is_active && u.can_login ? 'bg-emerald-500/15 text-emerald-700' : 'bg-rose-500/15 text-rose-600'}`}>
                                {u.is_active && u.can_login ? 'ACTIVE' : 'DISABLED'}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              {u.id !== authUser?.id && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api.patch(`/auth/users/${u.id}`, { is_active: !u.is_active });
                                    addToast({ title: 'User Updated', message: `${u.username} ${!u.is_active ? 'enabled' : 'disabled'}.`, type: 'success' });
                                    loadUsersAndSessions();
                                  }}
                                  className="px-2.5 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold"
                                >
                                  {u.is_active ? 'Disable' : 'Enable'}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-xs uppercase tracking-wider text-foreground">
                      Recent Login Sessions ({sessionsList.length})
                    </span>
                    <TableExportActions
                      compact
                      title="Recent Login Sessions"
                      columns={[
                        { key: 'username', header: 'Username', kind: 'text', align: 'left' },
                        { key: 'role', header: 'Role', kind: 'text', align: 'center' },
                        { key: 'created_at', header: 'Created', kind: 'text', align: 'center' },
                        { key: 'expires_at', header: 'Expires', kind: 'text', align: 'center' },
                        { key: 'state_label', header: 'State', kind: 'status', align: 'center' },
                      ]}
                      rows={sessionsList.map((s) => ({
                        ...s,
                        state_label: s.revoked_at ? 'REVOKED' : 'ACTIVE',
                      }))}
                      filenameBase="alfacare_login_sessions"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                        <tr>
                          <th className="py-2.5 px-4 text-left font-bold">USER</th>
                          <th className="py-2.5 px-4 text-left font-bold">CREATED</th>
                          <th className="py-2.5 px-4 text-left font-bold">EXPIRES</th>
                          <th className="py-2.5 px-4 text-center font-bold">STATE</th>
                          <th className="py-2.5 px-4 text-right font-bold">ACTION</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {sessionsList.map((s) => (
                          <tr key={s.id} className="hover:bg-muted/20">
                            <td className="py-2.5 px-4 font-mono font-bold">{s.username} ({s.role})</td>
                            <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{s.created_at}</td>
                            <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{s.expires_at}</td>
                            <td className="py-2.5 px-4 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.revoked_at ? 'bg-slate-500/15 text-slate-600' : 'bg-emerald-500/15 text-emerald-700'}`}>
                                {s.revoked_at ? 'REVOKED' : 'ACTIVE'}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              {!s.revoked_at && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api.post(`/auth/sessions/${s.id}/revoke`);
                                    addToast({ title: 'Session Revoked', message: 'User session terminated.', type: 'success' });
                                    loadUsersAndSessions();
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 text-[11px] font-semibold"
                                >
                                  <Ban className="h-3 w-3" />
                                  <span>Revoke</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Action Footer (for DB-persisted settings sections) */}
        {activeSection !== 'printers' && activeSection !== 'users' && (
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-input bg-background text-xs font-semibold hover:bg-accent"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Revert</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:bg-primary/90 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
