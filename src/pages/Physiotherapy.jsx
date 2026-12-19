import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Boxes, Activity, Search, CirclePlus, CheckCircle2, Plus, Pencil, X, ArrowLeft } from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/format';
import { useApp } from '../context/AppContext';
import DeleteButton from '../components/common/DeleteButton';
import DeleteAllButton from '../components/common/DeleteAllButton';
import TableExportActions from '../components/common/TableExportActions';
import GstRateSelect from '../components/common/GstRateSelect';

const SESSION_FILTERS = [
  ['all', 'All Sessions'],
  ['SCHEDULED', 'Scheduled'],
  ['COMPLETED', 'Completed'],
  ['CANCELLED', 'Cancelled'],
  ['NO SHOW', 'No Show'],
];

export default function Physiotherapy({ initialTab = 'sessions' }) {
  const navigate = useNavigate();
  const { refreshBadges, addToast } = useApp();

  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [counts, setCounts] = useState({ sessions: 0, packages: 0, therapies: 0 });
  const [sessions, setSessions] = useState([]);
  const [packages, setPackages] = useState([]);
  const [therapies, setTherapies] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);

  const [therapyModal, setTherapyModal] = useState({ open: false, item: null });
  const [therapyForm, setTherapyForm] = useState({
    code: '',
    name: '',
    description: '',
    category: 'Electrotherapy',
    duration_mins: 20,
    rate: 450,
    gst_rate: 0,
    status: 'ACTIVE',
  });
  const [pkgModal, setPkgModal] = useState({ open: false, item: null });
  const [pkgForm, setPkgForm] = useState({
    code: '',
    name: '',
    description: '',
    sessions_count: 10,
    per_session_rate: 400,
    package_price: 4000,
    validity_days: 30,
    gst_rate: 0,
    status: 'ACTIVE',
  });
  const [savingMaster, setSavingMaster] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!therapyModal.open && !pkgModal.open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setTherapyModal({ open: false, item: null });
        setPkgModal({ open: false, item: null });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [therapyModal.open, pkgModal.open]);

  const loadAll = useCallback(async () => {
    try {
      const [sRes, pRes, tRes] = await Promise.all([
        api.get(`/physiotherapy/sessions?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(search)}`),
        api.get(`/physiotherapy/packages?search=${encodeURIComponent(search)}`),
        api.get(`/physiotherapy/therapies?search=${encodeURIComponent(search)}`),
      ]);
      setSessions(sRes.data.items || []);
      setPackages(pRes.data.items || []);
      setTherapies(tRes.data.items || []);
      setDbCategories(tRes.data.categories || []);
      setCounts({
        sessions: sRes.data.total_count ?? 0,
        packages: pRes.data.total_catalog_count ?? 0,
        therapies: tRes.data.total_catalog_count ?? 0,
      });
    } catch {
      // ignore
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/physiotherapy/sessions/${id}/status`, { status });
      addToast({ title: 'Session Updated', message: `Session marked as ${status}.`, type: 'success' });
      loadAll();
      refreshBadges();
    } catch {
      addToast({ title: 'Error', message: 'Failed to update session status.', type: 'error' });
    }
  };

  const openTherapyModal = (item = null) => {
    if (item) {
      setTherapyForm({
        code: item.code,
        name: item.name,
        description: item.description || '',
        category: item.category,
        duration_mins: item.duration_mins,
        rate: item.rate,
        gst_rate: Number(item.gst_rate ?? 0),
        status: item.status || 'ACTIVE',
      });
    } else {
      setTherapyForm({
        code: '',
        name: '',
        description: '',
        category: 'Electrotherapy',
        duration_mins: 20,
        rate: 450,
        gst_rate: 0,
        status: 'ACTIVE',
      });
    }
    setTherapyModal({ open: true, item });
  };

  const saveTherapy = async (e) => {
    e.preventDefault();
    setSavingMaster(true);
    try {
      const payload = {
        ...therapyForm,
        duration_mins: Number(therapyForm.duration_mins) || 20,
        rate: Number(therapyForm.rate) || 0,
        gst_rate: Number(therapyForm.gst_rate) || 0,
      };
      if (therapyModal.item) {
        await api.put(`/physiotherapy/therapies/${therapyModal.item.id}`, payload);
        addToast({ title: 'Modality Updated', message: `${payload.name} updated in master.`, type: 'success' });
      } else {
        await api.post('/physiotherapy/therapies', payload);
        addToast({ title: 'Modality Created', message: `${payload.name} added to Therapies Master.`, type: 'success' });
      }
      setTherapyModal({ open: false, item: null });
      loadAll();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.response?.data?.detail || 'Check required fields.', type: 'error' });
    } finally {
      setSavingMaster(false);
    }
  };

  const openPkgModal = (item = null) => {
    if (item) {
      setPkgForm({
        code: item.code,
        name: item.name,
        description: item.description || '',
        sessions_count: item.sessions_count,
        per_session_rate: item.per_session_rate,
        package_price: item.package_price,
        validity_days: item.validity_days,
        gst_rate: Number(item.gst_rate ?? 0),
        status: item.status || 'ACTIVE',
      });
    } else {
      setPkgForm({
        code: '',
        name: '',
        description: '',
        sessions_count: 10,
        per_session_rate: 400,
        package_price: 4000,
        validity_days: 30,
        gst_rate: 0,
        status: 'ACTIVE',
      });
    }
    setPkgModal({ open: true, item });
  };

  const savePkg = async (e) => {
    e.preventDefault();
    setSavingMaster(true);
    try {
      const payload = {
        ...pkgForm,
        sessions_count: Number(pkgForm.sessions_count) || 10,
        per_session_rate: Number(pkgForm.per_session_rate) || 0,
        package_price: Number(pkgForm.package_price) || 0,
        validity_days: Number(pkgForm.validity_days) || 30,
        gst_rate: Number(pkgForm.gst_rate) || 0,
      };
      if (pkgModal.item) {
        await api.put(`/physiotherapy/packages/${pkgModal.item.id}`, payload);
        addToast({ title: 'Package Updated', message: `${payload.name} updated in master.`, type: 'success' });
      } else {
        await api.post('/physiotherapy/packages', payload);
        addToast({ title: 'Package Created', message: `${payload.name} added to Therapy Packages.`, type: 'success' });
      }
      setPkgModal({ open: false, item: null });
      loadAll();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.response?.data?.detail || 'Check required fields.', type: 'error' });
    } finally {
      setSavingMaster(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              Physiotherapy &amp; Rehabilitation Center
            </h1>
            <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold">
              Rehab Operations
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage modalities master, customized session rehabilitation packages, and therapist schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'therapies' && (
            <button
              type="button"
              onClick={() => navigate('/masters')}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-input bg-card text-xs font-semibold hover:bg-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Masters</span>
            </button>
          )}
          {tab === 'therapies' && (
            <DeleteAllButton
              moduleName="Physiotherapy Therapies Master"
              count={counts.therapies}
              endpoint="/physiotherapy/therapies"
              onDeleted={loadAll}
            />
          )}
          {tab === 'therapies' && (
            <button
              type="button"
              onClick={() => openTherapyModal(null)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-primary/40 bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Modality</span>
            </button>
          )}
          {tab === 'packages' && (
            <DeleteAllButton
              moduleName="Physiotherapy Packages"
              count={counts.packages}
              endpoint="/physiotherapy/packages"
              onDeleted={loadAll}
            />
          )}
          {tab === 'packages' && (
            <button
              type="button"
              onClick={() => openPkgModal(null)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-primary/40 bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Package</span>
            </button>
          )}
          {tab === 'sessions' && (
            <DeleteAllButton
              moduleName="Physiotherapy Session Schedule"
              count={counts.sessions}
              endpoint="/physiotherapy/sessions"
              onDeleted={loadAll}
            />
          )}
          <button
            type="button"
            onClick={() => navigate('/billing/new?dept=physiotherapy')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:bg-primary/90"
          >
            <CirclePlus className="h-4 w-4" />
            <span>New Therapy Bill</span>
          </button>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {tab === 'therapies' ? (
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Physiotherapy Modalities Master ({counts.therapies})
          </div>
        ) : (
          <div className="inline-flex flex-wrap items-center rounded-lg bg-muted/60 p-1 border border-border/80">
            {[
              ['sessions', '/physiotherapy/sessions', `Session Schedule (${counts.sessions})`, CalendarDays],
              ['packages', '/physiotherapy/packages', `Therapy Packages (${counts.packages})`, Boxes],
            ].map(([key, path, lbl, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  navigate(path);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md py-1.5 px-3.5 text-xs font-semibold transition-all ${
                  tab === key ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{lbl}</span>
              </button>
            ))}
          </div>
        )}

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search session, therapist, or therapy..."
            className="w-full h-9 rounded-md border border-input bg-card pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      {/* Session Schedule */}
      {tab === 'sessions' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground font-medium mr-1">Filter by Status:</span>
              {SESSION_FILTERS.map(([key, lbl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`h-7 px-3 rounded-md text-xs font-semibold border transition-all ${
                    statusFilter === key
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <TableExportActions
              compact
              title="Physiotherapy Session Schedule"
              filterSummary={[
                statusFilter !== 'all' ? `Status: ${statusFilter}` : '',
                search ? `Search: "${search}"` : '',
              ].filter(Boolean).join('  |  ')}
              columns={[
                { key: 'date_str', header: 'Date', kind: 'date', align: 'center' },
                { key: 'time_str', header: 'Time', kind: 'time', align: 'center' },
                { key: 'patient_code', header: 'Patient ID', kind: 'text', align: 'center' },
                { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
                { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
                { key: 'session_label', header: 'Session #', kind: 'text', align: 'center' },
                { key: 'therapist_name', header: 'Therapist', kind: 'text', align: 'left' },
                { key: 'case_notes', header: 'Case Notes', kind: 'wrap', align: 'left', wide: true },
                { key: 'status', header: 'Status', kind: 'status', align: 'center' },
              ]}
              rows={sessions.map((s) => ({
                ...s,
                session_label: `${s.session_number} / ${s.total_sessions}`,
              }))}
              filenameBase="alfacare_physio_sessions"
            />
          </div>

          <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">DATE &amp; TIME</th>
                    <th className="py-3 px-4 text-left font-bold">PATIENT NAME</th>
                    <th className="py-3 px-4 text-left font-bold">SESSION NUMBER</th>
                    <th className="py-3 px-4 text-left font-bold">CONSULTANT THERAPIST</th>
                    <th className="py-3 px-4 text-left font-bold">CASE NOTES</th>
                    <th className="py-3 px-4 text-center font-bold">STATUS</th>
                    <th className="py-3 px-4 text-right font-bold">UPDATE STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-muted/25">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-foreground">{s.date_str}</div>
                        <div className="text-[10px] font-mono text-muted-foreground">{s.time_str}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-foreground">{s.patient_name}</div>
                        <div className="text-[10px] font-mono text-muted-foreground">
                          {s.patient_code} • {s.patient_mobile}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold whitespace-nowrap">
                        <span className="text-primary">Session {s.session_number}</span>{' '}
                        <span className="text-muted-foreground">of {s.total_sessions}</span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-foreground">{s.therapist_name}</td>
                      <td className="py-3 px-4 text-muted-foreground max-w-xs truncate">{s.case_notes}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            s.status === 'COMPLETED'
                              ? 'bg-emerald-500/10 text-emerald-700'
                              : s.status === 'SCHEDULED'
                              ? 'bg-blue-500/10 text-blue-700'
                              : s.status === 'NO SHOW'
                              ? 'bg-amber-500/10 text-amber-700'
                              : 'bg-rose-500/10 text-rose-600'
                          }`}
                        >
                          • {s.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {s.status === 'SCHEDULED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => updateStatus(s.id, 'COMPLETED')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 text-[11px] font-bold"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Done</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => updateStatus(s.id, 'NO SHOW')}
                                className="px-2 py-1 text-[11px] font-bold text-amber-600 hover:underline"
                              >
                                No Show
                              </button>
                            </>
                          )}
                          <DeleteButton
                            recordName={s.protocol_name}
                            recordDetails={`${s.patient_name} • Session ${s.session_number}/${s.total_sessions} (${s.status})`}
                            endpoint={`/physiotherapy/sessions/${s.id}`}
                            onDeleted={loadAll}
                            title="Delete session"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Therapy Packages */}
      {tab === 'packages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="rounded-xl border border-border/80 border-t-2 border-t-primary bg-card p-5 shadow-2xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-muted font-mono text-[10px] font-bold">{pkg.code}</span>
                    <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">
                      {pkg.sessions_count} SESSIONS
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openPkgModal(pkg)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <DeleteButton
                      recordName={pkg.name}
                      recordDetails={`${pkg.code} • ${pkg.sessions_count} sessions`}
                      endpoint={`/physiotherapy/packages/${pkg.id}`}
                      onDeleted={loadAll}
                      title="Delete therapy package"
                    />
                  </div>
                </div>
                <h3 className="font-black text-base text-foreground">{pkg.name}</h3>
                <p className="text-xs text-muted-foreground">{pkg.description}</p>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-lg border border-border/80 bg-muted/20 p-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-muted-foreground">Per Session Equivalent:</div>
                    <div className="text-xs font-mono font-bold text-foreground">{formatINR(pkg.per_session_rate)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold text-primary">Package Price:</div>
                    <div className="text-lg font-black font-mono text-foreground">{formatINR(pkg.package_price)}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">Validity: {pkg.validity_days} Days</span>
                  <span className="font-semibold text-emerald-600">Active &amp; Billable</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Therapies Master */}
      {tab === 'therapies' && (
        <div className="space-y-3">
          <div className="flex items-center justify-end">
            <TableExportActions
              compact
              title="Physiotherapy Modalities Master"
              filterSummary={search ? `Search: "${search}"` : ''}
              columns={[
                { key: 'code', header: 'Code', kind: 'text', align: 'center' },
                { key: 'name', header: 'Therapy Name', kind: 'text', align: 'left' },
                { key: 'description', header: 'Description', kind: 'wrap', align: 'left', wide: true },
                { key: 'category', header: 'Category', kind: 'text', align: 'left' },
                { key: 'duration_mins', header: 'Duration (Mins)', kind: 'int', align: 'center' },
                { key: 'rate', header: 'Standard Rate', kind: 'currency', align: 'right', sum: true },
                { key: 'status', header: 'Status', kind: 'status', align: 'center' },
              ]}
              rows={therapies}
              filenameBase="alfacare_physio_therapies"
            />
          </div>
          <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-3 px-4 text-left font-bold">CODE</th>
                  <th className="py-3 px-4 text-left font-bold">THERAPY MODALITY NAME</th>
                  <th className="py-3 px-4 text-left font-bold">CATEGORY</th>
                  <th className="py-3 px-4 text-center font-bold">SESSION DURATION</th>
                  <th className="py-3 px-4 text-right font-bold">STANDARD RATE</th>
                  <th className="py-3 px-4 text-center font-bold">STATUS</th>
                  <th className="py-3 px-4 text-right font-bold">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {therapies.map((t) => (
                  <tr key={t.id} className="hover:bg-muted/25">
                    <td className="py-3 px-4 font-mono font-bold text-foreground">{t.code}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-foreground">{t.name}</div>
                      <div className="text-[11px] text-muted-foreground">{t.description}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded border border-border bg-muted/40 text-[11px] font-semibold">
                        {t.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold">{t.duration_mins} Mins</td>
                    <td className="py-3 px-4 text-right font-mono font-bold">{formatINR(t.rate)}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          t.status === 'INACTIVE'
                            ? 'bg-slate-500/10 text-slate-600'
                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        • {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openTherapyModal(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <DeleteButton
                          recordName={t.name}
                          recordDetails={`${t.code} • ${t.category} • ${formatINR(t.rate)}`}
                          endpoint={`/physiotherapy/therapies/${t.id}`}
                          onDeleted={loadAll}
                          title="Delete therapy modality"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* Add / Edit Therapy Modality Modal */}
      {therapyModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={saveTherapy}
            className="bg-card text-card-foreground rounded-xl border border-border shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <h3 className="text-sm font-bold">{therapyModal.item ? 'Edit Therapy Modality' : 'Add Therapy Modality'}</h3>
              <button type="button" onClick={() => setTherapyModal({ open: false, item: null })} className="p-1 rounded hover:bg-accent">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Modality Code *</label>
                <input
                  required
                  value={therapyForm.code}
                  onChange={(e) => setTherapyForm({ ...therapyForm, code: e.target.value.toUpperCase() })}
                  placeholder="PT-IFT"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Category *</label>
                <input
                  required
                  list="physio-therapy-categories"
                  value={therapyForm.category}
                  onChange={(e) => setTherapyForm({ ...therapyForm, category: e.target.value })}
                  placeholder="Electrotherapy"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
                <datalist id="physio-therapy-categories">
                  {dbCategories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Therapy Name *</label>
                <input
                  required
                  value={therapyForm.name}
                  onChange={(e) => setTherapyForm({ ...therapyForm, name: e.target.value })}
                  placeholder="Interferential Therapy (IFT)"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Description</label>
                <input
                  value={therapyForm.description}
                  onChange={(e) => setTherapyForm({ ...therapyForm, description: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Duration (Mins)</label>
                <input
                  type="number"
                  min={5}
                  value={therapyForm.duration_mins}
                  onChange={(e) => setTherapyForm({ ...therapyForm, duration_mins: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Standard Rate (INR) *</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={therapyForm.rate}
                  onChange={(e) => setTherapyForm({ ...therapyForm, rate: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Status</label>
                <select
                  value={therapyForm.status}
                  onChange={(e) => setTherapyForm({ ...therapyForm, status: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <GstRateSelect
                testId="physio-therapy-gst-select"
                value={therapyForm.gst_rate}
                onChange={(v) => setTherapyForm({ ...therapyForm, gst_rate: v })}
              />
            </div>
            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/20">
              <button
                type="button"
                onClick={() => setTherapyModal({ open: false, item: null })}
                className="h-8 px-3 rounded-md border border-input bg-background text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMaster}
                className="h-8 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold disabled:opacity-60"
              >
                {savingMaster ? 'Saving...' : 'Save Modality'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Therapy Package Modal */}
      {pkgModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={savePkg}
            className="bg-card text-card-foreground rounded-xl border border-border shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <h3 className="text-sm font-bold">{pkgModal.item ? 'Edit Therapy Package' : 'Add Therapy Package'}</h3>
              <button type="button" onClick={() => setPkgModal({ open: false, item: null })} className="p-1 rounded hover:bg-accent">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Package Code *</label>
                <input
                  required
                  value={pkgForm.code}
                  onChange={(e) => setPkgForm({ ...pkgForm, code: e.target.value.toUpperCase() })}
                  placeholder="REHAB-10"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Status</label>
                <select
                  value={pkgForm.status}
                  onChange={(e) => setPkgForm({ ...pkgForm, status: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Package Name *</label>
                <input
                  required
                  value={pkgForm.name}
                  onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                  placeholder="10-Session Knee Rehab"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Description</label>
                <input
                  value={pkgForm.description}
                  onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Sessions Count *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={pkgForm.sessions_count}
                  onChange={(e) => setPkgForm({ ...pkgForm, sessions_count: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Validity (Days)</label>
                <input
                  type="number"
                  min={1}
                  value={pkgForm.validity_days}
                  onChange={(e) => setPkgForm({ ...pkgForm, validity_days: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Per Session Rate (INR)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={pkgForm.per_session_rate}
                  onChange={(e) => setPkgForm({ ...pkgForm, per_session_rate: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Package Price (INR) *</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={pkgForm.package_price}
                  onChange={(e) => setPkgForm({ ...pkgForm, package_price: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <GstRateSelect
                className="sm:col-span-2"
                testId="physio-pkg-gst-select"
                value={pkgForm.gst_rate}
                onChange={(v) => setPkgForm({ ...pkgForm, gst_rate: v })}
              />
            </div>
            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/20">
              <button
                type="button"
                onClick={() => setPkgModal({ open: false, item: null })}
                className="h-8 px-3 rounded-md border border-input bg-background text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMaster}
                className="h-8 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold disabled:opacity-60"
              >
                {savingMaster ? 'Saving...' : 'Save Package'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
