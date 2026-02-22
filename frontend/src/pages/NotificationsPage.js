import React, { useState, useEffect, useCallback } from 'react';
import { notificationAPI } from '../api/endpoints';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { format, parseISO, formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { FiBell, FiBellOff, FiCheckCircle } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

const SEVERITY_ICONS = { expired: '🚨', critical: '⛔', warning: '⚠️', info: 'ℹ️' };

const NotificationsPage = () => {
    const { isManager } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [discounts, setDiscounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);
    const [activeTab, setActiveTab] = useState('notifications');
    const [unreadOnly, setUnreadOnly] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [notifRes, discountRes] = await Promise.all([
                notificationAPI.getAll({ unread_only: unreadOnly }),
                isManager ? notificationAPI.getDiscounts() : Promise.resolve({ data: { data: [] } })
            ]);
            setNotifications(notifRes.data.data);
            setUnreadCount(notifRes.data.unread_count);
            setDiscounts(discountRes.data.data);
        } catch {
            toast.error('Failed to load notifications');
        } finally {
            setLoading(false);
        }
    }, [unreadOnly, isManager]);

    useEffect(() => { loadData(); }, [loadData]);

    const markAllRead = async () => {
        await notificationAPI.markRead('all');
        toast.success('All notifications marked as read');
        loadData();
    };

    const handleDiscount = async (id, action) => {
        try {
            await notificationAPI.applyDiscount(id, action);
            toast.success(action === 'applied' ? '✅ Discount applied!' : '❌ Suggestion rejected');
            loadData();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to update suggestion');
        }
    };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2 className="page-title">
                        <FiBell /> Notifications
                        {unreadCount > 0 && (
                            <span className="sidebar-badge" style={{ fontSize: '14px', padding: '2px 10px', marginLeft: '8px' }}>
                                {unreadCount}
                            </span>
                        )}
                    </h2>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    {unreadCount > 0 && (
                        <button className="btn btn-ghost" onClick={markAllRead}>
                            <FiCheckCircle size={14} /> Mark All Read
                        </button>
                    )}
                    <label className="btn btn-ghost" style={{ cursor: 'pointer', gap: '8px' }}>
                        <input
                            type="checkbox"
                            checked={unreadOnly}
                            onChange={e => setUnreadOnly(e.target.checked)}
                            style={{ accentColor: 'var(--brand-primary)' }}
                        />
                        Unread Only
                    </label>
                </div>
            </div>

            {/* Tabs */}
            {isManager && (
                <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'var(--bg-card)', padding: '4px', borderRadius: '12px', width: 'fit-content', border: '1px solid var(--bg-border)' }}>
                    {[
                        { key: 'notifications', label: `🔔 Alerts (${notifications.length})` },
                        { key: 'discounts', label: `💰 Discount Suggestions (${discounts.length})` }
                    ].map(tab => (
                        <button
                            key={tab.key}
                            className="btn"
                            onClick={() => setActiveTab(tab.key)}
                            style={{
                                padding: '8px 16px', fontSize: '13px',
                                background: activeTab === tab.key ? 'var(--gradient-brand)' : 'transparent',
                                color: activeTab === tab.key ? 'white' : 'var(--text-secondary)',
                                boxShadow: 'none'
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            )}

            {loading ? <LoadingSpinner /> : (
                <>
                    {/* Notifications List */}
                    {activeTab === 'notifications' && (
                        <div>
                            {notifications.length === 0 ? (
                                <div className="card">
                                    <div className="empty-state">
                                        <div className="empty-state-icon"><FiBellOff size={48} /></div>
                                        <div className="empty-state-title">No notifications</div>
                                        <div className="empty-state-desc">You're all caught up! 🎉</div>
                                    </div>
                                </div>
                            ) : (
                                notifications.map(n => (
                                    <div key={n.id} className={`notification-item ${n.is_read ? '' : 'unread'}`}>
                                        <div className="notification-icon">
                                            {SEVERITY_ICONS[n.severity] || '📢'}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <div className="notification-title">{n.title}</div>
                                                {!n.is_read && (
                                                    <span style={{
                                                        width: '8px', height: '8px', borderRadius: '50%',
                                                        background: 'var(--brand-primary)', flexShrink: 0
                                                    }} />
                                                )}
                                            </div>
                                            <div className="notification-message">{n.message}</div>
                                            <div className="notification-time">
                                                {n.created_at ? formatDistanceToNow(parseISO(n.created_at), { addSuffix: true }) : ''}
                                                {n.product_name && <span style={{ marginLeft: '8px' }}>· {n.product_name}</span>}
                                            </div>
                                        </div>
                                        <span className={`badge badge-${n.severity === 'expired' ? 'expired' : n.severity === 'critical' ? 'critical' : n.severity === 'warning' ? 'warning' : 'info'}`}>
                                            {n.severity}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {/* Discount Suggestions */}
                    {activeTab === 'discounts' && isManager && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
                            {discounts.length === 0 ? (
                                <div className="card" style={{ gridColumn: '1/-1' }}>
                                    <div className="empty-state">
                                        <div className="empty-state-icon">💰</div>
                                        <div className="empty-state-title">No pending suggestions</div>
                                        <div className="empty-state-desc">AI will suggest discounts for near-expiry items</div>
                                    </div>
                                </div>
                            ) : (
                                discounts.map(d => (
                                    <div key={d.id} className="discount-card">
                                        <div>
                                            <div className="discount-pct">{d.suggested_discount}%</div>
                                            <div style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center' }}>OFF</div>
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                                                {d.product_name}
                                            </div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                                                {d.reason}
                                            </div>
                                            <div style={{ fontSize: '12px', marginBottom: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                                <span>Qty: <strong style={{ color: 'var(--text-primary)' }}>{d.quantity}</strong></span>
                                                <span>Expires: <strong style={{ color: 'var(--color-warning)' }}>
                                                    {d.days_to_expiry}d ({format(parseISO(d.expiry_date), 'dd MMM')})
                                                </strong></span>
                                            </div>
                                            {d.selling_price && (
                                                <div style={{ fontSize: '12px', marginBottom: '10px' }}>
                                                    <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)' }}>₹{d.selling_price}</span>
                                                    {' → '}
                                                    <strong style={{ color: 'var(--color-safe)', fontSize: '14px' }}>₹{d.discounted_price?.toFixed(2)}</strong>
                                                </div>
                                            )}
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button
                                                    className="btn btn-success btn-sm"
                                                    onClick={() => handleDiscount(d.id, 'applied')}
                                                >
                                                    ✅ Apply
                                                </button>
                                                <button
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() => handleDiscount(d.id, 'rejected')}
                                                >
                                                    ✕ Reject
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default NotificationsPage;
