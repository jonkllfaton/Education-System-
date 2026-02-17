import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './LoginPage.css';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: 'admin' | 'staff') => {
    setEmail(role === 'admin' ? 'admin@university.edu' : 'staff@university.edu');
    setPassword(role === 'admin' ? 'admin123' : 'staff123');
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-brand">
          <div className="login-logo">EDU</div>
          <h1>EduSystem</h1>
          <p>Student Records Management Platform</p>
        </div>
        <div className="login-features">
          {['1,500+ student records', 'Data validation & deduplication', 'Role-based access control', 'Audit trail & compliance'].map(f => (
            <div key={f} className="feature-item">
              <span className="feature-check">✓</span>
              <span>{f}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <h2>Sign In</h2>
          <p>Access the student management system</p>

          {error && <div className="alert alert-error" style={{ marginTop: 16 }}>{error}</div>}

          <form onSubmit={handleSubmit} style={{ marginTop: 24 }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@university.edu" required autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input type="password" className="form-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="demo-accounts">
            <p>Demo accounts:</p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => fillDemo('admin')}>Admin</button>
              <button className="btn btn-ghost btn-sm" onClick={() => fillDemo('staff')}>Staff</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
