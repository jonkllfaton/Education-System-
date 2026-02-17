import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { studentsAPI, departmentsAPI, programsAPI, auditAPI } from '../utils/api';
import type { Department, Program } from '../types';

// ---- Student Detail ----
export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    studentsAPI.getById(id).then(r => setStudent(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;
  if (!student) return <div className="page-loading">Student not found. <Link to="/students">Back</Link></div>;

  const statusCls: Record<string, string> = { Active: 'badge-active', Graduated: 'badge-graduated', Inactive: 'badge-inactive', Suspended: 'badge-suspended', Withdrawn: 'badge-withdrawn' };

  return (
    <div style={{ maxWidth: 900 }}>
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span className="mono">{student.student_id}</span>
            <span className={`badge ${statusCls[student.status] || 'badge-inactive'}`}>{student.status}</span>
          </div>
          <h1>{student.first_name} {student.last_name}</h1>
          <p>{student.email}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>← Back</button>
          <Link to={`/students/${id}/edit`} className="btn btn-primary">Edit</Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header"><h3>Personal Details</h3></div>
          <div className="card-body">
            {[
              ['Full Name', `${student.first_name} ${student.last_name}`],
              ['Email', student.email],
              ['Phone', student.phone || '—'],
              ['Date of Birth', student.date_of_birth?.slice(0,10) || '—'],
              ['Gender', student.gender || '—'],
              ['Nationality', student.nationality || '—'],
            ].map(([l, v]) => (
              <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>{l}</span>
                <span style={{ fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3>Academic Details</h3></div>
          <div className="card-body">
            {[
              ['Program', student.program_name || '—'],
              ['Department', student.department_name || '—'],
              ['Degree', student.degree_type || '—'],
              ['Enrollment Year', student.enrollment_year],
              ['GPA', student.gpa ? Number(student.gpa).toFixed(3) : '—'],
              ['Credits Earned', student.credits_earned],
            ].map(([l, v]) => (
              <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>{l}</span>
                <span style={{ fontWeight: 500 }}>{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {student.enrollments?.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-header"><h3>Course Enrollments ({student.enrollments.length})</h3></div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Course Code</th><th>Title</th><th>Credits</th><th>Semester</th><th>Grade</th><th>Status</th></tr></thead>
              <tbody>
                {student.enrollments.map((e: any) => (
                  <tr key={e.id}>
                    <td><span className="mono">{e.course_code}</span></td>
                    <td>{e.course_title}</td>
                    <td>{e.credits}</td>
                    <td>{e.semester}</td>
                    <td><strong>{e.grade || '—'}</strong></td>
                    <td><span className={`badge ${e.status === 'Completed' ? 'badge-graduated' : 'badge-active'}`}>{e.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Departments ----
export function DepartmentsPage() {
  const [depts, setDepts] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { departmentsAPI.list().then(r => setDepts(r.data)).finally(() => setLoading(false)); }, []);

  return (
    <div>
      <div className="page-header"><h1>Departments</h1></div>
      {loading ? <div className="page-loading"><div className="spinner" /></div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
          {depts.map(d => (
            <div key={d.id} className="card">
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <span className="tag">{d.code}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{Number(d.active_students || 0).toLocaleString()} active</span>
                </div>
                <h3 style={{ marginBottom: 6, fontFamily: 'var(--font-display)' }}>{d.name}</h3>
                {d.head_name && <p style={{ fontSize: '0.8rem' }}>Head: {d.head_name}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Programs ----
export function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { programsAPI.list().then(r => setPrograms(r.data)).finally(() => setLoading(false)); }, []);

  const degreeColors: Record<string, string> = { Bachelor: 'badge-active', Master: 'badge-graduated', PhD: 'badge-admin', Diploma: 'badge-staff', Certificate: 'badge-inactive' };

  return (
    <div>
      <div className="page-header"><h1>Programs</h1></div>
      {loading ? <div className="page-loading"><div className="spinner" /></div> : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Code</th><th>Program</th><th>Department</th><th>Type</th><th>Duration</th><th>Students</th></tr></thead>
              <tbody>
                {programs.map(p => (
                  <tr key={p.id}>
                    <td><span className="mono">{p.code}</span></td>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.name}</td>
                    <td>{p.department_name} <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>({p.department_code})</span></td>
                    <td><span className={`badge ${degreeColors[p.degree_type] || 'badge-neutral'}`}>{p.degree_type}</span></td>
                    <td>{p.duration_years}y</td>
                    <td><span className="mono">{Number(p.total_students || 0).toLocaleString()}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Audit Log ----
export function AuditPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { auditAPI.getLogs({ limit: 100 }).then(r => setLogs(r.data)).finally(() => setLoading(false)); }, []);

  const actionColor: Record<string, string> = { CREATE: 'badge-active', UPDATE: 'badge-staff', DELETE: 'badge-suspended', IMPORT: 'badge-graduated', LOGIN: 'badge-inactive' };

  return (
    <div>
      <div className="page-header"><h1>Audit Log</h1><p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Complete history of all system actions</p></div>
      {loading ? <div className="page-loading"><div className="spinner" /></div> : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Entity</th><th>Entity ID</th><th>IP</th></tr></thead>
              <tbody>
                {logs.map(l => (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>{new Date(l.created_at).toLocaleString()}</td>
                    <td>{l.user_name || '—'}<br /><span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{l.user_email}</span></td>
                    <td><span className={`badge ${actionColor[l.action] || 'badge-inactive'}`}>{l.action}</span></td>
                    <td>{l.entity_type}</td>
                    <td><span className="mono" style={{ fontSize: '0.72rem' }}>{l.entity_id?.slice(0, 16) || '—'}</span></td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{l.ip_address || '—'}</td>
                  </tr>
                ))}
                {logs.length === 0 && <tr><td colSpan={6}><div className="empty-state">No audit records yet</div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
