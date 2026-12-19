import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  FlaskConical,
  Activity,
  Boxes,
  Leaf,
  CalendarDays,
  CirclePlus,
  Receipt,
  CreditCard,
  CircleAlert,
  BarChart3,
  Settings as SettingsIcon,
  SlidersHorizontal,
  Keyboard,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
  Search,
  Building2,
  Monitor,
  Printer,
  Moon,
  Sun,
  X,
  AlertCircle,
  CheckCircle2,
  LogOut,
  MoreVertical,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/format';
import ReportPrintSheet from '../common/ReportPrintSheet';

const MASTER_ROUTE_PREFIXES = [
  '/masters',
  '/patients',
  '/doctors',
  '/pathology/tests',
  '/physiotherapy/therapies',
  '/panchakarma/master',
];

const PRIMARY_ITEMS = [
  { label: 'Dashboard', path: '/', breadcrumb: 'Dashboard', icon: LayoutDashboard },
  { label: 'Master', path: '/masters', breadcrumb: 'Master', icon: Database, matchPrefixes: MASTER_ROUTE_PREFIXES },
];

const NAV_GROUPS = [
  {
    key: 'pathology',
    title: 'Pathology Services',
    icon: FlaskConical,
    defaultOpen: true,
    items: [
      { label: 'Lab Orders', path: '/pathology/orders', breadcrumb: 'Pathology Orders', icon: Activity },
      { label: 'Test Packages', path: '/pathology/packages', breadcrumb: 'Pathology Packages', icon: Boxes },
    ],
  },
  {
    key: 'physiotherapy',
    title: 'Physiotherapy',
    icon: Activity,
    defaultOpen: true,
    items: [
      { label: 'Session Schedule', path: '/physiotherapy/sessions', breadcrumb: 'Physio Sessions', icon: CalendarDays },
      { label: 'Therapy Packages', path: '/physiotherapy/packages', breadcrumb: 'Physio Packages', icon: Boxes },
    ],
  },
  {
    key: 'panchakarma',
    title: 'Panchakarma',
    icon: Leaf,
    defaultOpen: true,
    items: [
      { label: 'Panchakarma Schedule', path: '/panchakarma/sessions', breadcrumb: 'Panchakarma Schedule', icon: CalendarDays },
      { label: 'Panchakarma Packages', path: '/panchakarma/packages', breadcrumb: 'Panchakarma Packages', icon: Boxes },
    ],
  },
  {
    key: 'billing',
    title: 'Billing & Counter',
    icon: Receipt,
    defaultOpen: true,
    items: [
      { label: 'New Bill', path: '/billing/new', breadcrumb: 'Billing New', icon: CirclePlus, kbd: 'F2' },
      { label: 'Invoices Ledger', path: '/billing/invoices', breadcrumb: 'Invoices', icon: Receipt },
      { label: 'Payment History', path: '/billing/payments', breadcrumb: 'Payments', icon: CreditCard },
      { label: 'Outstanding Dues', path: '/billing/outstanding', breadcrumb: 'Outstanding', icon: CircleAlert },
    ],
  },
  {
    key: 'reports',
    title: 'Analytics & Reports',
    icon: BarChart3,
    defaultOpen: true,
    items: [
      { label: 'Business Reports', path: '/reports', breadcrumb: 'Reports', icon: BarChart3 },
    ],
  },
];

const BOTTOM_ITEMS = [
  { label: 'Settings', path: '/settings', breadcrumb: 'Settings', icon: SettingsIcon, matchPrefixes: ['/settings'] },
];

function matchNavItem(item, pathname, search) {
  if (item.matchPrefixes) {
    return item.matchPrefixes.some((prefix) => pathname.startsWith(prefix));
  }
  if (item.matchPath === '/settings') {
    if (pathname !== '/settings') return false;
    const params = new URLSearchParams(search);
    const currentTab = params.get('tab') || 'clinic';
    return currentTab === item.tab;
  }
  if (item.path === '/') return pathname === '/';
  return pathname.startsWith(item.path);
}

