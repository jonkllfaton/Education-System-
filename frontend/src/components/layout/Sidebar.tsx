import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Sidebar.css';

const NavItem = ({ to, icon, label, end }: { to: string; icon: string; label: string; end?: boolean }) => (
  <NavLink to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
    <span className="nav-icon">{icon}</span>
    <span className="nav-label">{label}</span>
  </NavLink>
);

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark">EDU</div>
        <div>
          <div className="brand-title">EduSystem</div>
          <div className="brand-sub">Student Records</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Main</div>
        <NavItem to="/" end icon="▦" label="Dashboard" />
        <NavItem to="/students" icon="🎓" label="Students" />
        <NavItem to="/programs" icon="📋" label="Programs" />
        <NavItem to="/departments" icon="🏛" label="Departments" />

        {(user?.role === 'admin' || user?.role === 'staff') && (
          <>
            <div className="nav-section-label" style={{ marginTop: 16 }}>Data</div>
            <NavItem to="/import" icon="⬆" label="Bulk Import" />
          </>
        )}

        {user?.role === 'admin' && (
          <>
            <div className="nav-section-label" style={{ marginTop: 16 }}>Admin</div>
            <NavItem to="/audit" icon="🔍" label="Audit Log" />
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{user?.name?.charAt(0)}</div>
          <div className="user-details">
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{user?.role}</div>
          </div>
        </div>
        <button className="logout-btn" onClick={handleLogout} title="Sign out">⎋</button>
      </div>
    </aside>
  );
}
