import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { studentsAPI, programsAPI } from '../utils/api';
import type { StudentFormData, Program } from '../types';
import toast from 'react-hot-toast';
import './StudentFormPage.css';

const INITIAL: StudentFormData = {
  first_name: '', last_name: '', email: '', phone: '',
  date_of_birth: '', gender: undefined, nationality: '',
  program_id: '', enrollment_year: new Date().getFullYear(),
  status: 'Active', gpa: undefined, credits_earned: 0, notes: '',
};

export default function StudentFormPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [form, setForm] = useState<StudentFormData>(INITIAL);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => { programsAPI.list().then(r => setPrograms(r.data)).catch(() => {}); }, []);

  useEffect(() => {
    if (!id) return;
    studentsAPI.getById(id).then(res => {
      const s = res.data;
      setForm({
        first_name: s.first_name, last_name: s.last_name, email: s.email,
        phone: s.phone || '', date_of_birth: s.date_of_birth?.slice(0, 10) || '',
        gender: s.gender, nationality: s.nationality || '',
        program_id: s.program_id || '', enrollment_year: s.enrollment_year,
        status: s.status, gpa: s.gpa, credits_earned: s.credits_earned, notes: s.notes || '',
      });
    }).catch(() => toast.error('Failed to load student'));
  }, [id]);

  const set = (key: keyof StudentFormData, value: any) => {
    setForm(f => ({ ...f, [key]: value }));
    setErrors(e => { const n = { ...e }; delete n[key]; return n; });
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.first_name.trim()) errs.first_name = 'Required';
    if (!form.last_name.trim()) errs.last_name = 'Required';
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Valid email required';
    if (!form.enrollment_year || form.enrollment_year < 1950) errs.enrollment_year = 'Valid year required';
    if (form.gpa !== undefined && form.gpa !== null && (Number(form.gpa) < 0 || Number(form.gpa) > 4.0)) errs.gpa = '0.000–4.000';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const payload: any = { ...form };
      // Clean up empty strings
      Object.keys(payload).forEach(k => { if (payload[k] === '' || payload[k] === undefined) delete payload[k]; });
      if (isEdit) {
        await studentsAPI.update(id!, payload);
        toast.success('Student updated');
      } else {
        await studentsAPI.create(payload);
        toast.success('Student created');
      }
      navigate('/students');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Save failed';
      if (err.response?.data?.field) {
        setErrors({ [err.response.data.field]: msg });
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 800 }}>
      <div className="page-header">
        <div>
          <h1>{isEdit ? 'Edit Student' : 'New Student'}</h1>
          <p>{isEdit ? 'Update student record details' : 'Add a new student to the system'}</p>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate(-1)}>← Back</button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header"><h3>Personal Information</h3></div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className={`form-input ${errors.first_name ? 'error' : ''}`} value={form.first_name} onChange={e => set('first_name', e.target.value)} />
                {errors.first_name && <div className="form-error-text">{errors.first_name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className={`form-input ${errors.last_name ? 'error' : ''}`} value={form.last_name} onChange={e => set('last_name', e.target.value)} />
                {errors.last_name && <div className="form-error-text">{errors.last_name}</div>}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className={`form-input ${errors.email ? 'error' : ''}`} value={form.email} onChange={e => set('email', e.target.value)} />
                {errors.email && <div className="form-error-text">{errors.email}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone || ''} onChange={e => set('phone', e.target.value)} placeholder="+1 234 567 8900" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => set('date_of_birth', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Gender</label>
                <select className="form-select" value={form.gender || ''} onChange={e => set('gender', e.target.value || undefined)}>
                  <option value="">Select...</option>
                  {['Male','Female','Non-binary','Prefer not to say'].map(g => <option key={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Nationality</label>
              <input className="form-input" value={form.nationality || ''} onChange={e => set('nationality', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header"><h3>Academic Information</h3></div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Program</label>
              <select className="form-select" value={form.program_id || ''} onChange={e => set('program_id', e.target.value || undefined)}>
                <option value="">No program assigned</option>
                {programs.map(p => <option key={p.id} value={p.id}>{p.name} ({p.department_code})</option>)}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Enrollment Year</label>
                <input type="number" className={`form-input ${errors.enrollment_year ? 'error' : ''}`}
                  value={form.enrollment_year} min={1950} max={new Date().getFullYear() + 1}
                  onChange={e => set('enrollment_year', parseInt(e.target.value))} />
                {errors.enrollment_year && <div className="form-error-text">{errors.enrollment_year}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => set('status', e.target.value)}>
                  {['Active','Inactive','Graduated','Suspended','Withdrawn','Deferred'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">GPA</label>
                <input type="number" step="0.001" min="0" max="4.0"
                  className={`form-input ${errors.gpa ? 'error' : ''}`}
                  value={form.gpa ?? ''} onChange={e => set('gpa', e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="0.000" />
                {errors.gpa && <div className="form-error-text">{errors.gpa}</div>}
                <div className="form-hint">0.000 to 4.000</div>
              </div>
              <div className="form-group">
                <label className="form-label">Credits Earned</label>
                <input type="number" min="0" className="form-input"
                  value={form.credits_earned || 0} onChange={e => set('credits_earned', parseInt(e.target.value) || 0)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes || ''} onChange={e => set('notes', e.target.value)} rows={3} />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? 'Saving...' : isEdit ? 'Update Student' : 'Create Student'}
          </button>
          <button type="button" className="btn btn-secondary btn-lg" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