const ROUTE_BREADCRUMB_LABELS = [
  { prefix: '/masters/payment-modes', label: 'Payment Modes Master' },
  { prefix: '/patients', label: 'Patients Master' },
  { prefix: '/doctors', label: 'Doctors / Referrals' },
  { prefix: '/pathology/tests', label: 'Pathology Tests Master' },
  { prefix: '/pathology/packages', label: 'Pathology Packages' },
  { prefix: '/physiotherapy/therapies', label: 'Physio Therapies Master' },
  { prefix: '/physiotherapy/packages', label: 'Physio Packages' },
  { prefix: '/panchakarma/sessions', label: 'Panchakarma Schedule' },
  { prefix: '/panchakarma/packages', label: 'Panchakarma Packages' },
  { prefix: '/panchakarma/master', label: 'Panchakarma Master' },
  { prefix: '/masters', label: 'Master' },
  { prefix: '/reports/sales', label: 'Sales Report' },
  { prefix: '/reports/collection', label: 'Collection Report' },
  { prefix: '/reports/outstanding', label: 'Outstanding Report' },
  { prefix: '/reports/doctors', label: 'Doctor Referrals Report' },
  { prefix: '/reports/patients', label: 'Patient Report' },
  { prefix: '/reports/pathology', label: 'Pathology Sales Report' },
  { prefix: '/reports/physiotherapy', label: 'Physiotherapy Report' },
  { prefix: '/reports/panchakarma', label: 'Panchakarma Report' },
  { prefix: '/reports/payment-modes', label: 'Payment Modes Report' },
  { prefix: '/reports/discounts', label: 'Discount Report' },
  { prefix: '/reports', label: 'Reports' },
  { prefix: '/settings/clinic', label: 'Settings — Clinic Profile' },
  { prefix: '/settings/billing', label: 'Settings — Billing & Receipt' },
  { prefix: '/settings/printers', label: 'Settings — Local Printers' },
  { prefix: '/settings/counter', label: 'Settings — Counter & Preferences' },
  { prefix: '/settings', label: 'Settings' },
];

function getActiveBreadcrumb(pathname, search) {
  if (pathname === '/billing/new') {
    const dept = (new URLSearchParams(search).get('dept') || '').toLowerCase();
    if (dept === 'physiotherapy') return 'New Bill — Physiotherapy';
    if (dept === 'panchakarma') return 'New Bill — Panchakarma';
    if (dept === 'pathology') return 'New Bill — Pathology';
    return 'New Bill — Common';
  }
  if (pathname === '/settings') {
    const params = new URLSearchParams(search);
    const t = params.get('tab');
    if (t === 'clinic') return 'Settings — Clinic Profile';
    if (t === 'billing') return 'Settings — Billing & Receipt';
    if (t === 'printers') return 'Settings — Local Printers';
    if (t === 'counter') return 'Settings — Counter & Preferences';
    return 'Settings';
  }
  for (const r of ROUTE_BREADCRUMB_LABELS) {
    if (pathname.startsWith(r.prefix)) return r.label;
  }
  for (const item of PRIMARY_ITEMS) {
    if (matchNavItem(item, pathname, search)) return item.breadcrumb;
  }
  for (const g of NAV_GROUPS) {
    for (const item of g.items) {
      if (matchNavItem(item, pathname, search)) return item.breadcrumb;
    }
  }
  return 'Dashboard';
}

const DEFAULT_OPEN_GROUPS = NAV_GROUPS.reduce((acc, g) => {
  acc[g.key] = g.defaultOpen;
  return acc;
}, {});

