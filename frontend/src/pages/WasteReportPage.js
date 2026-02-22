import React, { useState, useEffect, useCallback } from 'react';
import { dashboardAPI } from '../api/endpoints';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';

const WasteReportPage = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState({
        start: format(new Date(Date.now() - 30 * 86400000), 'yyyy-MM-dd'),
        end: format(new Date(), 'yyyy-MM-dd')
    });

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await dashboardAPI.getWasteReport({ start_date: dateRange.start, end_date: dateRange.end });
            setData(res.data.data);
        } catch {
            toast.error('Failed to load waste report');
        } finally {
            setLoading(false);
        }
    }, [dateRange]);

    useEffect(() => { load(); }, [load]);

    // Group by date for chart
    const chartData = data?.records?.reduce((acc, r) => {
        const date = format(parseISO(r.disposed_at), 'MMM dd');
        const existing = acc.find(a => a.date === date);
        if (existing) {
            existing['Units Wasted'] += r.quantity;
            existing['Value (₹)'] += parseFloat(r.total_cost || 0);
        } else {
            acc.push({ date, 'Units Wasted': r.quantity, 'Value (₹)': parseFloat(r.total_cost || 0) });
        }
        return acc;
    }, []) || [];

    const summary = data?.summary || {};

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2 className="page-title">🗑️ Waste Report</h2>
                    <p className="page-subtitle">Track disposal records and minimize waste</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <input type="date" className="form-input" style={{ width: 'auto' }}
                        value={dateRange.start} onChange={e => setDateRange(p => ({ ...p, start: e.target.value }))} />
                    <span style={{ color: 'var(--text-muted)' }}>to</span>
                    <input type="date" className="form-input" style={{ width: 'auto' }}
                        value={dateRange.end} onChange={e => setDateRange(p => ({ ...p, end: e.target.value }))} />
                    <button className="btn btn-primary" onClick={load}>Apply</button>
                </div>
            </div>

            {/* Summary KPIs */}
            <div className="kpi-grid" style={{ marginBottom: '20px' }}>
                <div className="kpi-card danger">
                    <div className="kpi-icon danger">🗑️</div>
                    <div className="kpi-value danger">{summary.total_units || 0}</div>
                    <div className="kpi-label">Total Units Wasted</div>
                </div>
                <div className="kpi-card warning">
                    <div className="kpi-icon warning">💸</div>
                    <div className="kpi-value warning" style={{ fontSize: '22px' }}>
                        ₹{parseFloat(summary.total_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </div>
                    <div className="kpi-label">Total Value Wasted</div>
                </div>
                <div className="kpi-card brand">
                    <div className="kpi-icon brand">📋</div>
                    <div className="kpi-value brand">{summary.total_records || 0}</div>
                    <div className="kpi-label">Disposal Records</div>
                </div>
            </div>

            {loading ? <LoadingSpinner /> : (
                <>
                    {/* Chart */}
                    {chartData.length > 0 && (
                        <div className="card" style={{ marginBottom: '20px' }}>
                            <div className="card-header">
                                <div className="card-title">📊 Daily Waste Trend</div>
                            </div>
                            <div className="chart-container">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" />
                                        <XAxis dataKey="date" stroke="var(--text-muted)" style={{ fontSize: '12px' }} />
                                        <YAxis stroke="var(--text-muted)" style={{ fontSize: '12px' }} />
                                        <Tooltip
                                            contentStyle={{
                                                background: 'var(--bg-card)', border: '1px solid var(--bg-border)',
                                                borderRadius: '10px', color: 'var(--text-primary)'
                                            }}
                                        />
                                        <Bar dataKey="Units Wasted" fill="#ef4444" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {/* Records Table */}
                    <div className="card" style={{ padding: 0 }}>
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--bg-border)' }}>
                            <div className="card-title">📝 Disposal Records</div>
                        </div>
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Category</th>
                                        <th>Quantity</th>
                                        <th>Unit Cost</th>
                                        <th>Total Loss</th>
                                        <th>Reason</th>
                                        <th>Disposed By</th>
                                        <th>Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data?.records?.length === 0 ? (
                                        <tr>
                                            <td colSpan={8}>
                                                <div className="empty-state" style={{ padding: '40px' }}>
                                                    <div className="empty-state-icon">🎉</div>
                                                    <div className="empty-state-title">No waste recorded!</div>
                                                    <div className="empty-state-desc">Excellent inventory management</div>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        data?.records?.map(r => (
                                            <tr key={r.id}>
                                                <td>
                                                    <div className="product-name">{r.product_name || '—'}</div>
                                                </td>
                                                <td><span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{r.category_name || '—'}</span></td>
                                                <td><strong style={{ color: 'var(--color-expired)' }}>{r.quantity}</strong></td>
                                                <td>₹{parseFloat(r.unit_cost || 0).toFixed(2)}</td>
                                                <td><strong style={{ color: 'var(--color-warning)' }}>₹{parseFloat(r.total_cost || 0).toFixed(2)}</strong></td>
                                                <td>
                                                    <span className="badge badge-expired">{r.reason || 'expired'}</span>
                                                </td>
                                                <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{r.disposed_by_name || '—'}</td>
                                                <td style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                                    {r.disposed_at ? format(parseISO(r.disposed_at), 'dd MMM, HH:mm') : '—'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default WasteReportPage;
