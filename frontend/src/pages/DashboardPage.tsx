import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { studentsAPI } from '../utils/api';
import type { DashboardStats } from '../types';
import './DashboardPage.css';

const StatCard = ({ label, value, sub, icon, color }: { label: string; value: string | number; sub?: string; icon: string; color: string }) => (
  <div className="stat-card">
    <div className="stat-icon" style={{ background: color + '18', color }}>{icon}</div>
    <div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  </div>
);

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentsAPI.stats()
      .then(res => setStats(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;
  if (!stats) return <div className="page-loading">Failed to load dashboard</div>;

  const o = stats.overview;
  const activeRate = o.total_students > 0
    ? ((Number(o.active) / Number(o.total_students)) * 100).toFixed(1)
    : '0';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Overview of student records and system activity</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/students/new" className="btn btn-primary">+ Add Student</Link>
          <Link to="/import" className="btn btn-secondary">⬆ Import Records</Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Students" value={Number(o.total_students).toLocaleString()} sub={`${activeRate}% active`} icon="🎓" color="#1a6b5a" />
        <StatCard label="Active" value={Number(o.active).toLocaleString()} sub="Currently enrolled" icon="✓" color="#276749" />
        <StatCard label="Graduated" value={Number(o.graduated).toLocaleString()} sub="Completed programs" icon="🏆" color="#2b6cb0" />
        <StatCard label="Avg GPA" value={o.avg_gpa ? Number(o.avg_gpa).toFixed(2) : '—'} sub="Across all programs" icon="★" color="#b7791f" />
      </div>

      <div className="dashboard-grid">
        {/* Department breakdown */}
        <div className="card">
          <div className="card-header">
            <h3>Active Students by Department</h3>
            <Link to="/departments" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          <div className="card-body" style={{ padding: '16px 24px' }}>
            {stats.byDepartment.map((d, i) => {
              const max = Math.max(...stats.byDepartment.map(x => Number(x.count)));
              const pct = max > 0 ? (Number(d.count) / max) * 100 : 0;
              return (
                <div key={d.code} className="dept-row">
                  <span className="dept-code tag">{d.code}</span>
                  <div className="dept-bar-wrap">
                    <div className="dept-bar" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="dept-count">{Number(d.count).toLocaleString()}</span>
                </div>
              );
            })}
            {stats.byDepartment.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No data</p>}
          </div>
        </div>

        {/* Enrollment by year */}
        <div className="card">
          <div className="card-header">
            <h3>Enrollment by Year</h3>
          </div>
          <div className="card-body" style={{ padding: '16px 24px' }}>
            {stats.byEnrollmentYear.map((y) => {
              const max = Math.max(...stats.byEnrollmentYear.map(x => Number(x.count)));
              const pct = max > 0 ? (Number(y.count) / max) * 100 : 0;
              return (
                <div key={y.enrollment_year} className="dept-row">
                  <span className="dept-code tag">{y.enrollment_year}</span>
                  <div className="dept-bar-wrap">
                    <div className="dept-bar" style={{ width: `${pct}%`, background: 'var(--accent-2)' }} />
                  </div>
                  <span className="dept-count">{Number(y.count).toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Status breakdown */}
        <div className="card">
          <div className="card-header"><h3>Status Overview</h3></div>
          <div className="card-body">
            {[
              { key: 'active', label: 'Active', cls: 'badge-active' },
              { key: 'graduated', label: 'Graduated', cls: 'badge-graduated' },
              { key: 'inactive', label: 'Inactive', cls: 'badge-inactive' },
              { key: 'suspended', label: 'Suspended', cls: 'badge-suspended' },
            ].map(({ key, label, cls }) => (
              <div key={key} className="status-row">
                <span className={`badge ${cls}`}>{label}</span>
                <span className="status-count">{Number((o as any)[key] || 0).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent activity */}
        <div className="card">
          <div className="card-header">
            <h3>Recent Activity</h3>
            <Link to="/audit" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {stats.recentActivity.map((a, i) => (
              <div key={i} className="activity-row">
                <span className="activity-action">{a.action}</span>
                <span className="activity-entity">{a.entity_type}</span>
                <span className="activity-time">{new Date(a.created_at).toLocaleTimeString()}</span>
              </div>
            ))}
            {stats.recentActivity.length === 0 && <p style={{ padding: 24, color: 'var(--text-muted)', fontSize: '0.875rem' }}>No recent activity</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
