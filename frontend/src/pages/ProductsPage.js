import React, { useState, useEffect, useCallback } from 'react';
import { productAPI, categoryAPI } from '../api/endpoints';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import toast from 'react-hot-toast';
import { FiPlus, FiSearch, FiEdit3, FiTrash2, FiPackage } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

const ProductModal = ({ product, categories, onClose, onSuccess }) => {
    const [form, setForm] = useState({
        name: product?.name || '',
        barcode: product?.barcode || '',
        brand: product?.brand || '',
        category_id: product?.category_id || '',
        unit: product?.unit || 'piece',
        purchase_price: product?.purchase_price || '',
        selling_price: product?.selling_price || '',
        mrp: product?.mrp || '',
        description: product?.description || '',
        sku: product?.sku || '',
    });
    const [loading, setLoading] = useState(false);
    const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (product) await productAPI.update(product.id, form);
            else await productAPI.create(form);
            toast.success(product ? '✅ Product updated!' : '✅ Product created!');
            onSuccess();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to save product');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
            <div className="modal">
                <div className="modal-header">
                    <h2 className="modal-title">{product ? '✏️ Edit Product' : '📦 New Product'}</h2>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-group">
                        <label className="form-label required">Product Name</label>
                        <input type="text" className="form-input" required value={form.name}
                            onChange={e => set('name', e.target.value)} placeholder="e.g. Amul Milk 1L" />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="form-group">
                            <label className="form-label">Barcode</label>
                            <input type="text" className="form-input" value={form.barcode}
                                onChange={e => set('barcode', e.target.value)} placeholder="EAN/UPC..." />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Brand</label>
                            <input type="text" className="form-input" value={form.brand}
                                onChange={e => set('brand', e.target.value)} placeholder="Brand name..." />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="form-group">
                            <label className="form-label">Category</label>
                            <select className="form-select" value={form.category_id}
                                onChange={e => set('category_id', e.target.value)}>
                                <option value="">Uncategorized</option>
                                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Unit</label>
                            <select className="form-select" value={form.unit} onChange={e => set('unit', e.target.value)}>
                                {['piece', 'kg', 'g', 'litre', 'ml', 'pack', 'box', 'bottle', 'strip', 'case'].map(u => (
                                    <option key={u} value={u}>{u}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                        {[
                            { label: 'Purchase Price', key: 'purchase_price' },
                            { label: 'Selling Price', key: 'selling_price' },
                            { label: 'MRP', key: 'mrp' }
                        ].map(f => (
                            <div key={f.key} className="form-group">
                                <label className="form-label">{f.label}</label>
                                <input type="number" className="form-input" step="0.01" min="0"
                                    value={form[f.key]} onChange={e => set(f.key, e.target.value)}
                                    placeholder="₹0.00" />
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer" style={{ marginTop: 0, padding: 0, border: 'none' }}>
                        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? <><div className="spinner spinner-sm" /> Saving...</> : '💾 Save Product'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const ProductsPage = () => {
    const { isManager } = useAuth();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [modalData, setModalData] = useState(null);
    const [showModal, setShowModal] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [prodRes, catRes] = await Promise.all([
                productAPI.getAll({ search, category_id: selectedCategory, limit: 100 }),
                categoryAPI.getAll()
            ]);
            setProducts(prodRes.data.data);
            setCategories(catRes.data.data);
        } catch {
            toast.error('Failed to load products');
        } finally {
            setLoading(false);
        }
    }, [search, selectedCategory]);

    useEffect(() => { load(); }, [load]);

    const handleDelete = async (p) => {
        if (!window.confirm(`Deactivate "${p.name}"?`)) return;
        try {
            await productAPI.delete(p.id);
            toast.success('Product deactivated');
            load();
        } catch {
            toast.error('Failed to deactivate product');
        }
    };

    const openAdd = () => { setModalData(null); setShowModal(true); };
    const openEdit = (p) => { setModalData(p); setShowModal(true); };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2 className="page-title"><FiPackage /> Product Catalog</h2>
                    <p className="page-subtitle">{products.length} products in inventory</p>
                </div>
                {isManager && (
                    <button className="btn btn-primary" onClick={openAdd}>
                        <FiPlus size={14} /> Add Product
                    </button>
                )}
            </div>

            <div className="filters-bar">
                <div className="topbar-search" style={{ minWidth: '220px' }}>
                    <FiSearch size={14} color="var(--text-muted)" />
                    <input placeholder="Search name, barcode, brand..."
                        value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <select className="form-select" style={{ width: 'auto', padding: '6px 30px 6px 12px' }}
                    value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}>
                    <option value="">All Categories</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </div>

            {loading ? <LoadingSpinner /> : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                    {products.length === 0 ? (
                        <div className="card" style={{ gridColumn: '1/-1' }}>
                            <div className="empty-state">
                                <div className="empty-state-icon">📦</div>
                                <div className="empty-state-title">No products found</div>
                                <div className="empty-state-desc">Add your first product to get started</div>
                            </div>
                        </div>
                    ) : (
                        products.map(p => (
                            <div key={p.id} className="card" style={{ padding: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                                            {p.name}
                                        </div>
                                        {p.brand && (
                                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                                                {p.brand}
                                            </div>
                                        )}
                                        {p.barcode && (
                                            <code style={{ fontSize: '11px', background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: '4px', color: 'var(--text-muted)' }}>
                                                {p.barcode}
                                            </code>
                                        )}
                                    </div>
                                    {isManager && (
                                        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                                            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(p)}><FiEdit3 size={12} /></button>
                                            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(p)}><FiTrash2 size={12} /></button>
                                        </div>
                                    )}
                                </div>

                                <div style={{
                                    display: 'flex', gap: '8px', marginTop: '12px',
                                    paddingTop: '12px', borderTop: '1px solid var(--bg-border)',
                                    alignItems: 'center', flexWrap: 'wrap'
                                }}>
                                    {p.category_name && (
                                        <span className="badge" style={{
                                            background: `${p.category_color}22`,
                                            color: p.category_color || 'var(--brand-primary)',
                                            border: `1px solid ${p.category_color}44`,
                                            fontSize: '11px'
                                        }}>
                                            {p.category_name}
                                        </span>
                                    )}
                                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{p.unit}</span>
                                    <span style={{ marginLeft: 'auto', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                        ₹{p.mrp || p.selling_price || '—'}
                                    </span>
                                </div>

                                <div style={{ display: 'flex', gap: '12px', marginTop: '10px', fontSize: '12px' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>
                                        📦 {p.total_stock || 0} in stock
                                    </span>
                                    <span style={{ color: 'var(--text-muted)' }}>
                                        🗓️ {p.active_batches || 0} batches
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {showModal && (
                <ProductModal
                    product={modalData}
                    categories={categories}
                    onClose={() => setShowModal(false)}
                    onSuccess={() => { setShowModal(false); load(); }}
                />
            )}
        </div>
    );
};

export default ProductsPage;
