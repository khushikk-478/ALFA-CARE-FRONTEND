import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, CirclePlus, UserCheck, CreditCard, Users, Stethoscope, LayoutGrid, X } from 'lucide-react';
import api from '../../api/client';
import { useApp } from '../../context/AppContext';

const MODULES = [
  { label: 'Dashboard', path: '/' },
  { label: 'Master — All Masters Directory', path: '/masters' },
  { label: 'Pathology Tests & Packages', path: '/pathology/tests' },
  { label: 'Physiotherapy Therapies & Sessions', path: '/physiotherapy/sessions' },
  { label: 'Panchakarma Treatments, Packages & Schedule', path: '/panchakarma/sessions' },
  { label: 'Panchakarma Master', path: '/panchakarma/master' },
  { label: 'Invoices & Billing History', path: '/billing/invoices' },
  { label: 'Outstanding Balances', path: '/billing/outstanding' },
  { label: 'Business Reports', path: '/reports' },
  { label: 'System & Clinic Settings', path: '/settings' },
];

export default function CommandPaletteModal() {
  const navigate = useNavigate();
  const { commandOpen, setCommandOpen, setPatientModal, openQuickReceivePayment } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ patients: [], doctors: [] });
  const inputRef = useRef(null);

  useEffect(() => {
    if (!commandOpen) return;
    setQuery('');
    setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e) => {
      if (e.key === 'Escape') setCommandOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, setCommandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    let active = true;
    api.get(`/search?q=${encodeURIComponent(query)}`).then((res) => {
      if (active) setResults(res.data);
    }).catch(() => {});
    return () => { active = false; };
  }, [commandOpen, query]);

  if (!commandOpen) return null;

  const qLower = query.trim().toLowerCase();
  const filteredModules = MODULES.filter((m) => !qLower || m.label.toLowerCase().includes(qLower));

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
      <div className="bg-popover text-popover-foreground rounded-xl border border-border shadow-2xl w-full max-w-xl overflow-hidden">
        <div className="flex items-center border-b border-border px-3.5">
          <Search className="mr-2.5 h-4 w-4 shrink-0 opacity-50" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patient, doctor, service, or jump to route..."
            className="flex h-11 w-full bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            aria-label="Close"
            className="p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2 space-y-2 scrollbar-thin">
          {/* Fast Counter Actions */}
          <div>
            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Fast Counter Actions
            </div>
            <button
              type="button"
              onClick={() => { setCommandOpen(false); navigate('/billing/new'); }}
              className="w-full flex items-center rounded-lg px-2.5 py-2 text-xs bg-primary/10 text-primary font-medium hover:bg-primary/15"
            >
              <CirclePlus className="mr-2 h-4 w-4 text-primary" />
              <span>Create New Bill [F2]</span>
            </button>
            <button
              type="button"
              onClick={() => { setCommandOpen(false); setPatientModal({ open: true, patient: null, onSuccess: null }); }}
              className="w-full flex items-center rounded-lg px-2.5 py-2 text-xs hover:bg-muted/70 text-foreground"
            >
              <UserCheck className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Register New Patient [Ctrl+N]</span>
            </button>
            <button
              type="button"
              onClick={() => { setCommandOpen(false); openQuickReceivePayment(); }}
              className="w-full flex items-center rounded-lg px-2.5 py-2 text-xs hover:bg-muted/70 text-foreground"
            >
              <CreditCard className="mr-2 h-4 w-4 text-amber-500" />
              <span>Receive Outstanding Payment [F12]</span>
            </button>
          </div>

          {/* Patients */}
          {results.patients?.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Recent Patients
              </div>
              {results.patients.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { setCommandOpen(false); navigate(`/patients/${p.id}`); }}
                  className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs hover:bg-primary/10 hover:text-primary"
                >
                  <span className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{p.full_name} ({p.mobile})</span>
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">{p.patient_code}</span>
                </button>
              ))}
            </div>
          )}

          {/* Doctors */}
          {results.doctors?.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Doctors
              </div>
              {results.doctors.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => { setCommandOpen(false); navigate('/doctors'); }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-primary/10 hover:text-primary text-left"
                >
                  <Stethoscope className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate">{d.name} — {d.specialization}</span>
                </button>
              ))}
            </div>
          )}

          {/* Modules */}
          {filteredModules.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Modules
              </div>
              {filteredModules.map((m) => (
                <button
                  key={m.path}
                  type="button"
                  onClick={() => { setCommandOpen(false); navigate(m.path); }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-primary/10 hover:text-primary text-left"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
