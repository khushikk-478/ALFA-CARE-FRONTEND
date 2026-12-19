import React, { useState, useEffect } from 'react';
import { Stethoscope, X } from 'lucide-react';
import api from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function DoctorModal() {
  const { doctorModal, setDoctorModal, addToast } = useApp();
  const { open, doctor, onSuccess } = doctorModal;
  const isEdit = Boolean(doctor);

  const [form, setForm] = useState({
    name: '',
    specialization: '',
    reg_no: '',
    clinic_affiliation: '',
    phone: '',
    email: '',
    commission_rate: 15,
    referral_notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (doctor) {
      setForm({
        name: doctor.name || '',
        specialization: doctor.specialization || '',
        reg_no: doctor.reg_no || '',
        clinic_affiliation: doctor.clinic_affiliation || '',
        phone: doctor.phone || '',
        email: doctor.email || '',
        commission_rate: doctor.commission_rate ?? 15,
        referral_notes: doctor.referral_notes || '',
      });
    } else {
      setForm({
        name: '',
        specialization: '',
        reg_no: '',
        clinic_affiliation: '',
        phone: '',
        email: '',
        commission_rate: 15,
        referral_notes: '',
      });
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setDoctorModal({ open: false, doctor: null, onSuccess: null });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, doctor, setDoctorModal]);

  if (!open) return null;

  const close = () => setDoctorModal({ open: false, doctor: null, onSuccess: null });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast({ title: 'Doctor Name is required', type: 'error' });
      return;
    }
    if (!form.specialization.trim()) {
      addToast({ title: 'Specialization is required', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        commission_rate: Math.min(100, Math.max(0, Number(form.commission_rate) || 0)),
      };
      const res = isEdit
        ? await api.put(`/doctors/${doctor.id}`, payload)
        : await api.post('/doctors', payload);
      addToast({
        title: isEdit ? 'Doctor Profile Updated' : 'Doctor Added',
        message: `${res.data.name} saved to directory.`,
        type: 'success',
      });
      if (onSuccess) onSuccess(res.data);
      close();
    } catch (err) {
      addToast({
        title: 'Save Failed',
        message: err.response?.data?.detail || 'Please check doctor details.',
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
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">
              {isEdit ? 'Edit Doctor Profile' : 'Add Referring Doctor'}
            </h2>
            <p className="text-xs text-muted-foreground">
              Maintain consulting doctors for referral tracking and commissions.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Doctor Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Dr. Rajesh Sharma"
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Specialization *</label>
              <input
                type="text"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                placeholder="e.g. Orthopedics, MD"
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Medical Reg No.</label>
              <input
                type="text"
                value={form.reg_no}
                onChange={(e) => setForm({ ...form, reg_no: e.target.value })}
                placeholder="e.g. DMC/R/14290"
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Clinic / Hospital Affiliation</label>
            <input
              type="text"
              value={form.clinic_affiliation}
              onChange={(e) => setForm({ ...form, clinic_affiliation: e.target.value })}
              placeholder="e.g. Sharma Ortho Clinic, Green Park"
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="98101 23456"
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="doctor@clinic.com"
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Referral Commission (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={form.commission_rate}
                onChange={(e) => setForm({ ...form, commission_rate: e.target.value })}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Referral Notes</label>
              <input
                type="text"
                value={form.referral_notes}
                onChange={(e) => setForm({ ...form, referral_notes: e.target.value })}
                placeholder="Special consultation hours, terms"
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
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
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save Doctor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
