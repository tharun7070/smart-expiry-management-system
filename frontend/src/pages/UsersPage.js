import React, { useState, useEffect, useCallback } from 'react';
import { userAPI } from '../api/endpoints';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import toast from 'react-hot-toast';
import { FiPlus, FiUsers } from 'react-icons/fi';
import { format, parseISO } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';

const ROLE_COLORS = { admin: '#6366f1', manager: '#f59e0b', staff: '#22c55e' };

const UsersPage = () => {
    const { isAdmin } = useAuth();
    const [users, setUsers] = useState([]);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('users');
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({ name: '', email: '', password: '', role: 'staff', phone: '' });

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [userRes, logRes] = await Promise.all([
                userAPI.getAll(),
                userAPI.getAuditLogs({ limit: 50 })
            ]);
            setUsers(userRes.data.data);
            setLogs(logRes.data.data);
        } catch {
            toast.error('Failed to load users');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await userAPI.create(form);
            toast.success('✅ User created!');
            setShowModal(false);
            setForm({ name: '', email: '', password: '', role: 'staff', phone: '' });
            load();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to create user');
        }
    };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2 className="page-title"><FiUsers /> User Management</h2>
                    <p className="page-subtitle">{users.length} team members</p>
                </div>
                {isAdmin && (
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        <FiPlus size={14} /> Add User
                    </button>
                )}
            </div>

            <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'var(--bg-card)', padding: '4px', borderRadius: '12px', width: 'fit-content', border: '1px solid var(--bg-border)' }}>
                {[
                    { key: 'users', label: `👥 Team (${users.length})` },
                    { key: 'audit', label: `📋 Audit Logs` }
                ].map(tab => (
                    <button
                        key={tab.key}
                        className="btn"
                        onClick={() => setActiveTab(tab.key)}
                        style={{
                            padding: '8px 16px', fontSize: '13px', boxShadow: 'none',
                            background: activeTab === tab.key ? 'var(--gradient-brand)' : 'transparent',
                            color: activeTab === tab.key ? 'white' : 'var(--text-secondary)',
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {loading ? <LoadingSpinner /> : (
                <>
                    {activeTab === 'users' && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                            {users.map(u => (
                                <div key={u.id} className="card" style={{ padding: '20px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                        <div style={{
                                            width: '48px', height: '48px', borderRadius: '12px',
                                            background: `${ROLE_COLORS[u.role]}22`,
                                            border: `2px solid ${ROLE_COLORS[u.role]}44`,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontSize: '18px', fontWeight: 800, color: ROLE_COLORS[u.role], flexShrink: 0
                                        }}>
                                            {u.name?.charAt(0).toUpperCase()}
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>{u.name}</div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
                                        <span className="badge" style={{
                                            background: `${ROLE_COLORS[u.role]}22`,
                                            color: ROLE_COLORS[u.role],
                                            border: `1px solid ${ROLE_COLORS[u.role]}44`,
                                        }}>
                                            {u.role === 'admin' ? '👑' : u.role === 'manager' ? '📊' : '👤'} {u.role}
                                        </span>
                                        <span className={`badge ${u.is_active ? 'badge-active' : 'badge-disposed'}`}>
                                            {u.is_active ? '● Active' : '● Inactive'}
                                        </span>
                                        {u.last_login && (
                                            <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                                                Last seen: {format(parseISO(u.last_login), 'dd MMM')}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'audit' && (
                        <div className="card" style={{ padding: 0 }}>
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Action</th>
                                            <th>Entity</th>
                                            <th>User</th>
                                            <th>Details</th>
                                            <th>Time</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map(log => (
                                            <tr key={log.id}>
                                                <td>
                                                    <code style={{ fontSize: '12px', color: 'var(--brand-primary)', background: 'rgba(99,102,241,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                                                        {log.action}
                                                    </code>
                                                </td>
                                                <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{log.entity_type || '—'}</td>
                                                <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                                    {log.user_name || log.user_email || 'System'}
                                                </td>
                                                <td>
                                                    {log.new_data && (
                                                        <code style={{ fontSize: '11px', color: 'var(--text-muted)', maxWidth: '200px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                            {typeof log.new_data === 'object' ? JSON.stringify(log.new_data) : log.new_data}
                                                        </code>
                                                    )}
                                                </td>
                                                <td style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                                    {log.created_at ? format(parseISO(log.created_at), 'dd MMM, HH:mm') : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </>
            )}

            {showModal && isAdmin && (
                <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
                    <div className="modal" style={{ maxWidth: '440px' }}>
                        <div className="modal-header">
                            <h2 className="modal-title">👤 Add Team Member</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
                        </div>
                        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {[
                                { label: 'Full Name', key: 'name', type: 'text', req: true },
                                { label: 'Email', key: 'email', type: 'email', req: true },
                                { label: 'Password', key: 'password', type: 'password', req: true },
                                { label: 'Phone', key: 'phone', type: 'tel', req: false },
                            ].map(f => (
                                <div key={f.key} className="form-group">
                                    <label className={`form-label ${f.req ? 'required' : ''}`}>{f.label}</label>
                                    <input type={f.type} className="form-input" required={f.req}
                                        value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
                                </div>
                            ))}
                            <div className="form-group">
                                <label className="form-label required">Role</label>
                                <select className="form-select" value={form.role}
                                    onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                                    <option value="staff">👤 Staff</option>
                                    <option value="manager">📊 Manager</option>
                                    <option value="admin">👑 Admin</option>
                                </select>
                            </div>
                            <div className="modal-footer" style={{ marginTop: 0, padding: 0, border: 'none' }}>
                                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">✅ Create User</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UsersPage;
