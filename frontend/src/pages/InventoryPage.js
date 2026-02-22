import React, { useState, useEffect, useCallback } from 'react';
import { inventoryAPI, productAPI, categoryAPI, storeAPI } from '../api/endpoints';
import ExpiryBadge from '../components/UI/ExpiryBadge';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { FiPlus, FiSearch, FiUpload, FiTrash2, FiRefreshCw } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

const EXPIRY_FILTERS = [
    { key: 'all', label: 'All', className: '' },
    { key: 'expired', label: '🚨 Expired', className: 'danger' },
    { key: '1day', label: '⛔ 1 Day', className: 'critical' },
    { key: '3days', label: '⚠️ 3 Days', className: 'warning' },
    { key: '7days', label: '📢 1 Week', className: 'warning' },
    { key: '30days', label: '📅 30 Days', className: '' },
    { key: 'safe', label: '✅ Safe', className: 'safe' },
];

const AddBatchModal = ({ onClose, onSuccess, products, categories, shelves }) => {
    const [form, setForm] = useState({
        product_id: '', batch_number: '', expiry_date: '',
        manufacture_date: '', quantity: '', shelf_location_id: '',
        supplier: '', notes: ''
    });
    const [loading, setLoading] = useState(false);

    const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.product_id || !form.expiry_date || !form.quantity) {
            return toast.error('Product, expiry date, and quantity are required');
        }
        setLoading(true);
        try {
            await inventoryAPI.create(form);
            toast.success('✅ Batch added successfully!');
            onSuccess();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to add batch');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
            <div className="modal">
                <div className="modal-header">
                    <h2 className="modal-title">📦 Add New Batch</h2>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="form-group">
                        <label className="form-label required">Product</label>
                        <select className="form-select" value={form.product_id} onChange={e => set('product_id', e.target.value)} required>
                            <option value="">Select product...</option>
                            {products.map(p => (
                                <option key={p.id} value={p.id}>{p.name} {p.brand ? `(${p.brand})` : ''}</option>
                            ))}
                        </select>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="form-group">
                            <label className="form-label required">Expiry Date</label>
                            <input type="date" className="form-input" value={form.expiry_date}
                                onChange={e => set('expiry_date', e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label required">Quantity</label>
                            <input type="number" className="form-input" placeholder="0" min="1"
                                value={form.quantity} onChange={e => set('quantity', e.target.value)} required />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="form-group">
                            <label className="form-label">Batch Number</label>
                            <input type="text" className="form-input" placeholder="e.g. LOT-2024-001"
                                value={form.batch_number} onChange={e => set('batch_number', e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Manufacture Date</label>
                            <input type="date" className="form-input" value={form.manufacture_date}
                                onChange={e => set('manufacture_date', e.target.value)} />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Shelf Location</label>
                        <select className="form-select" value={form.shelf_location_id}
                            onChange={e => set('shelf_location_id', e.target.value)}>
                            <option value="">None / Unknown</option>
                            {shelves.map(s => (
                                <option key={s.id} value={s.id}>
                                    {s.bin || `${s.aisle}-${s.rack}-${s.shelf}`}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Supplier</label>
                        <input type="text" className="form-input" placeholder="Supplier name..."
                            value={form.supplier} onChange={e => set('supplier', e.target.value)} />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Notes</label>
                        <textarea className="form-textarea" placeholder="Optional notes..."
                            value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} />
                    </div>

                    <div className="modal-footer" style={{ marginTop: 0, padding: 0, border: 'none' }}>
                        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? <><div className="spinner spinner-sm" /> Adding...</> : '✅ Add Batch'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const InventoryPage = () => {
    const { isManager } = useAuth();
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });
    const [filters, setFilters] = useState({ expiry_window: '', search: '', category_id: '' });
    const [activeWindow, setActiveWindow] = useState('all');
    const [showAddModal, setShowAddModal] = useState(false);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [shelves, setShelves] = useState([]);

    const loadInventory = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = {
                page,
                limit: 25,
                ...(filters.expiry_window ? { expiry_window: filters.expiry_window } : {}),
                ...(filters.search ? { search: filters.search } : {}),
                ...(filters.category_id ? { category_id: filters.category_id } : {}),
            };
            const res = await inventoryAPI.getAll(params);
            setBatches(res.data.data);
            setPagination(res.data.pagination);
        } catch (err) {
            toast.error('Failed to load inventory');
        } finally {
            setLoading(false);
        }
    }, [filters]);

    const loadMeta = useCallback(async () => {
        try {
            const [prodRes, catRes, shelfRes] = await Promise.all([
                productAPI.getAll({ limit: 200 }),
                categoryAPI.getAll(),
                storeAPI.getShelfLocations()
            ]);
            setProducts(prodRes.data.data);
            setCategories(catRes.data.data);
            setShelves(shelfRes.data.data);
        } catch { }
    }, []);

    useEffect(() => { loadInventory(); loadMeta(); }, [loadInventory, loadMeta]);

    const applyWindow = (key) => {
        setActiveWindow(key);
        setFilters(prev => ({ ...prev, expiry_window: key === 'all' ? '' : key }));
    };

    const handleDispose = async (batch) => {
        if (!window.confirm(`Dispose batch "${batch.batch_number || batch.product_name}"? This will log a waste record.`)) return;
        try {
            await inventoryAPI.dispose(batch.id, { reason: 'expired' });
            toast.success('Batch disposed and waste logged');
            loadInventory(pagination.page);
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to dispose batch');
        }
    };

    const getRowClass = (batch) => {
        const days = parseInt(batch.days_to_expiry);
        if (days < 0 || batch.status === 'expired') return 'row-expired';
        if (days <= 3) return 'row-critical';
        if (days <= 7) return 'row-warning';
        return '';
    };

    return (
        <div>
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h2 className="page-title">📦 Inventory Batches</h2>
                    <p className="page-subtitle">
                        {pagination.total} total batches across all products
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button className="btn btn-ghost" onClick={() => loadInventory(pagination.page)}>
                        <FiRefreshCw size={14} /> Refresh
                    </button>
                    <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
                        <FiUpload size={14} /> Import CSV
                        <input type="file" accept=".csv" style={{ display: 'none' }}
                            onChange={e => toast('CSV import: Use bulk-import API endpoint')} />
                    </label>
                    <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                        <FiPlus size={14} /> Add Batch
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="filters-bar">
                {/* Search */}
                <div className="topbar-search" style={{ minWidth: '220px' }}>
                    <FiSearch size={14} color="var(--text-muted)" />
                    <input
                        placeholder="Search product, batch, barcode..."
                        value={filters.search}
                        onChange={e => setFilters(prev => ({ ...prev, search: e.target.value }))}
                        onKeyDown={e => e.key === 'Enter' && loadInventory(1)}
                    />
                </div>

                {/* Expiry window chips */}
                {EXPIRY_FILTERS.map(f => (
                    <button
                        key={f.key}
                        className={`filter-chip ${f.className} ${activeWindow === f.key ? 'active' : ''}`}
                        onClick={() => applyWindow(f.key)}
                    >
                        {f.label}
                    </button>
                ))}

                {/* Category filter */}
                <select
                    className="form-select"
                    style={{ width: 'auto', padding: '6px 30px 6px 12px' }}
                    value={filters.category_id}
                    onChange={e => setFilters(prev => ({ ...prev, category_id: e.target.value }))}
                >
                    <option value="">All Categories</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </div>

            {/* Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {loading ? <LoadingSpinner /> : (
                    <div className="table-wrapper">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Batch #</th>
                                    <th>Expiry</th>
                                    <th>Qty</th>
                                    <th>Location</th>
                                    <th>Status</th>
                                    <th>Risk</th>
                                    {isManager && <th>Discount</th>}
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {batches.length === 0 ? (
                                    <tr>
                                        <td colSpan={isManager ? 9 : 8}>
                                            <div className="empty-state">
                                                <div className="empty-state-icon">📦</div>
                                                <div className="empty-state-title">No batches found</div>
                                                <div className="empty-state-desc">
                                                    {activeWindow !== 'all' ? 'No items in this expiry window' : 'Add your first batch to get started'}
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    batches.map(batch => (
                                        <tr key={batch.id} className={getRowClass(batch)}>
                                            <td>
                                                <div className="product-name">{batch.product_name}</div>
                                                <div className="product-meta">
                                                    {batch.brand && <span>{batch.brand} · </span>}
                                                    <span style={{
                                                        color: batch.category_color || 'var(--brand-primary)',
                                                        fontSize: '11px', fontWeight: 600
                                                    }}>
                                                        {batch.category_name || 'Uncategorized'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <code style={{ fontSize: '12px', color: 'var(--text-muted)', background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: '4px' }}>
                                                    {batch.batch_number || '—'}
                                                </code>
                                            </td>
                                            <td>
                                                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                                    {format(parseISO(batch.expiry_date), 'dd MMM yyyy')}
                                                </div>
                                                <div style={{ marginTop: '4px' }}>
                                                    <ExpiryBadge daysToExpiry={batch.days_to_expiry} status={batch.status} />
                                                </div>
                                            </td>
                                            <td>
                                                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{batch.quantity}</span>
                                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}> {batch.unit || 'pcs'}</span>
                                            </td>
                                            <td>
                                                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                                    {batch.bin || batch.aisle ? `${batch.aisle || ''}${batch.rack || ''}${batch.bin ? ` (${batch.bin})` : ''}` : '—'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`badge badge-${batch.status === 'active' ? 'active' : batch.status}`}>
                                                    {batch.status}
                                                </span>
                                            </td>
                                            <td>
                                                <div style={{
                                                    width: '36px', height: '36px',
                                                    borderRadius: '8px', display: 'flex', alignItems: 'center',
                                                    justifyContent: 'center', fontWeight: 800, fontSize: '13px',
                                                    background: batch.risk_score >= 80 ? 'rgba(239,68,68,0.2)' :
                                                        batch.risk_score >= 55 ? 'rgba(249,115,22,0.2)' :
                                                            batch.risk_score >= 30 ? 'rgba(245,158,11,0.2)' : 'rgba(34,197,94,0.1)',
                                                    color: batch.risk_score >= 80 ? '#ef4444' :
                                                        batch.risk_score >= 55 ? '#f97316' :
                                                            batch.risk_score >= 30 ? '#f59e0b' : '#22c55e'
                                                }}>
                                                    {batch.risk_score}
                                                </div>
                                            </td>
                                            {isManager && (
                                                <td>
                                                    {batch.suggested_discount ? (
                                                        <span className="badge badge-warning">-{batch.suggested_discount}%</span>
                                                    ) : '—'}
                                                </td>
                                            )}
                                            <td>
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    {isManager && batch.status === 'active' && (
                                                        <button
                                                            className="btn btn-danger btn-sm"
                                                            onClick={() => handleDispose(batch)}
                                                            title="Dispose batch"
                                                        >
                                                            <FiTrash2 size={12} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {pagination.pages > 1 && (
                    <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '12px 16px', borderTop: '1px solid var(--bg-border)',
                        fontSize: '13px', color: 'var(--text-muted)'
                    }}>
                        <span>Showing {((pagination.page - 1) * 25) + 1}–{Math.min(pagination.page * 25, pagination.total)} of {pagination.total}</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                className="btn btn-ghost btn-sm"
                                disabled={pagination.page <= 1}
                                onClick={() => loadInventory(pagination.page - 1)}
                            >← Prev</button>
                            <span style={{ padding: '4px 8px', background: 'var(--bg-surface)', borderRadius: '6px', color: 'var(--text-primary)', fontWeight: 600 }}>
                                {pagination.page}
                            </span>
                            <button
                                className="btn btn-ghost btn-sm"
                                disabled={pagination.page >= pagination.pages}
                                onClick={() => loadInventory(pagination.page + 1)}
                            >Next →</button>
                        </div>
                    </div>
                )}
            </div>

            {showAddModal && (
                <AddBatchModal
                    onClose={() => setShowAddModal(false)}
                    onSuccess={() => { setShowAddModal(false); loadInventory(1); }}
                    products={products}
                    categories={categories}
                    shelves={shelves}
                />
            )}
        </div>
    );
};

export default InventoryPage;
