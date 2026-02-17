import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { studentsAPI, programsAPI } from '../utils/api';
import type { Student, StudentFilters, Program } from '../types';
import toast from 'react-hot-toast';
import './StudentsPage.css';

const STATUS_OPTIONS = ['', 'Active', 'Inactive', 'Graduated', 'Suspended', 'Withdrawn', 'Deferred'] as const;

const statusBadge = (status: string) => {
  const cls: Record<string, string> = {
    Active: 'badge-active', Graduated: 'badge-graduated', Inactive: 'badge-inactive',
    Suspended: 'badge-suspended', Withdrawn: 'badge-withdrawn', Deferred: 'badge-deferred',
  };
  return <span className={`badge ${cls[status] || 'badge-inactive'}`}>{status}</span>;
};

export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<StudentFilters>({
    search: '', status: '', page: 1, limit: 25, sort: 'created_at', dir: 'desc',
  });

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await studentsAPI.list(filters);
      setStudents(data.students);
      setTotal(data.pagination.total);
      setPages(data.pagination.pages);
    } catch { toast.error('Failed to load students'); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);
  useEffect(() => { programsAPI.list().then(r => setPrograms(r.data)).catch(() => {}); }, []);

  const updateFilter = (key: keyof StudentFilters, value: any) =>
    setFilters(f => ({ ...f, [key]: value, page: 1 }));

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    try {
      await studentsAPI.delete(id);
      toast.success('Student deleted');
      fetchStudents();
    } catch { toast.error('Failed to delete'); }
  };

  const toggleSelect = (id: string) =>
    setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const toggleAll = () =>
    setSelected(s => s.size === students.length ? new Set() : new Set(students.map(s => s.id)));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Students</h1>
          <p>{total.toLocaleString()} records total</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/import" className="btn btn-secondary">⬆ Import</Link>
          <Link to="/students/new" className="btn btn-primary">+ New Student</Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="filters-bar">
          <div className="search-wrap">
            <span className="search-icon">⌕</span>
            <input
              type="text" className="form-input search-input" placeholder="Search by name, email, student ID..."
              value={filters.search} onChange={e => updateFilter('search', e.target.value)}
            />
          </div>
          <select className="form-select filter-select" value={filters.status} onChange={e => updateFilter('status', e.target.value)}>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
          </select>
          <select className="form-select filter-select" value={filters.program_id || ''} onChange={e => updateFilter('program_id', e.target.value)}>
            <option value="">All Programs</option>
            {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="form-select filter-select" value={`${filters.sort}-${filters.dir}`}
            onChange={e => { const [s, d] = e.target.value.split('-'); updateFilter('sort', s); setFilters(f => ({ ...f, dir: d as any })); }}>
            <option value="created_at-desc">Newest First</option>
            <option value="created_at-asc">Oldest First</option>
            <option value="last_name-asc">Name A-Z</option>
            <option value="gpa-desc">GPA High-Low</option>
            <option value="enrollment_year-desc">Enrollment Year</option>
          </select>
          <button className="btn btn-ghost btn-sm" onClick={() => setFilters({ search: '', status: '', page: 1, limit: 25, sort: 'created_at', dir: 'desc' })}>
            Clear
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {selected.size > 0 && (
          <div className="bulk-bar">
            <span>{selected.size} selected</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>Deselect all</button>
          </div>
        )}
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input type="checkbox" checked={selected.size === students.length && students.length > 0} onChange={toggleAll} />
                </th>
                <th>Student ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Program</th>
                <th>Year</th>
                <th>GPA</th>
                <th>Status</th>
                <th style={{ width: 100 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9}><div style={{ padding: 40 }}><div className="spinner" /></div></td></tr>
              ) : students.length === 0 ? (
                <tr><td colSpan={9}><div className="empty-state">No students found.<p>Try adjusting your filters.</p></div></td></tr>
              ) : students.map(s => (
                <tr key={s.id} className="clickable" onClick={() => navigate(`/students/${s.id}`)}>
                  <td onClick={e => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggleSelect(s.id)} />
                  </td>
                  <td><span className="mono">{s.student_id}</span></td>
                  <td><span className="student-name">{s.first_name} {s.last_name}</span></td>
                  <td style={{ maxWidth: 200 }}><span className="text-truncate">{s.email}</span></td>
                  <td>
                    {s.program_name
                      ? <><div className="prog-name">{s.program_name}</div><div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{s.department_code}</div></>
                      : <span style={{ color: 'var(--text-muted)' }}>—</span>
                    }
                  </td>
                  <td>{s.enrollment_year}</td>
                  <td>
                    {s.gpa != null
                      ? <span className={`gpa-pill ${Number(s.gpa) >= 3.5 ? 'gpa-high' : Number(s.gpa) >= 2.5 ? 'gpa-mid' : 'gpa-low'}`}>{Number(s.gpa).toFixed(2)}</span>
                      : <span style={{ color: 'var(--text-muted)' }}>—</span>
                    }
                  </td>
                  <td>{statusBadge(s.status)}</td>
                  <td onClick={e => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-icon btn-sm" onClick={() => navigate(`/students/${s.id}/edit`)} title="Edit">✎</button>
                      <button className="btn btn-icon btn-sm" style={{ color: 'var(--danger)' }}
                        onClick={() => handleDelete(s.id, `${s.first_name} ${s.last_name}`)} title="Delete">✕</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              Page {filters.page} of {pages} · {total.toLocaleString()} students
            </span>
            <div className="pagination">
              <button onClick={() => updateFilter('page', (filters.page || 1) - 1)} disabled={(filters.page || 1) <= 1}>‹</button>
              {Array.from({ length: Math.min(pages, 7) }, (_, i) => {
                const p = filters.page || 1;
                const n = pages <= 7 ? i + 1 : Math.max(1, p - 3) + i;
                return n <= pages ? (
                  <button key={n} className={p === n ? 'active' : ''} onClick={() => updateFilter('page', n)}>{n}</button>
                ) : null;
              })}
              <button onClick={() => updateFilter('page', (filters.page || 1) + 1)} disabled={(filters.page || 1) >= pages}>›</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
