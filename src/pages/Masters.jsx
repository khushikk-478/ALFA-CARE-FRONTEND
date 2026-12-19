import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  History,
  Star,
  Users,
  UserPlus,
  Stethoscope,
  Plus,
  FlaskConical,
  Activity,
  Leaf,
  Boxes,
  Wallet,
  X,
  ArrowUpRight,
} from 'lucide-react';
import api from '../api/client';
import { useApp } from '../context/AppContext';

const DEFAULT_RECENT = ['patients', 'doctors', 'tests', 'therapies', 'panchakarma_master'];

export default function Masters() {
  const navigate = useNavigate();
  const { setPatientModal, setDoctorModal } = useApp();

  const [search, setSearch] = useState('');
  const [counts, setCounts] = useState({
    patients: 0,
    doctors: 0,
    tests: 0,
    pathPackages: 0,
    therapies: 0,
    physioPackages: 0,
    panchakarmaTreatments: 0,
    panchakarmaPackages: 0,
    paymentModes: 0,
  });

  const [recentIds, setRecentIds] = useState(() => {
    try {
      const raw = localStorage.getItem('alfacare_recent_masters');
      if (raw) return JSON.parse(raw);
    } catch { }
    return DEFAULT_RECENT;
  });

  const [starredIds, setStarredIds] = useState(() => {
    try {
      const raw = localStorage.getItem('alfacare_starred_masters');
      if (raw) return JSON.parse(raw);
    } catch { }
    return ['patients', 'tests'];
  });

  const loadCounts = () => {
    Promise.all([
      api.get('/patients'),
      api.get('/doctors'),
      api.get('/payment-modes'),
      api.get('/pathology/tests'),
      api.get('/pathology/packages'),
      api.get('/physiotherapy/therapies'),
      api.get('/physiotherapy/packages'),
      api.get('/panchakarma/treatments'),
      api.get('/panchakarma/packages'),
    ])
      .then(([p, d, pm, pt, pp, th, php, pkt, pkp]) => {
        setCounts({
          patients: p.data.items?.length ?? 0,
          doctors: d.data.items?.length ?? 0,
          paymentModes: pm.data.active_count ?? pm.data.items?.length ?? 0,
          tests: pt.data.total_catalog_count ?? pt.data.items?.length ?? 0,
          pathPackages: pp.data.total_catalog_count ?? pp.data.items?.length ?? 0,
          therapies: th.data.total_catalog_count ?? th.data.items?.length ?? 0,
          physioPackages: php.data.total_catalog_count ?? php.data.items?.length ?? 0,
          panchakarmaTreatments: pkt.data.total_catalog_count ?? pkt.data.items?.length ?? 0,
          panchakarmaPackages: pkp.data.total_catalog_count ?? pkp.data.items?.length ?? 0,
        });
      })
      .catch(() => { });
  };

  useEffect(() => {
    loadCounts();
  }, []);

  const totalRecords =
    counts.patients +
    counts.doctors +
    counts.paymentModes +
    counts.tests +
    counts.pathPackages +
    counts.therapies +
    counts.physioPackages +
    counts.panchakarmaTreatments +
    counts.panchakarmaPackages;

  const sections = useMemo(
    () => [
      {
        title: 'General Masters',
        accent: 'bg-teal-500',
        items: [
          {
            id: 'patients',
            title: 'Patients Registry',
            subtitle: 'View demographics, UHIDs & clinical profiles',
            badge: `${counts.patients}`,
            icon: Users,
            iconTone: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
            action: () => navigate('/patients'),
          },
          {
            id: 'doctors',
            title: 'Doctors / Referrals',
            subtitle: 'Manage referring doctors & commission %',
            badge: `${counts.doctors}`,
            icon: Stethoscope,
            iconTone: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
            action: () => navigate('/doctors'),
          },
          {
            id: 'payment_modes',
            title: 'Payment Modes Master',
            subtitle: 'Configure accepted cash, UPI, card & bank channels',
            badge: `${counts.paymentModes}`,
            icon: Wallet,
            iconTone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
            action: () => navigate('/masters/payment-modes'),
          },
        ],
      },
      {
        title: 'Pathology Masters',
        accent: 'bg-indigo-500',
        items: [
          {
            id: 'tests',
            title: 'Tests Master',
            subtitle: 'Individual lab assays, categories & tariffs',
            badge: `${counts.tests}`,
            icon: FlaskConical,
            iconTone: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
            action: () => navigate('/pathology/tests'),
          },
          {
            id: 'path_packages',
            title: 'Test Packages',
            subtitle: 'Bundled health checkup panels & package pricing',
            badge: `${counts.pathPackages}`,
            icon: Boxes,
            iconTone: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
            action: () => navigate('/pathology/packages'),
          },
        ],
      },
      {
        title: 'Physiotherapy Masters',
        accent: 'bg-amber-500',
        items: [
          {
            id: 'therapies',
            title: 'Therapies Master',
            subtitle: 'Rehab modalities, durations & standard rates',
            badge: `${counts.therapies}`,
            icon: Activity,
            iconTone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
            action: () => navigate('/physiotherapy/therapies'),
          },
          {
            id: 'physio_packages',
            title: 'Therapy Packages',
            subtitle: 'Multi-session rehabilitation plans & pricing',
            badge: `${counts.physioPackages}`,
            icon: Boxes,
            iconTone: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
            action: () => navigate('/physiotherapy/packages'),
          },
        ],
      },
      {
        title: 'Panchakarma Masters',
        accent: 'bg-emerald-600',
        items: [
          {
            id: 'panchakarma_master',
            title: 'Panchakarma Master',
            subtitle: 'Ayurvedic therapies, duration, rates & categories',
            badge: `${counts.panchakarmaTreatments}`,
            icon: Leaf,
            iconTone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
            action: () => navigate('/panchakarma/master'),
          },
          {
            id: 'panchakarma_packages',
            title: 'Panchakarma Packages',
            subtitle: 'Multi-day detox & wellness treatment packages',
            badge: `${counts.panchakarmaPackages}`,
            icon: Boxes,
            iconTone: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
            action: () => navigate('/panchakarma/packages'),
          },
        ],
      },
    ],
    [counts, navigate]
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
      localStorage.setItem('alfacare_recent_masters', JSON.stringify(nextRecent));
    } catch { }
    item.action();
  };

  const toggleStar = (e, id) => {
    e.stopPropagation();
    const next = starredIds.includes(id)
      ? starredIds.filter((s) => s !== id)
      : [...starredIds, id];
    setStarredIds(next);
    try {
      localStorage.setItem('alfacare_starred_masters', JSON.stringify(next));
    } catch { }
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
            Master Registry &amp; Directory
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Centralized directory for General, Pathology, Physiotherapy, and Panchakarma masters.
          </p>
        </div>

        {/* Top-Right Quick Bar (matches clean segmented control box) */}
        <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-card p-1.5 shadow-2xs">
          <div className="px-2.5 py-1 hidden sm:flex flex-col leading-tight">
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
              Master Records
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground font-mono">
              {allItems.length} Registries • {totalRecords} Items
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPatientModal({ open: true, patient: null, onSuccess: loadCounts })}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90 transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Patient</span>
          </button>
          <button
            type="button"
            onClick={() => setDoctorModal({ open: true, doctor: null, onSuccess: loadCounts })}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-background text-xs font-semibold text-foreground hover:bg-accent transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Doctor</span>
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
          placeholder="Search Master Registry..."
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
                    className={`group flex items-start gap-3.5 rounded-xl border bg-card p-4 text-left transition-all duration-150 cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${starred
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
                            className={`h-3.5 w-3.5 ${starred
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
            No master entries match &ldquo;{search}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
