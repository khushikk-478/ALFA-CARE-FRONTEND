import React, { useState, useEffect } from 'react';
import { UserPlus, X } from 'lucide-react';
import api from '../../api/client';
import { useApp } from '../../context/AppContext';

const REFERRAL_SOURCES = [
  { value: 'Doctor', label: 'Doctor Referral' },
  { value: 'Walk-in', label: 'Direct Walk-in' },
  { value: 'Existing Patient', label: 'Existing Patient' },
  { value: 'Google', label: 'Google Search' },
  { value: 'Website', label: 'Clinic Website' },
  { value: 'Other', label: 'Other' },
];

export default function PatientModal() {
  const { patientModal, setPatientModal, addToast } = useApp();
  const { open, patient, onSuccess, defaultDepartment } = patientModal;
  const isEdit = Boolean(patient);

  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    whatsapp: '',
    gender: 'Male',
    age: 30,
    email: '',
    address: '',
    department: defaultDepartment || 'Common',
    referral_source: 'Doctor',
    referred_by_doctor_id: '',
    medical_notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    api.get('/doctors').then((res) => {
      const list = res.data.items || [];
      setDoctors(list);
      if (!patient && list.length > 0) {
        setForm((prev) => ({
          ...prev,
          referred_by_doctor_id: prev.referred_by_doctor_id || list[0].id,
        }));
      }
    }).catch(() => {});

    const onKey = (e) => {
      if (e.key === 'Escape') setPatientModal({ open: false, patient: null, onSuccess: null });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, patient, setPatientModal]);

  useEffect(() => {
    if (!open) return;
    if (patient) {
      setForm({
        full_name: patient.full_name || '',
        mobile: patient.mobile || '',
        whatsapp: patient.whatsapp || '',
        gender: patient.gender || 'Male',
        age: patient.age || 30,
        email: patient.email || '',
        address: patient.address || '',
        department: patient.department || 'Common',
        referral_source: patient.referral_source || 'Doctor',
        referred_by_doctor_id: patient.referred_by_doctor_id || doctors[0]?.id || '',
        medical_notes: patient.medical_notes || '',
      });
    } else {
      setForm({
        full_name: '',
        mobile: '',
        whatsapp: '',
        gender: 'Male',
        age: 30,
        email: '',
        address: '',
        department: defaultDepartment || 'Common',
        referral_source: 'Doctor',
        referred_by_doctor_id: doctors[0]?.id || '',
        medical_notes: '',
      });
    }
  }, [open, patient, defaultDepartment]);

  if (!open) return null;

  const close = () => setPatientModal({ open: false, patient: null, onSuccess: null });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      addToast({ title: 'Patient Name is required', type: 'error' });
      return;
    }
    if (!form.mobile.trim()) {
      addToast({ title: 'Mobile Number is required', type: 'error' });
      return;
    }
    const ageNum = Number(form.age);
    if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 120) {
      addToast({ title: 'Valid Age Required', message: 'Please enter an age between 1 and 120 years.', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        age: Math.round(ageNum),
        referred_by_doctor_id: form.referral_source === 'Doctor' ? form.referred_by_doctor_id : null,
      };
      const res = isEdit
        ? await api.put(`/patients/${patient.id}`, payload)
        : await api.post('/patients', payload);
      addToast({
        title: isEdit ? 'Patient Updated' : 'Patient Registered',
        message: `${res.data.full_name} (${res.data.patient_code}) saved.`,
        type: 'success',
      });
      if (onSuccess) onSuccess(res.data);
      close();
    } catch (err) {
      addToast({
        title: 'Save Failed',
        message: err.response?.data?.detail || 'Please check patient fields.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
      <div className="bg-popover text-popover-foreground rounded-xl border border-border shadow-2xl w-full max-w-lg p-6 relative max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-sm opacity-70 hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3 mb-4">
          <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">
              {isEdit ? 'Edit Patient Record' : 'Register New Patient'}
            </h2>
            <p className="text-xs text-muted-foreground">
              Enter demographic and referral details for the patient file.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Patient Full Name *</label>
            <input
              type="text"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="e.g. Ramesh Kumar Verma"
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Number *</label>
              <input
                type="text"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="e.g. 98101 55443"
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="Same as mobile or other"
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Gender</label>
              <div className="flex gap-1.5">
                {['Male', 'Female', 'Other'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setForm({ ...form, gender: g })}
                    className={`flex-1 py-1.5 rounded-md border text-xs font-semibold transition-all ${
                      form.gender === g
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Age (Years)</label>
              <input
                type="number"
                min={1}
                max={120}
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Primary Department</label>
              <select
                value={form.department || 'Common'}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium"
              >
                <option value="Common">Common / Multi-Department</option>
                <option value="Physiotherapy">Physiotherapy</option>
                <option value="Panchakarma">Panchakarma</option>
                <option value="Pathology">Pathology</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email Address (Optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="reports@patient.com"
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Residential Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="e.g. Flat 302, Green Park, New Delhi"
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Referral Source</label>
              <select
                value={form.referral_source}
                onChange={(e) => setForm({ ...form, referral_source: e.target.value })}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium"
              >
                {REFERRAL_SOURCES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Referred By Doctor</label>
              <select
                value={form.referred_by_doctor_id || ''}
                disabled={form.referral_source !== 'Doctor'}
                onChange={(e) => setForm({ ...form, referred_by_doctor_id: e.target.value })}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium disabled:opacity-50"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.specialization})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Medical History / Clinical Notes</label>
            <input
              type="text"
              value={form.medical_notes}
              onChange={(e) => setForm({ ...form, medical_notes: e.target.value })}
              placeholder="e.g. Known hypertensive, diabetic, bilateral knee pain"
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={close}
              className="inline-flex items-center justify-center border border-input bg-background shadow-sm hover:bg-accent h-8 rounded-md px-3 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center bg-primary text-primary-foreground shadow hover:bg-primary/90 h-8 rounded-md px-4 text-xs font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Register Patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
