import React, { useState, useEffect } from 'react';
import { storeAPI, authAPI } from '../api/endpoints';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import { FiSettings, FiSave } from 'react-icons/fi';

const SettingsPage = () => {
    const { user, updateUser, isAdmin } = useAuth();
    const [_store, setStore] = useState(null); // eslint-disable-line no-unused-vars
    const [profileForm, setProfileForm] = useState({ name: user?.name || '', phone: user?.phone || '', language: user?.language || 'en' });
    const [storeForm, setStoreForm] = useState({ name: '', address: '', city: '', phone: '', email: '' });
    const [activeTab, setActiveTab] = useState('profile');

    useEffect(() => {
        if (isAdmin) {
            storeAPI.getMyStore().then(res => {
                const s = res.data.data;
                setStore(s);
                setStoreForm({ name: s.name, address: s.address || '', city: s.city || '', phone: s.phone || '', email: s.email || '' });
            }).catch(() => { });
        }
    }, [isAdmin]);

    const saveProfile = async (e) => {
        e.preventDefault();
        try {
            const res = await authAPI.updateProfile(profileForm);
            updateUser(res.data.data);
            toast.success('✅ Profile updated!');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to update profile');
        }
    };

    const saveStore = async (e) => {
        e.preventDefault();
        try {
            await storeAPI.updateStore(storeForm);
            toast.success('✅ Store settings saved!');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to update store');
        }
    };

    const tabs = [
        { key: 'profile', label: '👤 My Profile' },
        ...(isAdmin ? [{ key: 'store', label: '🏪 Store Settings' }] : []),
        { key: 'notifications', label: '🔔 Notifications' },
    ];

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2 className="page-title"><FiSettings /> Settings</h2>
                    <p className="page-subtitle">Manage your profile and system preferences</p>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '20px' }}>
                {/* Tabs sidebar */}
                <div style={{ width: '200px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {tabs.map(tab => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            style={{
                                padding: '10px 14px', borderRadius: '8px', border: 'none',
                                background: activeTab === tab.key ? 'rgba(99,102,241,0.15)' : 'transparent',
                                color: activeTab === tab.key ? 'var(--brand-primary)' : 'var(--text-secondary)',
                                fontWeight: activeTab === tab.key ? 600 : 500,
                                fontSize: '13px', cursor: 'pointer', textAlign: 'left',
                                borderLeft: activeTab === tab.key ? '3px solid var(--brand-primary)' : '3px solid transparent',
                                fontFamily: 'inherit'
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content panels */}
                <div style={{ flex: 1 }}>
                    {activeTab === 'profile' && (
                        <div className="card">
                            <div className="card-header">
                                <div className="card-title">👤 Profile Settings</div>
                            </div>
                            <form onSubmit={saveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '480px' }}>
                                <div className="form-group">
                                    <label className="form-label">Display Name</label>
                                    <input type="text" className="form-input" value={profileForm.name}
                                        onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Email</label>
                                    <input type="email" className="form-input" value={user?.email} disabled
                                        style={{ opacity: 0.6 }} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Phone</label>
                                    <input type="tel" className="form-input" value={profileForm.phone}
                                        onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                                        placeholder="+91 98765 43210" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Language</label>
                                    <select className="form-select" value={profileForm.language}
                                        onChange={e => setProfileForm(p => ({ ...p, language: e.target.value }))}>
                                        <option value="en">🇬🇧 English</option>
                                        <option value="hi">🇮🇳 हिंदी</option>
                                        <option value="ta">🇮🇳 தமிழ்</option>
                                        <option value="te">🇮🇳 తెలుగు</option>
                                        <option value="kn">🇮🇳 ಕನ್ನಡ</option>
                                    </select>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: 'var(--bg-surface)', borderRadius: '10px', border: '1px solid var(--bg-border)' }}>
                                    <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--gradient-brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', fontWeight: 800, color: 'white' }}>
                                        {user?.name?.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{user?.name}</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                            {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)} · {user?.store_name}
                                        </div>
                                    </div>
                                </div>
                                <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                                    <FiSave size={14} /> Save Profile
                                </button>
                            </form>
                        </div>
                    )}

                    {activeTab === 'store' && isAdmin && (
                        <div className="card">
                            <div className="card-header">
                                <div className="card-title">🏪 Store Settings</div>
                            </div>
                            <form onSubmit={saveStore} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '480px' }}>
                                {[
                                    { label: 'Store Name', key: 'name' },
                                    { label: 'Address', key: 'address' },
                                    { label: 'City', key: 'city' },
                                    { label: 'Phone', key: 'phone' },
                                    { label: 'Email', key: 'email', type: 'email' },
                                ].map(f => (
                                    <div key={f.key} className="form-group">
                                        <label className="form-label">{f.label}</label>
                                        <input type={f.type || 'text'} className="form-input"
                                            value={storeForm[f.key]}
                                            onChange={e => setStoreForm(p => ({ ...p, [f.key]: e.target.value }))} />
                                    </div>
                                ))}
                                <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                                    <FiSave size={14} /> Save Store Settings
                                </button>
                            </form>
                        </div>
                    )}

                    {activeTab === 'notifications' && (
                        <div className="card">
                            <div className="card-header">
                                <div className="card-title">🔔 Notification Preferences</div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {[
                                    { label: 'Email Notifications', desc: 'Receive expiry alerts via email', key: 'email' },
                                    { label: 'In-App Notifications', desc: 'Show alerts in the dashboard', key: 'in_app' },
                                    { label: 'Push Notifications', desc: 'Browser push notifications', key: 'push' },
                                ].map(pref => (
                                    <div key={pref.key} style={{
                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                        padding: '14px', background: 'var(--bg-surface)', borderRadius: '10px',
                                        border: '1px solid var(--bg-border)'
                                    }}>
                                        <div>
                                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '14px' }}>{pref.label}</div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{pref.desc}</div>
                                        </div>
                                        <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                                            <input type="checkbox" defaultChecked
                                                style={{ accentColor: 'var(--brand-primary)', width: '18px', height: '18px' }} />
                                        </label>
                                    </div>
                                ))}
                                <div style={{ padding: '12px', background: 'rgba(99,102,241,0.1)', borderRadius: '10px', border: '1px solid rgba(99,102,241,0.2)', fontSize: '13px', color: 'var(--text-secondary)' }}>
                                    💡 Configure SMTP settings in server environment to enable email notifications
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;
