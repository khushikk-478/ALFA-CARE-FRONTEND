import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, CircleAlert, IndianRupee, Search, UserPlus, Eye, Receipt, Pencil, ArrowLeft } from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/format';
import { useApp } from '../context/AppContext';
import DeleteButton from '../components/common/DeleteButton';
import DeleteAllButton from '../components/common/DeleteAllButton';
import TableExportActions from '../components/common/TableExportActions';

export default function Patients() {
  const navigate = useNavigate();
  const { setPatientModal } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all');
  const [data, setData] = useState({ kpis: {}, genders: [], items: [] });

  const loadPatients = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        search,
        status: statusFilter,
        gender: genderFilter,
      });
      const res = await api.get(`/patients?${params.toString()}`);
      setData(res.data);
    } catch {
      // ignore
    }
  }, [search, statusFilter, genderFilter]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const { kpis, items } = data;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              Patient Registry &amp; Records
            </h1>
            <span className="px-2 py-0.5 rounded-md border border-border bg-card text-xs font-bold">
              {kpis.total_patients ?? 0} Registered
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Search patient demographics, medical history, billing balances, and doctor referrals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/masters')}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-input bg-card text-xs font-semibold hover:bg-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Masters</span>
          </button>
          <DeleteAllButton
            moduleName="Patients Registry"
            count={kpis.total_patients ?? items.length}
            endpoint="/patients"
            onDeleted={loadPatients}
          />
          <button
            type="button"
            onClick={() => setPatientModal({ open: true, patient: null, onSuccess: loadPatients })}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:bg-primary/90"
          >
            <UserPlus className="h-4 w-4" />
            <span>Register Patient</span>
            <kbd className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-primary-foreground/20">Ctrl+N</kbd>
          </button>
        </div>
      </div>

      {/* 3 KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              TOTAL REGISTERED PATIENTS
            </div>
            <div className="text-2xl font-black font-mono mt-1">{kpis.total_patients ?? 0}</div>
          </div>
          <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
              PATIENTS WITH PENDING DUES
            </div>
            <div className="text-2xl font-black font-mono text-amber-600 mt-1">{kpis.patients_with_dues ?? 0}</div>
          </div>
          <div className="h-10 w-10 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <CircleAlert className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
              TOTAL RECEIVABLE BALANCES
            </div>
            <div className="text-2xl font-black font-mono text-rose-600 mt-1">
              {formatINR(kpis.total_receivable)}
            </div>
          </div>
          <div className="h-10 w-10 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <IndianRupee className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="rounded-xl border border-border/80 bg-card p-3 shadow-2xs flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Patient Name, Mobile Number, or Patient ID (e.g. PAT-1001)..."
            className="w-full h-9 rounded-md border border-primary/50 bg-background pl-9 pr-3 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {[
            ['all', `All (${kpis.total_patients ?? 0})`],
            ['dues', `Has Dues (${kpis.patients_with_dues ?? 0})`],
            ['settled', 'Settled'],
          ].map(([key, lbl]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`h-8 px-3 rounded-md text-xs font-semibold border transition-all ${
                statusFilter === key
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background text-muted-foreground border-border hover:bg-muted'
              } ${key === 'dues' && statusFilter !== key ? 'text-rose-600 border-rose-500/30' : ''}`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold cursor-pointer"
        >
          <option value="all">All Genders</option>
          {(data.genders || []).map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>

        <TableExportActions
          title="Patients Registry Directory"
          filterSummary={[
            statusFilter !== 'all' ? `Status: ${statusFilter}` : '',
            genderFilter !== 'all' ? `Gender: ${genderFilter}` : '',
            search ? `Search: "${search}"` : '',
          ].filter(Boolean).join('  |  ')}
          columns={[
            { key: 'patient_code', header: 'Patient ID', kind: 'text', align: 'center' },
            { key: 'full_name', header: 'Patient Name', kind: 'text', align: 'left' },
            { key: 'age', header: 'Age', kind: 'int', align: 'center' },
            { key: 'gender', header: 'Gender', kind: 'text', align: 'center' },
            { key: 'mobile', header: 'Mobile', kind: 'text', align: 'center' },
            { key: 'address', header: 'Address', kind: 'wrap', align: 'left', wide: true },
            { key: 'referred_by', header: 'Referred By', kind: 'text', align: 'left' },
            { key: 'last_visit', header: 'Last Visit', kind: 'date', align: 'center' },
            { key: 'total_billed', header: 'Total Billed', kind: 'currency', align: 'right', sum: true },
            { key: 'outstanding', header: 'Outstanding', kind: 'currency', align: 'right', sum: true },
          ]}
          rows={items.map((p) => ({
            ...p,
            referred_by: p.referred_by_doctor_name || p.referral_source || '',
          }))}
          filenameBase="alfacare_patients_registry"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
              <tr>
                <th className="py-3 px-4 text-left font-bold">PATIENT ID</th>
                <th className="py-3 px-4 text-left font-bold">PATIENT DEMOGRAPHICS</th>
                <th className="py-3 px-4 text-left font-bold">MOBILE CONTACT</th>
                <th className="py-3 px-4 text-left font-bold">REFERRED BY</th>
                <th className="py-3 px-4 text-left font-bold">LAST VISIT</th>
                <th className="py-3 px-4 text-right font-bold">TOTAL BILLED</th>
                <th className="py-3 px-4 text-right font-bold">OUTSTANDING</th>
                <th className="py-3 px-4 text-right font-bold">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {items.map((p) => (
                <tr key={p.id} className="hover:bg-muted/25">
                  <td className="py-3 px-4 font-mono font-bold text-foreground whitespace-nowrap">
                    {p.patient_code}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-foreground">{p.full_name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-[10px] font-semibold">
                        {p.age} Y / {p.gender}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{p.address || '—'}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-foreground whitespace-nowrap">{p.mobile}</td>
                  <td className="py-3 px-4">
                    {p.referred_by_doctor_name ? (
                      <span className="text-primary font-semibold">{p.referred_by_doctor_name}</span>
                    ) : (
                      <span className="text-muted-foreground">{p.referral_source}</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">{p.last_visit}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-foreground">
                    {formatINR(p.total_billed)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    {p.outstanding > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 font-bold text-[11px]">
                        <CircleAlert className="h-3 w-3" />
                        {formatINR(p.outstanding)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">₹0.00</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/patients/${p.id}`)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-accent text-foreground font-semibold text-[11px]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Profile</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/billing/new?patientId=${p.id}`)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-primary/40 bg-primary/5 text-primary hover:bg-primary/15 font-semibold text-[11px]"
                      >
                        <Receipt className="h-3 w-3" />
                        <span>Bill</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPatientModal({ open: true, patient: p, onSuccess: loadPatients })}
                        aria-label="Edit Patient"
                        className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <DeleteButton
                        recordName={p.full_name}
                        recordDetails={`${p.patient_code} • ${p.mobile}`}
                        endpoint={`/patients/${p.id}`}
                        onDeleted={loadPatients}
                        title="Delete patient"
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-muted-foreground">
                    No matching patients found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
