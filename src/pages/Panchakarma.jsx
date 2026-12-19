import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Boxes,
  Leaf,
  Search,
  CirclePlus,
  CheckCircle2,
  Plus,
  Pencil,
  X,
  ArrowLeft,
} from 'lucide-react';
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

export default function Panchakarma({ initialTab = 'sessions' }) {
  const navigate = useNavigate();
  const { refreshBadges, addToast } = useApp();

  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [counts, setCounts] = useState({ sessions: 0, packages: 0, treatments: 0 });
  const [sessions, setSessions] = useState([]);
  const [packages, setPackages] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);
  const [dbTherapists, setDbTherapists] = useState([]);
  const [patients, setPatients] = useState([]);

  const [treatmentModal, setTreatmentModal] = useState({ open: false, item: null });
  const [treatmentForm, setTreatmentForm] = useState({
    code: '',
    name: '',
    description: '',
    category: '',
    duration_mins: 45,
    rate: 1000,
    gst_rate: 0,
    status: 'ACTIVE',
  });

  const [pkgModal, setPkgModal] = useState({ open: false, item: null });
  const [pkgForm, setPkgForm] = useState({
    code: '',
    name: '',
    description: '',
    sessions_count: 7,
    per_session_rate: 1200,
    package_price: 8400,
    validity_days: 30,
    gst_rate: 0,
    status: 'ACTIVE',
  });

  const [sessionModal, setSessionModal] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    patient_id: '',
    protocol_name: '',
    package_id: null,
    session_number: 1,
    total_sessions: 1,
    therapist_name: '',
    scheduled_at: '',
    case_notes: '',
    session_value: 0,
    status: 'SCHEDULED',
  });

  const [savingMaster, setSavingMaster] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!treatmentModal.open && !pkgModal.open && !sessionModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setTreatmentModal({ open: false, item: null });
        setPkgModal({ open: false, item: null });
        setSessionModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [treatmentModal.open, pkgModal.open, sessionModal]);

  const loadAll = useCallback(async () => {
    try {
      const catParam = categoryFilter === 'All Categories' ? 'all' : categoryFilter;
      const [sRes, pRes, tRes] = await Promise.all([
        api.get(`/panchakarma/sessions?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(search)}`),
        api.get(`/panchakarma/packages?search=${encodeURIComponent(search)}`),
        api.get(`/panchakarma/treatments?category=${encodeURIComponent(catParam)}&search=${encodeURIComponent(search)}`),
      ]);
      setSessions(sRes.data.items || []);
      setDbTherapists(sRes.data.therapists || []);
      setPackages(pRes.data.items || []);
      setTreatments(tRes.data.items || []);
      setDbCategories(tRes.data.categories || []);
      setCounts({
        sessions: sRes.data.total_count ?? 0,
        packages: pRes.data.total_catalog_count ?? 0,
        treatments: tRes.data.total_catalog_count ?? 0,
      });
    } catch {
      // ignore
    }
  }, [statusFilter, categoryFilter, search]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/panchakarma/sessions/${id}/status`, { status });
      addToast({ title: 'Session Updated', message: `Panchakarma session marked as ${status}.`, type: 'success' });
      loadAll();
      refreshBadges();
    } catch {
      addToast({ title: 'Error', message: 'Failed to update Panchakarma session status.', type: 'error' });
    }
  };

  const openTreatmentModal = (item = null) => {
    if (item) {
      setTreatmentForm({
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
      setTreatmentForm({
        code: '',
        name: '',
        description: '',
        category: dbCategories[0] || '',
        duration_mins: 45,
        rate: 1000,
        gst_rate: 0,
        status: 'ACTIVE',
      });
    }
    setTreatmentModal({ open: true, item });
  };

  const saveTreatment = async (e) => {
    e.preventDefault();
    const cat = treatmentForm.category === '__new__' ? '' : treatmentForm.category.trim();
    if (!treatmentForm.code.trim() || !treatmentForm.name.trim() || !cat) {
      addToast({ title: 'Required Fields Missing', message: 'Code, Name, and Category are required.', type: 'error' });
      return;
    }
    setSavingMaster(true);
    try {
      const payload = {
        ...treatmentForm,
        category: cat,
        duration_mins: Number(treatmentForm.duration_mins) || 45,
        rate: Number(treatmentForm.rate) || 0,
        gst_rate: Number(treatmentForm.gst_rate) || 0,
      };
      if (treatmentModal.item) {
        await api.put(`/panchakarma/treatments/${treatmentModal.item.id}`, payload);
        addToast({ title: 'Treatment Updated', message: `${payload.name} updated in Panchakarma Master.`, type: 'success' });
      } else {
        await api.post('/panchakarma/treatments', payload);
        addToast({ title: 'Treatment Added', message: `${payload.name} added to Panchakarma Master.`, type: 'success' });
      }
      setTreatmentModal({ open: false, item: null });
      loadAll();
      refreshBadges();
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
        sessions_count: 7,
        per_session_rate: 1200,
        package_price: 8400,
        validity_days: 30,
        gst_rate: 0,
        status: 'ACTIVE',
      });
    }
    setPkgModal({ open: true, item });
  };

  const savePkg = async (e) => {
    e.preventDefault();
    if (!pkgForm.code.trim() || !pkgForm.name.trim()) {
      addToast({ title: 'Required Fields Missing', message: 'Package code and name are required.', type: 'error' });
      return;
    }
    setSavingMaster(true);
    try {
      const payload = {
        ...pkgForm,
        sessions_count: Number(pkgForm.sessions_count) || 1,
        per_session_rate: Number(pkgForm.per_session_rate) || 0,
        package_price: Number(pkgForm.package_price) || 0,
        validity_days: Number(pkgForm.validity_days) || 30,
        gst_rate: Number(pkgForm.gst_rate) || 0,
      };
      if (pkgModal.item) {
        await api.put(`/panchakarma/packages/${pkgModal.item.id}`, payload);
        addToast({ title: 'Package Updated', message: `${payload.name} updated.`, type: 'success' });
      } else {
        await api.post('/panchakarma/packages', payload);
        addToast({ title: 'Package Created', message: `${payload.name} added to Panchakarma Packages.`, type: 'success' });
      }
      setPkgModal({ open: false, item: null });
      loadAll();
      refreshBadges();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.response?.data?.detail || 'Check required fields.', type: 'error' });
    } finally {
      setSavingMaster(false);
    }
  };

  const openSessionModal = async () => {
    try {
      const res = await api.get('/patients');
      const pList = res.data.items || [];
      setPatients(pList);
      const firstProto = packages[0] || treatments[0];
      const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
      setSessionForm({
        patient_id: pList[0]?.id ? String(pList[0].id) : '',
        protocol_name: firstProto?.name || '',
        package_id: packages[0]?.id || null,
        session_number: 1,
        total_sessions: packages[0]?.sessions_count || 1,
        therapist_name: dbTherapists[0] || '',
        scheduled_at: nowLocal,
        case_notes: '',
        session_value: packages[0]?.per_session_rate ?? treatments[0]?.rate ?? 0,
        status: 'SCHEDULED',
      });
      setSessionModal(true);
    } catch {
      addToast({ title: 'Error', message: 'Failed to load patient list.', type: 'error' });
    }
  };

  const handleProtocolSelect = (val) => {
    const pkg = packages.find((p) => `pkg:${p.id}` === val);
    if (pkg) {
      setSessionForm((prev) => ({
        ...prev,
        protocol_name: pkg.name,
        package_id: pkg.id,
        total_sessions: pkg.sessions_count,
        session_value: pkg.per_session_rate,
      }));
      return;
    }
    const tr = treatments.find((t) => `trt:${t.id}` === val);
    if (tr) {
      setSessionForm((prev) => ({
        ...prev,
        protocol_name: tr.name,
        package_id: null,
        total_sessions: 1,
        session_value: tr.rate,
      }));
    }
  };

  const saveSession = async (e) => {
    e.preventDefault();
    if (!sessionForm.patient_id || !sessionForm.protocol_name.trim() || !sessionForm.therapist_name.trim()) {
      addToast({
        title: 'Required Fields Missing',
        message: 'Patient, Panchakarma treatment/package, and Therapist/Vaidya are required.',
        type: 'error',
      });
      return;
    }
    setSavingMaster(true);
    try {
      await api.post('/panchakarma/sessions', {
        ...sessionForm,
        patient_id: Number(sessionForm.patient_id),
        session_number: Number(sessionForm.session_number) || 1,
        total_sessions: Number(sessionForm.total_sessions) || 1,
        session_value: Number(sessionForm.session_value) || 0,
      });
      addToast({ title: 'Session Scheduled', message: 'Panchakarma session added to schedule.', type: 'success' });
      setSessionModal(false);
      loadAll();
      refreshBadges();
    } catch (err) {
      addToast({ title: 'Schedule Failed', message: err.response?.data?.detail || 'Could not schedule session.', type: 'error' });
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
              Panchakarma &amp; Ayurvedic Care Center
            </h1>
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-[11px] font-bold">
              Ayurvedic Operations
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage Panchakarma treatments master, multi-day detox packages, and therapy schedules independently.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'master' && (
            <button
              type="button"
              onClick={() => navigate('/masters')}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-input bg-card text-xs font-semibold hover:bg-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Masters</span>
            </button>
          )}
          {tab === 'sessions' && (
            <button
              type="button"
              onClick={openSessionModal}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-primary/40 bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Schedule Session</span>
            </button>
          )}
          {tab === 'master' && (
            <DeleteAllButton
              moduleName="Panchakarma Treatments Master"
              count={counts.treatments}
              endpoint="/panchakarma/treatments"
              onDeleted={loadAll}
            />
          )}
          {tab === 'master' && (
            <button
              type="button"
              onClick={() => openTreatmentModal(null)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-primary/40 bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Treatment</span>
            </button>
          )}
          {tab === 'packages' && (
            <DeleteAllButton
              moduleName="Panchakarma Packages"
              count={counts.packages}
              endpoint="/panchakarma/packages"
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
              moduleName="Panchakarma Session Schedule"
              count={counts.sessions}
              endpoint="/panchakarma/sessions"
              onDeleted={loadAll}
            />
          )}
          <button
            type="button"
            onClick={() => navigate('/billing/new?dept=panchakarma')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:bg-primary/90"
          >
            <CirclePlus className="h-4 w-4" />
            <span>New Panchakarma Bill</span>
          </button>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {tab === 'master' ? (
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Panchakarma Treatments Master ({counts.treatments})
          </div>
        ) : (
          <div className="inline-flex flex-wrap items-center rounded-lg bg-muted/60 p-1 border border-border/80">
            {[
              ['sessions', '/panchakarma/sessions', `Panchakarma Schedule (${counts.sessions})`, CalendarDays],
              ['packages', '/panchakarma/packages', `Panchakarma Packages (${counts.packages})`, Boxes],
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
            placeholder="Search schedule, vaidya, or treatment..."
            className="w-full h-9 rounded-md border border-input bg-card pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      {/* Panchakarma Schedule */}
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
              title="Panchakarma Session Schedule"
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
                { key: 'protocol_name', header: 'Protocol', kind: 'wrap', align: 'left', wide: true },
                { key: 'session_label', header: 'Session #', kind: 'text', align: 'center' },
                { key: 'therapist_name', header: 'Vaidya / Therapist', kind: 'text', align: 'left' },
                { key: 'case_notes', header: 'Case Notes', kind: 'wrap', align: 'left', wide: true },
                { key: 'status', header: 'Status', kind: 'status', align: 'center' },
              ]}
              rows={sessions.map((s) => ({
                ...s,
                session_label: `${s.session_number} / ${s.total_sessions}`,
              }))}
              filenameBase="alfacare_panchakarma_sessions"
            />
          </div>

          <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">DATE &amp; TIME</th>
                    <th className="py-3 px-4 text-left font-bold">PATIENT NAME</th>
                    <th className="py-3 px-4 text-left font-bold">PROTOCOL / SESSION #</th>
                    <th className="py-3 px-4 text-left font-bold">VAIDYA / THERAPIST</th>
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
                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">{s.protocol_name}</div>
                        <div className="text-[11px] font-semibold">
                          <span className="text-primary">Session {s.session_number}</span>{' '}
                          <span className="text-muted-foreground">of {s.total_sessions}</span>
                        </div>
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
                              <button
                                type="button"
                                onClick={() => updateStatus(s.id, 'CANCELLED')}
                                className="px-2 py-1 text-[11px] font-bold text-rose-600 hover:underline"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          <DeleteButton
                            recordName={s.protocol_name}
                            recordDetails={`${s.patient_name} • Session ${s.session_number}/${s.total_sessions} (${s.status})`}
                            endpoint={`/panchakarma/sessions/${s.id}`}
                            onDeleted={loadAll}
                            title="Delete Panchakarma session"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {sessions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-xs text-muted-foreground">
                        No Panchakarma sessions match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Panchakarma Packages */}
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
                      endpoint={`/panchakarma/packages/${pkg.id}`}
                      onDeleted={loadAll}
                      title="Delete Panchakarma package"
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
                  <span className={`font-semibold ${pkg.status === 'INACTIVE' ? 'text-slate-500' : 'text-emerald-600'}`}>
                    {pkg.status === 'INACTIVE' ? 'Inactive' : 'Active & Billable'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Panchakarma Master */}
      {tab === 'master' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {['All Categories', ...dbCategories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`h-7 px-3 rounded-md text-xs font-semibold border transition-all ${
                    categoryFilter === cat
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <TableExportActions
              compact
              title="Panchakarma Treatments Master"
              filterSummary={[
                categoryFilter !== 'All Categories' ? `Category: ${categoryFilter}` : '',
                search ? `Search: "${search}"` : '',
              ].filter(Boolean).join('  |  ')}
              columns={[
                { key: 'code', header: 'Code', kind: 'text', align: 'center' },
                { key: 'name', header: 'Treatment Name', kind: 'text', align: 'left' },
                { key: 'description', header: 'Description', kind: 'wrap', align: 'left', wide: true },
                { key: 'category', header: 'Category', kind: 'text', align: 'left' },
                { key: 'duration_mins', header: 'Duration (Mins)', kind: 'int', align: 'center' },
                { key: 'rate', header: 'Standard Rate', kind: 'currency', align: 'right', sum: true },
                { key: 'status', header: 'Status', kind: 'status', align: 'center' },
              ]}
              rows={treatments}
              filenameBase="alfacare_panchakarma_treatments"
            />
          </div>

          <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">CODE</th>
                    <th className="py-3 px-4 text-left font-bold">PANCHAKARMA TREATMENT NAME</th>
                    <th className="py-3 px-4 text-left font-bold">CATEGORY</th>
                    <th className="py-3 px-4 text-center font-bold">SESSION DURATION</th>
                    <th className="py-3 px-4 text-right font-bold">STANDARD RATE</th>
                    <th className="py-3 px-4 text-center font-bold">STATUS</th>
                    <th className="py-3 px-4 text-right font-bold">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {treatments.map((t) => (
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
                            onClick={() => openTreatmentModal(t)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <DeleteButton
                            recordName={t.name}
                            recordDetails={`${t.code} • ${t.category} • ${formatINR(t.rate)}`}
                            endpoint={`/panchakarma/treatments/${t.id}`}
                            onDeleted={loadAll}
                            title="Delete Panchakarma treatment"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {treatments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-xs text-muted-foreground">
                        No Panchakarma treatments found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Panchakarma Treatment Modal */}
      {treatmentModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={saveTreatment}
            noValidate
            className="bg-card text-card-foreground rounded-xl border border-border shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <h3 className="text-sm font-bold">
                {treatmentModal.item ? 'Edit Panchakarma Treatment' : 'Add Panchakarma Treatment'}
              </h3>
              <button type="button" onClick={() => setTreatmentModal({ open: false, item: null })} className="p-1 rounded hover:bg-accent">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Treatment Code *</label>
                <input
                  required
                  value={treatmentForm.code}
                  onChange={(e) => setTreatmentForm({ ...treatmentForm, code: e.target.value.toUpperCase() })}
                  placeholder="PK-ABHYANGA"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Category *</label>
                {treatmentForm.category === '__new__' || (treatmentForm.category && !dbCategories.includes(treatmentForm.category)) ? (
                  <div className="mt-1 flex gap-1.5">
                    <input
                      required
                      autoFocus
                      value={treatmentForm.category === '__new__' ? '' : treatmentForm.category}
                      onChange={(e) => setTreatmentForm({ ...treatmentForm, category: e.target.value || '__new__' })}
                      placeholder="Enter category name..."
                      className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-xs"
                    />
                    {dbCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setTreatmentForm({ ...treatmentForm, category: dbCategories[0] })}
                        className="h-9 px-2 rounded-md border border-input bg-muted/40 text-[11px] font-semibold"
                      >
                        List
                      </button>
                    )}
                  </div>
                ) : (
                  <select
                    value={treatmentForm.category}
                    onChange={(e) => setTreatmentForm({ ...treatmentForm, category: e.target.value })}
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                  >
                    {dbCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value="__new__">+ New Category...</option>
                  </select>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Treatment Name *</label>
                <input
                  required
                  value={treatmentForm.name}
                  onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                  placeholder="Abhyanga (Synchronized Herbal Oil Massage)"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Description</label>
                <input
                  value={treatmentForm.description}
                  onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Duration (Mins)</label>
                <input
                  type="number"
                  min={5}
                  value={treatmentForm.duration_mins}
                  onChange={(e) => setTreatmentForm({ ...treatmentForm, duration_mins: e.target.value })}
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
                  value={treatmentForm.rate}
                  onChange={(e) => setTreatmentForm({ ...treatmentForm, rate: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Status</label>
                <select
                  value={treatmentForm.status}
                  onChange={(e) => setTreatmentForm({ ...treatmentForm, status: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <GstRateSelect
                testId="panchakarma-treatment-gst-select"
                value={treatmentForm.gst_rate}
                onChange={(v) => setTreatmentForm({ ...treatmentForm, gst_rate: v })}
              />
            </div>
            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/20">
              <button
                type="button"
                onClick={() => setTreatmentModal({ open: false, item: null })}
                className="h-8 px-3 rounded-md border border-input bg-background text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMaster}
                className="h-8 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold disabled:opacity-60"
              >
                {savingMaster ? 'Saving...' : 'Save Treatment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Panchakarma Package Modal */}
      {pkgModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={savePkg}
            noValidate
            className="bg-card text-card-foreground rounded-xl border border-border shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <h3 className="text-sm font-bold">
                {pkgModal.item ? 'Edit Panchakarma Package' : 'Add Panchakarma Package'}
              </h3>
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
                  placeholder="PKG-PK-DETOX-7"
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
                  placeholder="7-Day Complete Panchakarma Detox Protocol"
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
                testId="panchakarma-pkg-gst-select"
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

      {/* Schedule Panchakarma Session Modal */}
      {sessionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={saveSession}
            noValidate
            className="bg-card text-card-foreground rounded-xl border border-border shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <h3 className="text-sm font-bold">Schedule Panchakarma Session</h3>
              <button type="button" onClick={() => setSessionModal(false)} className="p-1 rounded hover:bg-accent">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Patient *</label>
                <select
                  value={sessionForm.patient_id}
                  onChange={(e) => setSessionForm({ ...sessionForm, patient_id: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} ({p.patient_code} • {p.mobile})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Panchakarma Treatment / Package *</label>
                <select
                  onChange={(e) => handleProtocolSelect(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                >
                  {packages.filter((p) => p.status === 'ACTIVE').map((p) => (
                    <option key={`pkg:${p.id}`} value={`pkg:${p.id}`}>
                      Package: {p.name} ({p.sessions_count} Sessions)
                    </option>
                  ))}
                  {treatments.filter((t) => t.status === 'ACTIVE').map((t) => (
                    <option key={`trt:${t.id}`} value={`trt:${t.id}`}>
                      Treatment: {t.name} ({formatINR(t.rate)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Vaidya / Therapist *</label>
                <input
                  required
                  list="pk-therapist-list"
                  value={sessionForm.therapist_name}
                  onChange={(e) => setSessionForm({ ...sessionForm, therapist_name: e.target.value })}
                  placeholder="Vaidya / Therapist name"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
                <datalist id="pk-therapist-list">
                  {dbTherapists.map((th) => (
                    <option key={th} value={th} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Scheduled Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={sessionForm.scheduled_at}
                  onChange={(e) => setSessionForm({ ...sessionForm, scheduled_at: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Session # / Total</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={sessionForm.session_number}
                    onChange={(e) => setSessionForm({ ...sessionForm, session_number: e.target.value })}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                  />
                  <span className="text-muted-foreground font-bold">/</span>
                  <input
                    type="number"
                    min={1}
                    value={sessionForm.total_sessions}
                    onChange={(e) => setSessionForm({ ...sessionForm, total_sessions: e.target.value })}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Session Value (INR)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={sessionForm.session_value}
                  onChange={(e) => setSessionForm({ ...sessionForm, session_value: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Case Notes / Prakriti Notes</label>
                <input
                  value={sessionForm.case_notes}
                  onChange={(e) => setSessionForm({ ...sessionForm, case_notes: e.target.value })}
                  placeholder="Optional clinical instructions..."
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/20">
              <button
                type="button"
                onClick={() => setSessionModal(false)}
                className="h-8 px-3 rounded-md border border-input bg-background text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMaster}
                className="h-8 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold disabled:opacity-60"
              >
                {savingMaster ? 'Saving...' : 'Schedule Session'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