function SidebarContent({ collapsed = false, onToggleCollapse, onCloseMobile }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { setShortcutsOpen, clinicSettings } = useApp();

  const [openGroups, setOpenGroups] = useState(() => {
    try {
      const raw = localStorage.getItem('alfacare_sidebar_open_groups');
      if (raw) {
        return { ...DEFAULT_OPEN_GROUPS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_OPEN_GROUPS;
  });

  useEffect(() => {
    const activeGroup = NAV_GROUPS.find((g) =>
      g.items.some((it) => matchNavItem(it, location.pathname, location.search))
    );
    if (activeGroup) {
      setOpenGroups((prev) => {
        if (prev[activeGroup.key]) return prev;
        const next = { ...prev, [activeGroup.key]: true };
        try {
          localStorage.setItem('alfacare_sidebar_open_groups', JSON.stringify(next));
        } catch { }
        return next;
      });
    }
  }, [location.pathname, location.search]);

  const toggleGroup = (key) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('alfacare_sidebar_open_groups', JSON.stringify(next));
      } catch { }
      return next;
    });
  };

  const handleNav = (path) => {
    navigate(path);
    if (onCloseMobile) onCloseMobile();
  };

  const renderNavButton = (item, nested = false) => {
    const active = matchNavItem(item, location.pathname, location.search);
    const Icon = item.icon;
    return (
      <button
        key={item.path}
        type="button"
        onClick={() => handleNav(item.path)}
        title={collapsed ? item.label : undefined}
        className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-xs transition-all group relative text-left ${nested && !collapsed ? 'pl-3.5' : ''
          } ${active
            ? 'bg-primary/10 text-primary font-semibold shadow-2xs'
            : 'font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground'
          } ${collapsed ? 'justify-center px-2' : ''}`}
      >
        {active && (
          <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary" />
        )}
        <Icon
          className={`h-4 w-4 shrink-0 transition-colors ${active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
            }`}
        />
        {!collapsed && <span className="truncate flex-1">{item.label}</span>}
        {!collapsed && item.kbd && (
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border bg-background text-muted-foreground">
            {item.kbd}
          </kbd>
        )}
      </button>
    );
  };

  return (
    <div className="flex flex-col h-full bg-card">
      {/* Brand Header */}
      <div className={`flex h-16 shrink-0 items-center border-b border-border/80 ${collapsed ? 'justify-center px-2' : 'px-4 justify-between'}`}>
        <div
          onClick={() => handleNav('/')}
          className="flex items-center gap-2.5 overflow-hidden cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card border border-border/80 p-1 shadow-2xs overflow-hidden">
            <img
              src={clinicSettings?.logo_data_url || '/logo.png'}
              alt={clinicSettings?.clinic_name || 'Alfa Care'}
              className="h-full w-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="flex flex-col overflow-hidden">
              <div className="flex items-center gap-1.5">
                <span
                  className="font-extrabold text-sm tracking-tight text-foreground truncate"
                  title={clinicSettings?.clinic_name || 'Alfa Care'}
                >
                  {clinicSettings?.clinic_name || 'Alfa Care'}
                </span>
                {/* <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary/15 text-primary leading-none shrink-0">PRO</span> */}
              </div>
              <span className="text-[10px] text-muted-foreground truncate font-semibold uppercase tracking-wider">
                Pathology &amp; Physio
              </span>
            </div>
          )}
        </div>
        {onToggleCollapse && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent h-7 w-7 text-muted-foreground hover:text-foreground hidden lg:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        {onToggleCollapse && collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="hidden lg:flex items-center justify-center rounded-md hover:bg-accent h-6 w-6 text-muted-foreground hover:text-foreground absolute -right-3 top-5 bg-card border border-border shadow-xs"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 scrollbar-thin">
        <div className="space-y-2">
          {/* Standalone Dashboard Main Item */}
          <div className="space-y-1">
            {PRIMARY_ITEMS.map((item) => renderNavButton(item, false))}
          </div>

          {/* Collapsible Main Headings with Sub-Headings */}
          {NAV_GROUPS.map((group) => {
            const isOpen = Boolean(openGroups[group.key]);
            const hasActiveChild = group.items.some((it) =>
              matchNavItem(it, location.pathname, location.search)
            );
            const GroupIcon = group.icon;

            if (collapsed) {
              return (
                <div key={group.key} className="space-y-1 pt-2 border-t border-border/50">
                  {group.items.map((item) => renderNavButton(item, false))}
                </div>
              );
            }

            return (
              <div key={group.key} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  aria-expanded={isOpen}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-colors ${hasActiveChild
                      ? 'text-primary bg-primary/5 hover:bg-primary/10'
                      : 'text-muted-foreground/80 hover:bg-muted/60 hover:text-foreground'
                    }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <GroupIcon className={`h-3.5 w-3.5 shrink-0 ${hasActiveChild ? 'text-primary' : 'opacity-75'}`} />
                    <span className="truncate">{group.title}</span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-0' : '-rotate-90'
                      }`}
                  />
                </button>

                {isOpen && (
                  <div className="space-y-0.5 pl-2 ml-2 border-l border-border/60">
                    {group.items.map((item) => renderNavButton(item, true))}
                  </div>
                )}
              </div>
            );
          })}
          <div className="pt-1 space-y-0.5">
            {BOTTOM_ITEMS.map((item) => renderNavButton(item))}
          </div>
        </div>
      </div>

      {/* Footer Shortcuts Button */}
      <div className="shrink-0 p-3 border-t border-border/80">
        <button
          type="button"
          onClick={() => {
            setShortcutsOpen(true);
            if (onCloseMobile) onCloseMobile();
          }}
          className={`inline-flex items-center whitespace-nowrap font-medium border border-input bg-background shadow-sm hover:bg-accent active:scale-[0.98] transition-transform rounded-md w-full text-xs text-muted-foreground hover:text-foreground h-8 ${collapsed ? 'justify-center px-0' : 'justify-between px-3'
            }`}
        >
          <span className="flex items-center gap-2">
            <Keyboard className="h-3.5 w-3.5 text-primary" />
            {!collapsed && <span>Shortcuts</span>}
          </span>
          {!collapsed && (
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border bg-muted/60">?</kbd>
          )}
        </button>
      </div>
    </div>
  );
}

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    darkMode,
    setDarkMode,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    setCommandOpen,
    setShortcutsOpen,
    setPatientModal,
    openQuickReceivePayment,
    openLastReceipt,
    badges,
    clinicSettings,
    activeCounters,
    activeCounter,
    activeCounterName,
    canSwitchCounter,
    selectCounter,
    toasts,
    dismissToast,
    activePrintJob,
  } = useApp();

  const breadcrumb = getActiveBreadcrumb(location.pathname, location.search);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const actionsMenuRef = useRef(null);

  useEffect(() => {
    setActionsMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!actionsMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target)) {
        setActionsMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setActionsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [actionsMenuOpen]);

  // Global keyboard shortcuts matching Shortcuts Modal
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setPatientModal({ open: true, patient: null, onSuccess: null });
        return;
      }
      if (e.key === 'F2') {
        e.preventDefault();
        navigate('/billing/new');
        return;
      }
      if (e.key === 'F11') {
        e.preventDefault();
        openLastReceipt();
        return;
      }
      if (e.key === 'F12') {
        e.preventDefault();
        openQuickReceivePayment();
        return;
      }
      if (e.key === '?' && !inInput) {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, openLastReceipt, openQuickReceivePayment, setCommandOpen, setPatientModal, setShortcutsOpen]);

  return (
    <>
    <div className={`app-shell flex h-screen overflow-hidden bg-background text-foreground ${activePrintJob ? 'print-hide-shell' : ''}`}>
      {/* Desktop Sidebar (fixed height, never scrolls with page content) */}
      <aside
        className={`hidden md:flex flex-col h-full border-r border-border/80 bg-card transition-all duration-300 relative z-30 select-none shrink-0 ${sidebarCollapsed ? 'w-[68px]' : 'w-64'
          }`}
      >
        <SidebarContent
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        />
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[85vw] h-full bg-card border-r border-border shadow-xl">
            <SidebarContent onCloseMobile={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="shrink-0 z-20 flex h-16 w-full items-center justify-between border-b border-border/80 bg-background/95 backdrop-blur px-4 md:px-6 select-none">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Toggle navigation menu"
              className="inline-flex items-center justify-center rounded-md hover:bg-accent md:hidden h-9 w-9 text-muted-foreground"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav className="hidden sm:flex items-center gap-1.5 text-xs">
              <span
                onClick={() => navigate('/')}
                className="text-primary font-semibold cursor-pointer hover:underline truncate max-w-[180px]"
                title={clinicSettings?.clinic_name || 'Alfa Care'}
              >
                {clinicSettings?.clinic_name || 'Alfa Care'}
              </span>
              <ChevronRight className="h-3.5 w-3.5 opacity-40" />
              <span className="font-bold text-foreground">{breadcrumb}</span>
            </nav>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden sm:inline-flex items-center whitespace-nowrap rounded-md border shadow-sm active:scale-[0.98] transition-transform py-2 h-9 w-44 lg:w-64 justify-between text-xs text-muted-foreground border-border/80 bg-muted/40 hover:bg-muted/80 hover:text-foreground font-normal px-3 ml-1"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 opacity-60 shrink-0" />
                <span className="truncate">Search records or jump...</span>
              </span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border bg-background text-muted-foreground">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center">
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/80 bg-card text-xs font-semibold text-foreground shadow-2xs">
              <Building2 className="h-3.5 w-3.5 text-primary" />
              <span>{clinicSettings?.branch_label || 'Main Pathology & Rehab Clinic'}</span>
            </div>

            {activeCounters.length > 0 && (
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border/80 bg-card text-xs font-semibold text-foreground shadow-2xs ml-2 whitespace-nowrap">
                <Monitor className="h-3.5 w-3.5 text-primary shrink-0" />
                {canSwitchCounter && activeCounters.length > 1 ? (
                  <select
                    aria-label="Active Billing Counter"
                    data-testid="header-counter-select"
                    value={activeCounter?.id || ''}
                    onChange={(e) => selectCounter(Number(e.target.value))}
                    className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer pr-1"
                  >
                    {activeCounters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                ) : (
                  <span data-testid="header-counter-badge" className="text-xs font-semibold whitespace-nowrap">
                    {activeCounterName}
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/billing/new')}
              className="inline-flex items-center justify-center whitespace-nowrap active:scale-[0.98] transition-transform rounded-md px-3 h-8 gap-1.5 text-xs font-bold bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 ml-3"
            >
              <CirclePlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Bill</span>
              <kbd className="hidden sm:inline text-[9px] font-mono px-1 py-0.5 rounded bg-primary-foreground/20">
                F2
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => openQuickReceivePayment()}
              className="items-center justify-center whitespace-nowrap border bg-background shadow-sm active:scale-[0.98] transition-transform rounded-md px-3 h-8 gap-1.5 text-xs font-semibold text-amber-600 border-amber-500/30 hover:bg-amber-500/10 hidden sm:flex ml-3"
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>Payment</span>
              <kbd className="text-[9px] font-mono px-1 py-0.5 rounded border border-amber-500/30 bg-amber-500/5">
                F12
              </kbd>
            </button>

            <div className="flex items-center gap-2 pl-3 ml-3 border-l border-border/80">
              <div className="h-8 w-8 rounded-full bg-teal-800 text-white flex items-center justify-center text-xs font-bold">
                {getInitials(user?.full_name || user?.username || 'AC')}
              </div>
              <div className="hidden sm:flex flex-col leading-tight">
                <span className="text-xs font-bold text-foreground">
                  {user?.full_name || user?.username || 'User'}
                </span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />
                  {user?.role || 'Staff'} • {user?.username || ''}
                </span>
              </div>

              <div className="relative ml-1" ref={actionsMenuRef}>
                <button
                  type="button"
                  onClick={() => setActionsMenuOpen((o) => !o)}
                  title="More options"
                  aria-label="More options"
                  aria-expanded={actionsMenuOpen}
                  className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-input bg-background hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>

                {actionsMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card shadow-xl py-1.5 z-50"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        openLastReceipt();
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <Printer className="h-4 w-4 text-muted-foreground" />
                        <span>Print Last Receipt</span>
                      </span>
                      <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border bg-muted/60 text-muted-foreground">
                        F11
                      </kbd>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        setShortcutsOpen(true);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <Keyboard className="h-4 w-4 text-muted-foreground" />
                        <span>Keyboard Shortcuts</span>
                      </span>
                      <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border bg-muted/60 text-muted-foreground">
                        ?
                      </kbd>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setDarkMode((d) => !d);
                        setActionsMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        {darkMode ? (
                          <Sun className="h-4 w-4 text-amber-400" />
                        ) : (
                          <Moon className="h-4 w-4 text-muted-foreground" />
                        )}
                        <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {darkMode ? 'Dark' : 'Light'}
                      </span>
                    </button>

                    <div className="my-1 border-t border-border/70" />

                    <button
                      type="button"
                      role="menuitem"
                      aria-label="Logout"
                      onClick={async () => {
                        setActionsMenuOpen(false);
                        await logout();
                        navigate('/login', { replace: true });
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-muted/20 p-4 md:p-6">
          {children}
        </main>
      </div>

      {/* Top-Right Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-lg border shadow-lg text-xs transition-all ${t.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/90 border-rose-500/30 text-rose-800 dark:text-rose-200'
                }`}
            >
              {t.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                {t.title && <div className="font-bold">{t.title}</div>}
                {t.message && <div className="opacity-90 mt-0.5">{t.message}</div>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
    {activePrintJob && <ReportPrintSheet {...activePrintJob} />}
    </>
  );
}
