import React, { useState, useEffect, useCallback } from 'react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { dashboardAPI } from '../api/endpoints';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div style={{
            background: 'var(--bg-card)', border: '1px solid var(--bg-border)',
            borderRadius: '10px', padding: '10px 14px', fontSize: '13px'
        }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
            {payload.map((p, i) => (
                <div key={i} style={{ color: p.color || 'var(--text-primary)', fontWeight: 600 }}>
                    {p.name}: {p.value}
                </div>
            ))}
        </div>
    );
};

const DashboardPage = () => {
    const [data, setData] = useState(null);
    const [trends, setTrends] = useState(null);
    const [heatmap, setHeatmap] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(async () => {
        try {
            const [summaryRes, trendsRes, heatmapRes] = await Promise.all([
                dashboardAPI.getSummary(),
                dashboardAPI.getTrends(),
                dashboardAPI.getHeatmap({ months: 2 })
            ]);
            setData(summaryRes.data.data);
            setTrends(trendsRes.data.data);
            setHeatmap(heatmapRes.data.data);
        } catch (err) {
            toast.error('Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    if (loading) return <LoadingSpinner />;

    const kpis = data?.kpis || {};
    const expiry = data?.expiry_breakdown || {};
    const categories = data?.category_risk || [];
    const waste = data?.waste_this_month || {};
    const sustainability = kpis.sustainability_score || 0;

    const pieData = [
        { name: 'Expired', value: parseInt(expiry.expired) || 0, color: '#ef4444' },
        { name: 'Critical (≤3d)', value: parseInt(expiry.critical) || 0, color: '#f97316' },
        { name: 'Warning (≤7d)', value: parseInt(expiry.warning) || 0, color: '#f59e0b' },
        { name: 'Near (≤30d)', value: parseInt(expiry.near) || 0, color: '#3b82f6' },
        { name: 'Safe', value: parseInt(expiry.safe) || 0, color: '#22c55e' },
    ].filter(d => d.value > 0);

    const trendData = (trends?.batch_trend || []).map(d => ({
        date: format(parseISO(d.date), 'MMM dd'),
        'Batches Added': parseInt(d.batches_added),
        'Units Added': parseInt(d.units_added)
    }));

    const sustainabilityColor = sustainability >= 80 ? '#22c55e' : sustainability >= 60 ? '#f59e0b' : '#ef4444';
    const circumference = 2 * Math.PI * 48;
    const dashOffset = circumference - (sustainability / 100) * circumference;

    const getRiskColor = (score) => {
        if (score >= 70) return 'var(--color-expired)';
        if (score >= 40) return 'var(--color-warning)';
        return 'var(--color-safe)';
    };

    const getBarClass = (score) => {
        if (score >= 70) return 'danger';
        if (score >= 40) return 'warning';
        return 'success';
    };

    return (
        <div>
            {/* KPI Grid */}
            <div className="kpi-grid">
                <div className="kpi-card danger">
                    <div className="kpi-icon danger">🚨</div>
                    <div className="kpi-value danger">{kpis.expired_count || 0}</div>
                    <div className="kpi-label">Expired Items</div>
                    <div className="kpi-change">Requires immediate action</div>
                </div>

                <div className="kpi-card warning">
                    <div className="kpi-icon warning">⛔</div>
                    <div className="kpi-value warning">{kpis.expiring_today || 0}</div>
                    <div className="kpi-label">Expiring Today/Tomorrow</div>
                    <div className="kpi-change">Apply discounts urgently</div>
                </div>

                <div className="kpi-card warning">
                    <div className="kpi-icon warning">⚠️</div>
                    <div className="kpi-value warning" style={{ color: '#f59e0b' }}>{kpis.expiring_7days || 0}</div>
                    <div className="kpi-label">Expiring This Week</div>
                    <div className="kpi-change">Monitor closely</div>
                </div>

                <div className="kpi-card brand">
                    <div className="kpi-icon brand">📦</div>
                    <div className="kpi-value brand">{parseInt(kpis.total_stock_units || 0).toLocaleString()}</div>
                    <div className="kpi-label">Total Stock Units</div>
                    <div className="kpi-change">{kpis.total_active_batches || 0} active batches</div>
                </div>

                <div className="kpi-card info">
                    <div className="kpi-icon info">💰</div>
                    <div className="kpi-value info" style={{ fontSize: '24px' }}>
                        ₹{parseFloat(kpis.total_stock_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </div>
                    <div className="kpi-label">Total Stock Value</div>
                    <div className="kpi-change" style={{ color: 'var(--color-expired)' }}>
                        ₹{parseFloat(kpis.at_risk_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })} at risk
                    </div>
                </div>

                <div className="kpi-card success">
                    <div className="kpi-icon success">♻️</div>
                    <div className="kpi-value success">{sustainability}%</div>
                    <div className="kpi-label">Sustainability Score</div>
                    <div className="kpi-change">Waste reduction metric</div>
                </div>
            </div>

            {/* Charts Row */}
            <div className="dashboard-grid-2" style={{ marginBottom: '20px' }}>
                {/* Expiry Breakdown Pie */}
                <div className="card">
                    <div className="card-header">
                        <div>
                            <div className="card-title">📊 Stock by Expiry Window</div>
                            <div className="card-subtitle">Distribution of inventory by urgency</div>
                        </div>
                    </div>
                    <div className="chart-container" style={{ height: 250 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value">
                                    {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                                </Pie>
                                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--bg-border)', borderRadius: '10px', color: 'var(--text-primary)' }} />
                                <Legend formatter={(value) => <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{value}</span>} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Sustainability Score */}
                <div className="card">
                    <div className="card-header">
                        <div>
                            <div className="card-title">🌱 Sustainability Dashboard</div>
                            <div className="card-subtitle">Waste reduction performance</div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '16px' }}>
                        <div className="sustainability-ring">
                            <svg width="120" height="120" viewBox="0 0 120 120">
                                <circle cx="60" cy="60" r="48" fill="none" stroke="var(--bg-border)" strokeWidth="10" />
                                <circle
                                    cx="60" cy="60" r="48"
                                    fill="none"
                                    stroke={sustainabilityColor}
                                    strokeWidth="10"
                                    strokeDasharray={circumference}
                                    strokeDashoffset={dashOffset}
                                    strokeLinecap="round"
                                    style={{ transition: 'stroke-dashoffset 1s ease' }}
                                />
                            </svg>
                            <div className="sustainability-ring-value" style={{ transform: 'none', left: 0, top: 0 }}>
                                <span style={{ color: sustainabilityColor }}>{sustainability}%</span>
                                <span className="sustainability-ring-label">Score</span>
                            </div>
                        </div>

                        <div style={{ width: '100%', marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {[
                                { label: 'Units Wasted (Month)', value: waste.total_units || 0, color: 'var(--color-expired)' },
                                { label: 'Value Wasted', value: `₹${parseFloat(waste.total_value || 0).toFixed(0)}`, color: 'var(--color-warning)' },
                                { label: 'Disposal Records', value: waste.total_records || 0, color: 'var(--text-secondary)' },
                            ].map(item => (
                                <div key={item.label} style={{
                                    display: 'flex', justifyContent: 'space-between',
                                    padding: '8px 12px', background: 'var(--bg-surface)',
                                    borderRadius: '8px', fontSize: '13px'
                                }}>
                                    <span style={{ color: 'var(--text-muted)' }}>{item.label}</span>
                                    <span style={{ fontWeight: 700, color: item.color }}>{item.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Trends Chart */}
            {trendData.length > 0 && (
                <div className="card" style={{ marginBottom: '20px' }}>
                    <div className="card-header">
                        <div>
                            <div className="card-title">📈 30-Day Inventory Trend</div>
                            <div className="card-subtitle">Batches and units added over time</div>
                        </div>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={trendData}>
                                <defs>
                                    <linearGradient id="colorBatches" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" />
                                <XAxis dataKey="date" stroke="var(--text-muted)" style={{ fontSize: '12px' }} />
                                <YAxis stroke="var(--text-muted)" style={{ fontSize: '12px' }} />
                                <Tooltip content={<CustomTooltip />} />
                                <Area type="monotone" dataKey="Batches Added" stroke="#6366f1" fill="url(#colorBatches)" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Category Risk & Expiry Heatmap */}
            <div className="dashboard-grid-2">
                {/* Category Risk */}
                <div className="card">
                    <div className="card-header">
                        <div className="card-title">🏷️ Category Risk Scores</div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {categories.slice(0, 8).map(cat => (
                            <div key={cat.category} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{
                                    width: '10px', height: '10px', borderRadius: '50%',
                                    background: cat.color || '#6366f1', flexShrink: 0
                                }} />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                        <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>
                                            {cat.category || 'Uncategorized'}
                                        </span>
                                        <span style={{ fontSize: '12px', fontWeight: 700, color: getRiskColor(cat.avg_risk_score) }}>
                                            {cat.avg_risk_score}
                                        </span>
                                    </div>
                                    <div className="expiry-bar">
                                        <div
                                            className={`expiry-bar-fill ${getBarClass(cat.avg_risk_score)}`}
                                            style={{ width: `${cat.avg_risk_score}%` }}
                                        />
                                    </div>
                                </div>
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)', flexShrink: 0 }}>
                                    {cat.at_risk_count} at risk
                                </span>
                            </div>
                        ))}
                        {categories.length === 0 && (
                            <div className="empty-state" style={{ padding: '24px' }}>
                                <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No category data available</div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Expiry Heatmap */}
                <div className="card">
                    <div className="card-header">
                        <div>
                            <div className="card-title">🗓️ Expiry Heatmap</div>
                            <div className="card-subtitle">Next 60 days expiry density</div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {heatmap.slice(0, 60).map((cell, i) => (
                            <div
                                key={i}
                                className={`heatmap-cell heatmap-${cell.severity || 0}`}
                                style={{ width: '28px', height: '28px' }}
                                title={`${format(parseISO(cell.date), 'MMM dd')}: ${cell.total_units} units`}
                            />
                        ))}
                        {heatmap.length === 0 && (
                            <div style={{ color: 'var(--text-muted)', fontSize: '13px', padding: '20px' }}>
                                No upcoming expiry data
                            </div>
                        )}
                    </div>
                    <div style={{ display: 'flex', gap: '12px', marginTop: '12px', fontSize: '11px', color: 'var(--text-muted)' }}>
                        {['No items', 'Low', 'Medium', 'High', 'Critical'].map((label, i) => (
                            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <div className={`heatmap-cell heatmap-${i}`} style={{ width: '12px', height: '12px', borderRadius: '2px' }} />
                                {label}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recent Activity */}
            {data?.recent_activity?.length > 0 && (
                <div className="card" style={{ marginTop: '20px' }}>
                    <div className="card-header">
                        <div className="card-title">📋 Recent Activity</div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {data.recent_activity.slice(0, 6).map((item, i) => (
                            <div key={i} style={{
                                display: 'flex', alignItems: 'center', gap: '12px',
                                padding: '10px', borderRadius: '8px', background: 'var(--bg-surface)'
                            }}>
                                <div style={{ fontSize: '18px' }}>
                                    {item.type === 'batch_added' ? '📦' : '🗑️'}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>
                                        {item.description}
                                    </div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                        {item.type === 'batch_added' ? 'Added' : 'Disposed'} {item.quantity} units
                                        {item.user_name ? ` by ${item.user_name}` : ''}
                                    </div>
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                    {item.timestamp ? format(parseISO(item.timestamp), 'MMM dd, HH:mm') : '—'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardPage;
