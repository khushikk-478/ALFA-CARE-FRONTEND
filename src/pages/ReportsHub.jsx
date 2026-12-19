import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  History,
  Star,
  Receipt,
  CreditCard,
  CircleAlert,
  Stethoscope,
  Users,
  FlaskConical,
  Activity,
  Leaf,
  Wallet,
  Percent,
  X,
  ArrowUpRight,
  BarChart3,
} from 'lucide-react';
import api from '../api/client';

const DEFAULT_RECENT = ['sales', 'collection', 'outstanding', 'payment-modes'];

export default function ReportsHub() {
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [counts, setCounts] = useState({
    invoices: 0,
    payments: 0,
    outstanding: 0,
    doctors: 0,
    patients: 0,
    tests: 0,
    sessions: 0,
    panchakarmaSessions: 0,
    paymentModes: 0,
    discounted: 0,
  });

  const [recentIds, setRecentIds] = useState(() => {
    try {
      const raw = localStorage.getItem('alfacare_recent_reports');
      if (raw) return JSON.parse(raw);
    } catch {}
    return DEFAULT_RECENT;
  });

  const [starredIds, setStarredIds] = useState(() => {
    try {
      const raw = localStorage.getItem('alfacare_starred_reports');
      if (raw) return JSON.parse(raw);
    } catch {}
    return ['sales', 'collection'];
  });

  useEffect(() => {
    Promise.all([
      api.get('/reports/sales?period=all_time'),
      api.get('/reports/collection?period=all_time'),
      api.get('/reports/outstanding?period=all_time'),
      api.get('/reports/doctors?period=all_time'),
      api.get('/reports/patients?period=all_time'),
      api.get('/reports/pathology?period=all_time'),
      api.get('/reports/physiotherapy?period=all_time'),
      api.get('/reports/panchakarma?period=all_time'),
      api.get('/payment-modes'),
      api.get('/reports/discounts?period=all_time'),
    ])
      .then(([sales, coll, out, docs, pats, path, physio, pk, pm, disc]) => {
        setCounts({
          invoices: sales.data.kpis?.total_bills ?? sales.data.total ?? 0,
          payments: coll.data.kpis?.txns_count ?? coll.data.total ?? 0,
          outstanding: out.data.kpis?.due_invoices ?? out.data.total ?? 0,
          doctors: docs.data.kpis?.total_doctors ?? docs.data.total ?? 0,
          patients: pats.data.kpis?.total_patients ?? pats.data.total ?? 0,
          tests: path.data.total ?? 0,
          sessions: physio.data.kpis?.total_sessions ?? physio.data.total ?? 0,
          panchakarmaSessions: pk.data.kpis?.total_sessions ?? pk.data.total ?? 0,
          paymentModes: pm.data.active_count ?? pm.data.items?.length ?? 0,
          discounted: disc.data.kpis?.discounted_bills ?? disc.data.total ?? 0,
        });
      })
      .catch(() => {});
  }, []);

  const sections = useMemo(
    () => [
      {
        title: 'Financial & Billing Reports',
        accent: 'bg-teal-500',
        items: [
          {
            id: 'sales',
            title: 'Sales Report',
            subtitle: 'Generated invoices, gross billing, concessions & net realized sales',
            badge: `${counts.invoices} Bills`,
            icon: Receipt,
            iconTone: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
            path: '/reports/sales',
          },
          {
            id: 'collection',
            title: 'Collection Report',
            subtitle: 'Real-time cash, UPI, card & bank funds collected at counters',
            badge: `${counts.payments} Txns`,
            icon: CreditCard,
            iconTone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
            path: '/reports/collection',
          },
          {
            id: 'outstanding',
            title: 'Outstanding Report',
            subtitle: 'Pending balance tracking, debtor accounts & due collection',
            badge: `${counts.outstanding} Due`,
            icon: CircleAlert,
            iconTone: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
            path: '/reports/outstanding',
          },
          {
            id: 'discounts',
            title: 'Discount Report',
            subtitle: 'Audit of percentage and flat concessions granted on invoices',
            badge: `${counts.discounted} Disc.`,
            icon: Percent,
            iconTone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
            path: '/reports/discounts',
          },
        ],
      },
      {
        title: 'Clinical & Departmental Reports',
        accent: 'bg-indigo-500',
        items: [
          {
            id: 'pathology',
            title: 'Pathology Sales',
            subtitle: 'Breakdown of individual diagnostic tests and health packages sold',
            badge: `${counts.tests} Items`,
            icon: FlaskConical,
            iconTone: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
            path: '/reports/pathology',
          },
          {
            id: 'physiotherapy',
            title: 'Physiotherapy Report',
            subtitle: 'Session attendance, therapy protocols & rehab billing volume',
            badge: `${counts.sessions} Sessions`,
            icon: Activity,
            iconTone: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
            path: '/reports/physiotherapy',
          },
          {
            id: 'panchakarma',
            title: 'Panchakarma Report',
            subtitle: 'Ayurvedic treatment attendance, Vaidya schedule & detox billing',
            badge: `${counts.panchakarmaSessions} Sessions`,
            icon: Leaf,
            iconTone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
            path: '/reports/panchakarma',
          },
          {
            id: 'doctors',
            title: 'Doctor Referrals',
            subtitle: 'Referring doctor volume, billing, collections & pending dues',
            badge: `${counts.doctors} Doctors`,
            icon: Stethoscope,
            iconTone: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
            path: '/reports/doctors',
          },
          {
            id: 'patients',
            title: 'Patient Report',
            subtitle: 'Patient registrations, return visits & lifetime billing history',
            badge: `${counts.patients} Patients`,
            icon: Users,
            iconTone: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
            path: '/reports/patients',
          },
        ],
      },
      {
        title: 'Channel & Audit Analytics',
        accent: 'bg-emerald-500',
        items: [
          {
            id: 'payment-modes',
            title: 'Payment Modes Report',
            subtitle: 'Distribution across active Payment Modes Master & clinic counters',
            badge: `${counts.paymentModes} Modes`,
            icon: Wallet,
            iconTone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
            path: '/reports/payment-modes',
          },
        ],
      },
    ],
    [counts]
  );

  const allItems = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  const recentItems = useMemo(
    () =>
      recentIds
        .map((id) => allItems.find((it) => it.id === id))
        .filter(Boolean)
        .slice(0, 5),
    [recentIds, allItems]
  );

  const handleOpenItem = (item) => {
    const nextRecent = [item.id, ...recentIds.filter((id) => id !== item.id)].slice(0, 5);
    setRecentIds(nextRecent);
    try {
      localStorage.setItem('alfacare_recent_reports', JSON.stringify(nextRecent));
    } catch {}
    navigate(item.path);
  };

  const toggleStar = (e, id) => {
    e.stopPropagation();
    const next = starredIds.includes(id)
      ? starredIds.filter((s) => s !== id)
      : [...starredIds, id];
    setStarredIds(next);
    try {
      localStorage.setItem('alfacare_starred_reports', JSON.stringify(next));
    } catch {}
  };

  const q = search.trim().toLowerCase();
  const filteredSections = useMemo(() => {
    if (!q) return sections;
    return sections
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
  }, [sections, q]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-foreground">
            Reports Directory &amp; Analytics
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Centralized directory for Financial, Clinical, Doctor Referral, and Audit reports.
          </p>
        </div>

        {/* Top-Right Quick Bar (matches Master Directory style) */}
        <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-card p-1.5 shadow-2xs">
          <div className="px-2.5 py-1 hidden sm:flex flex-col leading-tight">
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
              Report Center
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground font-mono">
              {allItems.length} Reports • {sections.length} Categories
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/reports/sales')}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90 transition-colors"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Sales Report</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/reports/outstanding')}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-background text-xs font-semibold text-foreground hover:bg-accent transition-colors"
          >
            <CircleAlert className="h-3.5 w-3.5 text-rose-600" />
            <span>Outstanding</span>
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
          placeholder="Search Reports Directory..."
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
      {!q && recentItems.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <History className="h-3.5 w-3.5" />
            <span>Recently Opened</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {recentItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenItem(item)}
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

      {/* Categorized Card Sections */}
      <div className="space-y-7">
        {filteredSections.map((section) => (
          <section key={section.title} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${section.accent}`} />
              <h2 className="text-sm font-bold text-foreground tracking-tight">
                {section.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {section.items.map((item) => {
                const Icon = item.icon;
                const starred = starredIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenItem(item);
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

                      <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/50">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-mono font-bold">
                          {item.badge}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-muted-foreground group-hover:text-primary transition-colors">
                          <span>Open</span>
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

        {filteredSections.length === 0 && (
          <div className="rounded-xl border border-border/80 bg-card p-8 text-center text-xs text-muted-foreground">
            No report modules match &ldquo;{search}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
