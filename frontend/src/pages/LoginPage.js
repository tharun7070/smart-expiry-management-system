import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const LoginPage = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: '', password: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await login(form.email, form.password);
            toast.success('Welcome back! 👋');
            navigate('/');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Login failed. Check credentials.');
        } finally {
            setLoading(false);
        }
    };

    const quickLogin = (email, password) => {
        setForm({ email, password });
    };

    return (
        <div className="login-page">
            <div className="login-bg" />

            <div className="login-card">
                {/* Logo */}
                <div className="login-logo">
                    <div className="login-logo-icon">🛡️</div>
                    <div>
                        <div className="login-logo-title">ExpiryGuard Pro</div>
                        <div className="login-logo-sub">Smart Expiry Management System</div>
                    </div>
                </div>

                {/* Form */}
                <form className="login-form" onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            className="form-input"
                            placeholder="admin@freshmart.in"
                            value={form.email}
                            onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                            required
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            className="form-input"
                            placeholder="••••••••"
                            value={form.password}
                            onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary btn-lg"
                        disabled={loading}
                        style={{ width: '100%', justifyContent: 'center' }}
                    >
                        {loading ? (
                            <>
                                <div className="spinner spinner-sm" />
                                Signing in...
                            </>
                        ) : (
                            '🔐 Sign In'
                        )}
                    </button>
                </form>

                {/* Demo credentials */}
                <div className="login-demo-creds">
                    <div style={{ marginBottom: '8px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                        🧪 Demo Accounts
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {[
                            { role: 'Admin', email: 'admin@freshmart.in', label: '👑' },
                            { role: 'Manager', email: 'manager@freshmart.in', label: '📊' },
                            { role: 'Staff', email: 'staff@freshmart.in', label: '👤' },
                        ].map(u => (
                            <button
                                key={u.email}
                                onClick={() => quickLogin(u.email, 'password123')}
                                style={{
                                    background: 'none', border: '1px solid var(--bg-border)',
                                    borderRadius: '6px', padding: '6px 10px', cursor: 'pointer',
                                    color: 'var(--text-secondary)', fontSize: '12px',
                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                    transition: 'all 150ms'
                                }}
                                onMouseEnter={e => e.target.style.borderColor = 'var(--brand-primary)'}
                                onMouseLeave={e => e.target.style.borderColor = 'var(--bg-border)'}
                            >
                                <span>{u.label} {u.role}</span>
                                <code>{u.email}</code>
                            </button>
                        ))}
                        <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '4px' }}>
                            Password: <code>password123</code>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
