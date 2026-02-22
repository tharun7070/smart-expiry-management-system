import React, { useState, useEffect, useCallback } from 'react';
import { dashboardAPI } from '../api/endpoints';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';

const RISK_LABELS = { EXPIRED: '🚨', CRITICAL: '⛔', HIGH: '🟠', MEDIUM: '🟡', LOW: '🟢' };
const RISK_COLORS = {
    EXPIRED: { bg: 'rgba(239,68,68,0.15)', text: '#ef4444', border: 'rgba(239,68,68,0.3)' },
    CRITICAL: { bg: 'rgba(249,115,22,0.15)', text: '#f97316', border: 'rgba(249,115,22,0.3)' },
    HIGH: { bg: 'rgba(245,158,11,0.15)', text: '#f59e0b', border: 'rgba(245,158,11,0.3)' },
    MEDIUM: { bg: 'rgba(34,197,94,0.1)', text: '#22c55e', border: 'rgba(34,197,94,0.2)' },
    LOW: { bg: 'rgba(59,130,246,0.1)', text: '#3b82f6', border: 'rgba(59,130,246,0.2)' }
};

const RiskBoardPage = () => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterLevel, setFilterLevel] = useState('ALL');

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await dashboardAPI.getRiskBoard();
            setItems(res.data.data);
        } catch {
            toast.error('Failed to load risk board');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const filtered = filterLevel === 'ALL' ? items : items.filter(i => i.risk_level === filterLevel);

    const counts = items.reduce((acc, i) => {
        acc[i.risk_level] = (acc[i.risk_level] || 0) + 1;
        return acc;
    }, {});

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2 className="page-title">🛡️ Risk Priority Board</h2>
                    <p className="page-subtitle">AI-powered staff action queue — sorted by urgency</p>
                </div>
            </div>

            {/* Summary chips */}
            <div className="filters-bar">
                <button
                    className={`filter-chip ${filterLevel === 'ALL' ? 'active' : ''}`}
                    onClick={() => setFilterLevel('ALL')}
                >
                    All ({items.length})
                </button>
                {['EXPIRED', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(level => (
                    counts[level] ? (
                        <button
                            key={level}
                            className={`filter-chip ${filterLevel === level ? 'active' : ''}`}
                            style={filterLevel === level ? {} : { borderColor: RISK_COLORS[level]?.border, color: RISK_COLORS[level]?.text }}
                            onClick={() => setFilterLevel(filterLevel === level ? 'ALL' : level)}
                        >
                            {RISK_LABELS[level]} {level} ({counts[level]})
                        </button>
                    ) : null
                ))}
            </div>

            {loading ? <LoadingSpinner /> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {filtered.length === 0 ? (
                        <div className="card">
                            <div className="empty-state">
                                <div className="empty-state-icon">✅</div>
                                <div className="empty-state-title">No items at risk!</div>
                                <div className="empty-state-desc">All inventory is in good condition</div>
                            </div>
                        </div>
                    ) : (
                        filtered.map((item, i) => {
                            const colors = RISK_COLORS[item.risk_level] || RISK_COLORS.LOW;
                            return (
                                <div
                                    key={item.id}
                                    className="card"
                                    style={{
                                        borderColor: colors.border,
                                        background: `linear-gradient(90deg, ${colors.bg}, var(--bg-card))`,
                                        padding: '16px 20px'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                        {/* Priority number */}
                                        <div style={{
                                            width: '36px', height: '36px', borderRadius: '8px',
                                            background: colors.bg, border: `1px solid ${colors.border}`,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontWeight: 800, fontSize: '14px', color: colors.text, flexShrink: 0
                                        }}>
                                            #{i + 1}
                                        </div>

                                        {/* Risk Score */}
                                        <div style={{
                                            width: '48px', height: '48px', borderRadius: '10px',
                                            background: colors.bg, border: `2px solid ${colors.border}`,
                                            display: 'flex', flexDirection: 'column', alignItems: 'center',
                                            justifyContent: 'center', flexShrink: 0
                                        }}>
                                            <div style={{ fontSize: '16px', fontWeight: 900, color: colors.text, lineHeight: 1 }}>
                                                {item.risk_score}
                                            </div>
                                            <div style={{ fontSize: '9px', color: colors.text, opacity: 0.7 }}>RISK</div>
                                        </div>

                                        {/* Product Info */}
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                    {item.product_name}
                                                </span>
                                                <span className={`badge badge-${item.risk_level === 'EXPIRED' ? 'expired' : item.risk_level === 'CRITICAL' ? 'critical' : item.risk_level === 'HIGH' ? 'warning' : 'safe'}`}>
                                                    {RISK_LABELS[item.risk_level]} {item.risk_level}
                                                </span>
                                            </div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                                Batch: <code style={{ color: 'var(--text-secondary)' }}>{item.batch_number || 'N/A'}</code>
                                                {' · '}{item.quantity} units
                                                {item.bin ? ` · Shelf: ${item.bin}` : item.aisle ? ` · Aisle ${item.aisle}` : ''}
                                                {' · '}Expires: <strong style={{ color: colors.text }}>
                                                    {item.days_to_expiry < 0 ? `${Math.abs(item.days_to_expiry)} days ago` :
                                                        item.days_to_expiry === 0 ? 'TODAY' : `in ${item.days_to_expiry} day(s)`}
                                                    ({format(parseISO(item.expiry_date), 'dd MMM yyyy')})
                                                </strong>
                                            </div>
                                        </div>

                                        {/* Discount suggestion */}
                                        {item.suggested_discount && (
                                            <div style={{
                                                background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.3)',
                                                padding: '6px 14px', borderRadius: '8px', textAlign: 'center', flexShrink: 0
                                            }}>
                                                <div style={{ fontSize: '20px', fontWeight: 900, color: '#f97316' }}>-{item.suggested_discount}%</div>
                                                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>AI DISCOUNT</div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Recommended Action */}
                                    <div style={{
                                        marginTop: '12px', padding: '10px 14px', borderRadius: '8px',
                                        background: 'var(--bg-surface)', border: '1px solid var(--bg-border)',
                                        fontSize: '13px', color: 'var(--text-secondary)',
                                        display: 'flex', alignItems: 'center', gap: '8px'
                                    }}>
                                        <span style={{ fontSize: '16px' }}>💡</span>
                                        <strong style={{ color: colors.text }}>Action: </strong>
                                        {item.recommended_action}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};

export default RiskBoardPage;
