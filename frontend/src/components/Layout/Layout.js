import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import {
    FiGrid, FiPackage, FiBox, FiBell, FiUsers, FiSettings,
    FiTrash2, FiShield, FiLogOut, FiWifi, FiWifiOff,
    FiMenu, FiX
} from 'react-icons/fi';
import { mockModeActive } from '../../api/client';

const navItems = [
    {
        section: 'Overview',
        items: [
            { path: '/', label: 'Dashboard', icon: FiGrid, end: true },
            { path: '/risk-board', label: 'Risk Board', icon: FiShield },
        ]
    },
    {
        section: 'Inventory',
        items: [
            { path: '/inventory', label: 'Inventory', icon: FiPackage },
            { path: '/products', label: 'Products', icon: FiBox },
        ]
    },
    {
        section: 'Alerts & Reports',
        items: [
            { path: '/notifications', label: 'Notifications', icon: FiBell, badge: true },
            { path: '/waste-report', label: 'Waste Report', icon: FiTrash2 },
        ]
    },
    {
        section: 'Admin',
        items: [
            { path: '/users', label: 'Users', icon: FiUsers, adminOnly: true },
            { path: '/settings', label: 'Settings', icon: FiSettings },
        ]
    }
];

const Layout = () => {
    const { user, logout, isAdmin } = useAuth();
    const { connected } = useSocket();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [demoMode, setDemoMode] = useState(false);
    const location = useLocation();

    // Poll mock mode status every 2 seconds
    useEffect(() => {
        const interval = setInterval(() => setDemoMode(mockModeActive), 2000);
        setDemoMode(mockModeActive);
        return () => clearInterval(interval);
    }, []);

    const getPageTitle = () => {
        const titles = {
            '/': 'Dashboard',
            '/inventory': 'Inventory Management',
            '/products': 'Product Catalog',
            '/notifications': 'Notifications & Alerts',
            '/risk-board': 'Risk Board',
            '/waste-report': 'Waste Reports',
            '/users': 'User Management',
            '/settings': 'Settings'
        };
        return titles[location.pathname] || 'ExpiryGuard Pro';
    };

    const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U';

    return (
        <div className="app-layout">
            {/* Sidebar */}
            <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
                {/* Logo */}
                <div className="sidebar-logo">
                    <div className="sidebar-logo-icon">🛡️</div>
                    <div>
                        <div className="sidebar-logo-text">ExpiryGuard</div>
                        <div className="sidebar-logo-sub">Pro Edition</div>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="sidebar-nav">
                    {navItems.map(section => {
                        const visibleItems = section.items.filter(item =>
                            !item.adminOnly || isAdmin
                        );
                        if (visibleItems.length === 0) return null;

                        return (
                            <div key={section.section}>
                                <div className="sidebar-section-label">{section.section}</div>
                                {visibleItems.map(item => (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        end={item.end}
                                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                                        onClick={() => setMobileOpen(false)}
                                    >
                                        <item.icon className="sidebar-icon" />
                                        {item.label}
                                    </NavLink>
                                ))}
                            </div>
                        );
                    })}
                </nav>

                {/* User Footer */}
                <div className="sidebar-footer">
                    {/* Connection Status */}
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '8px',
                        padding: '8px 12px', borderRadius: '8px',
                        background: connected ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                        marginBottom: '8px', fontSize: '12px',
                        color: connected ? 'var(--color-safe)' : 'var(--color-expired)'
                    }}>
                        {connected ? <FiWifi size={14} /> : <FiWifiOff size={14} />}
                        {connected ? 'Live Updates Active' : 'Offline - Reconnecting'}
                    </div>

                    <div className="sidebar-user">
                        <div className="sidebar-avatar">{initials}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="sidebar-user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {user?.name}
                            </div>
                            <div className="sidebar-user-role">{user?.store_name || 'Store'} · {user?.role}</div>
                        </div>
                        <button
                            onClick={logout}
                            className="btn btn-ghost btn-icon btn-sm"
                            title="Logout"
                            style={{ flexShrink: 0 }}
                        >
                            <FiLogOut size={14} />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Mobile overlay */}
            {mobileOpen && (
                <div
                    style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }}
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Main Content */}
            <div className="app-main">
                {/* Topbar */}
                <header className="topbar">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button
                            className="btn btn-ghost btn-icon"
                            onClick={() => setMobileOpen(!mobileOpen)}
                            style={{ display: 'none' }}
                            id="mobile-menu-btn"
                        >
                            {mobileOpen ? <FiX /> : <FiMenu />}
                        </button>
                        <h1 className="topbar-title">{getPageTitle()}</h1>
                    </div>

                    <div className="topbar-right">
                        <div style={{
                            fontSize: '12px', color: 'var(--text-muted)',
                            background: 'var(--bg-card)', padding: '4px 12px',
                            borderRadius: 'var(--radius-full)', border: '1px solid var(--bg-border)'
                        }}>
                            {user?.store_name}
                        </div>
                        {demoMode && (
                            <div style={{
                                fontSize: '11px', fontWeight: 700,
                                background: 'rgba(245,158,11,0.15)',
                                color: '#f59e0b',
                                border: '1px solid rgba(245,158,11,0.4)',
                                padding: '4px 10px',
                                borderRadius: 'var(--radius-full)',
                                letterSpacing: '0.5px'
                            }}>
                                🧪 DEMO MODE
                            </div>
                        )}
                        <div className="sidebar-avatar" style={{ width: 32, height: 32, fontSize: 13 }}>
                            {initials}
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="app-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default Layout;
