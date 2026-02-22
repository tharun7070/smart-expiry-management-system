/**
 * Axios API Client with automatic token refresh and Mock Mode fallback
 * Mock Mode activates automatically when the backend is unreachable.
 */
import axios from 'axios';
import { MOCK_DATA } from './mockData';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
    baseURL: `${API_URL}/api/v1`,
    timeout: 5000,           // shorter timeout so mock fallback activates quickly
    headers: { 'Content-Type': 'application/json' }
});

// ─── Mock Mode helpers ──────────────────────────────────────────────────────

let mockModeActive = false;
let mockSessionUser = null;

const setMockMode = (active) => {
    mockModeActive = active;
    if (active) {
        console.warn('⚠️  Backend not reachable — running in Demo Mode with mock data');
    }
};

const mockResponse = (data, status = 200) => ({
    data,
    status,
    headers: {},
    config: {},
    statusText: 'OK',
});

const isMockError = (error) =>
    !error.response || error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' ||
    error.message?.includes('Network Error') || error.message?.includes('timeout');

// ─── Mock route handler ─────────────────────────────────────────────────────

const handleMockRequest = (config) => {
    const method = config.method?.toUpperCase();
    const url = config.url?.replace(config.baseURL || '', '') || '';
    const body = config.data ? (typeof config.data === 'string' ? JSON.parse(config.data) : config.data) : {};
    const params = config.params || {};

    // AUTH
    if (method === 'POST' && url.includes('/auth/login')) {
        const { email, password } = body;
        if (password !== 'password123') {
            const error = new Error('Invalid email or password');
            error.response = { status: 401, data: { error: 'Invalid email or password' } };
            throw error;
        }
        const result = MOCK_DATA.login(email);
        if (!result) {
            const error = new Error('Invalid email or password');
            error.response = { status: 401, data: { error: 'Invalid email or password' } };
            throw error;
        }
        mockSessionUser = result.user;
        localStorage.setItem('mock_user_email', email);
        return mockResponse({ success: true, data: result });
    }

    if (method === 'GET' && url.includes('/auth/me')) {
        const email = localStorage.getItem('mock_user_email');
        const user = email ? MOCK_DATA.profile(email) : MOCK_DATA.users[0];
        return mockResponse({ success: true, data: user });
    }

    if (method === 'POST' && url.includes('/auth/logout')) {
        localStorage.removeItem('mock_user_email');
        return mockResponse({ success: true });
    }

    if (method === 'PUT' && url.includes('/auth/me')) {
        return mockResponse({ success: true, data: { ...mockSessionUser, ...body } });
    }

    // DASHBOARD
    if (method === 'GET' && url.includes('/dashboard/summary')) {
        return mockResponse({ success: true, data: MOCK_DATA.summary });
    }
    if (method === 'GET' && url.includes('/dashboard/heatmap')) {
        return mockResponse({ success: true, data: MOCK_DATA.heatmap });
    }
    if (method === 'GET' && url.includes('/dashboard/trends')) {
        return mockResponse({ success: true, data: MOCK_DATA.trends });
    }
    if (method === 'GET' && url.includes('/dashboard/risk-board')) {
        return mockResponse({ success: true, data: MOCK_DATA.riskBoard });
    }
    if (method === 'GET' && url.includes('/dashboard/waste-report')) {
        return mockResponse({ success: true, data: MOCK_DATA.waste });
    }

    // INVENTORY
    if (method === 'GET' && url.includes('/inventory/scan/')) {
        const barcode = url.split('/inventory/scan/')[1];
        const product = MOCK_DATA.products.find(p => p.barcode === barcode);
        return mockResponse({ success: true, data: product || null });
    }
    if (method === 'GET' && url.match(/\/inventory(\/|$)/) && !url.includes('/inventory/scan')) {
        let data = [...MOCK_DATA.inventory.data];
        if (params.search) {
            const q = params.search.toLowerCase();
            data = data.filter(b =>
                b.product_name.toLowerCase().includes(q) ||
                b.batch_number?.toLowerCase().includes(q)
            );
        }
        if (params.expiry_window && params.expiry_window !== 'all') {
            const windows = {
                expired: b => b.days_to_expiry < 0,
                '1day': b => b.days_to_expiry >= 0 && b.days_to_expiry <= 1,
                '3days': b => b.days_to_expiry >= 0 && b.days_to_expiry <= 3,
                '7days': b => b.days_to_expiry >= 0 && b.days_to_expiry <= 7,
                '30days': b => b.days_to_expiry >= 0 && b.days_to_expiry <= 30,
                safe: b => b.days_to_expiry > 30,
            };
            const fn = windows[params.expiry_window];
            if (fn) data = data.filter(fn);
        }
        if (params.category_id) {
            const cat = MOCK_DATA.categories.find(c => c.id === params.category_id);
            if (cat) data = data.filter(b => b.category_name === cat.name);
        }
        return mockResponse({ success: true, data, pagination: { page: 1, total: data.length, pages: 1 } });
    }
    if (method === 'POST' && url.includes('/inventory')) {
        const newBatch = { id: `mock-${Date.now()}`, ...body, days_to_expiry: 30, risk_score: 25, status: 'active' };
        MOCK_DATA.inventory.data.unshift(newBatch);
        return mockResponse({ success: true, data: newBatch });
    }
    if (method === 'DELETE' && url.includes('/inventory/')) {
        const id = url.split('/inventory/')[1];
        const idx = MOCK_DATA.inventory.data.findIndex(b => b.id === id);
        if (idx !== -1) MOCK_DATA.inventory.data[idx].status = 'disposed';
        return mockResponse({ success: true });
    }

    // PRODUCTS
    if (method === 'GET' && url.includes('/products')) {
        let data = [...MOCK_DATA.products];
        if (params.search) {
            const q = params.search.toLowerCase();
            data = data.filter(p => p.name.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q));
        }
        return mockResponse({ success: true, data, pagination: { total: data.length } });
    }
    if (method === 'POST' && url.includes('/products')) {
        const newProd = { id: `mock-p-${Date.now()}`, ...body, total_stock: 0, active_batches: 0 };
        MOCK_DATA.products.push(newProd);
        return mockResponse({ success: true, data: newProd });
    }
    if (method === 'PUT' && url.match(/\/products\/[^/]+$/)) {
        const id = url.split('/products/')[1];
        const idx = MOCK_DATA.products.findIndex(p => p.id === id);
        if (idx !== -1) MOCK_DATA.products[idx] = { ...MOCK_DATA.products[idx], ...body };
        return mockResponse({ success: true, data: MOCK_DATA.products[idx] });
    }

    // NOTIFICATIONS
    if (method === 'GET' && url.includes('/notifications/discounts')) {
        return mockResponse({ success: true, data: MOCK_DATA.discounts.filter(d => d.status === 'pending') });
    }
    if (method === 'PATCH' && url.includes('/notifications/discounts/')) {
        const id = url.split('/notifications/discounts/')[1];
        const idx = MOCK_DATA.discounts.findIndex(d => d.id === id);
        if (idx !== -1) MOCK_DATA.discounts[idx].status = body.action || 'applied';
        return mockResponse({ success: true });
    }
    if (method === 'GET' && url.includes('/notifications')) {
        let data = [...MOCK_DATA.notifications];
        if (params.unread_only) data = data.filter(n => !n.is_read);
        const unread_count = MOCK_DATA.notifications.filter(n => !n.is_read).length;
        return mockResponse({ success: true, data, unread_count });
    }
    if (method === 'PATCH' && url.includes('/notifications/mark-read')) {
        MOCK_DATA.notifications.forEach(n => n.is_read = true);
        return mockResponse({ success: true });
    }

    // CATEGORIES
    if (method === 'GET' && url.includes('/categories')) {
        return mockResponse({ success: true, data: MOCK_DATA.categories });
    }

    // STORES
    if (method === 'GET' && url.includes('/stores/my-store')) {
        return mockResponse({ success: true, data: { id: 'store-1', name: 'FreshMart Main Branch', code: 'FM001', address: '123 MG Road, Indiranagar', city: 'Bangalore', phone: '+91-9876543210', email: 'main@freshmart.in' } });
    }
    if (method === 'GET' && url.includes('/stores/shelf-locations')) {
        return mockResponse({ success: true, data: MOCK_DATA.shelfLocations });
    }
    if (method === 'PUT' && url.includes('/stores/my-store')) {
        return mockResponse({ success: true, data: body });
    }

    // USERS
    if (method === 'GET' && url.includes('/users/audit-logs')) {
        return mockResponse({ success: true, data: MOCK_DATA.auditLogs });
    }
    if (method === 'GET' && url.includes('/users')) {
        return mockResponse({ success: true, data: MOCK_DATA.users });
    }
    if (method === 'POST' && url.includes('/users')) {
        const newUser = { id: `mock-u-${Date.now()}`, ...body, is_active: true, last_login: null, store_name: 'FreshMart Main Branch' };
        MOCK_DATA.users.push(newUser);
        return mockResponse({ success: true, data: newUser });
    }

    // Default fallback
    return mockResponse({ success: true, data: [], message: 'Mock response' });
};

// ─── Axios interceptors ─────────────────────────────────────────────────────

// Request: attach access token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('accessToken');
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    (error) => Promise.reject(error)
);

// Response: auto-refresh token on 401, fallback to mock on network error
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach(prom => error ? prom.reject(error) : prom.resolve(token));
    failedQueue = [];
};

api.interceptors.response.use(
    (response) => {
        // If we get a real response, make sure mock mode is off
        if (mockModeActive) mockModeActive = false;
        return response;
    },
    async (error) => {
        const originalRequest = error.config;

        // ── If it's a network/timeout error, switch to mock mode ──
        if (isMockError(error)) {
            if (!mockModeActive) setMockMode(true);
            try {
                const result = handleMockRequest(originalRequest);
                return Promise.resolve(result);
            } catch (mockError) {
                return Promise.reject(mockError);
            }
        }

        // ── Standard 401 → refresh token ──
        if (error.response?.status === 401 && !originalRequest._retry) {
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                }).then(token => {
                    originalRequest.headers.Authorization = `Bearer ${token}`;
                    return api(originalRequest);
                });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            const refreshToken = localStorage.getItem('refreshToken');
            if (!refreshToken) {
                window.location.href = '/login';
                return Promise.reject(error);
            }

            try {
                const response = await axios.post(`${API_URL}/api/v1/auth/refresh`, { refreshToken });
                const { accessToken, refreshToken: newRefreshToken } = response.data.data;
                localStorage.setItem('accessToken', accessToken);
                localStorage.setItem('refreshToken', newRefreshToken);
                processQueue(null, accessToken);
                originalRequest.headers.Authorization = `Bearer ${accessToken}`;
                return api(originalRequest);
            } catch (err) {
                processQueue(err, null);
                localStorage.clear();
                window.location.href = '/login';
                return Promise.reject(err);
            } finally {
                isRefreshing = false;
            }
        }

        return Promise.reject(error);
    }
);

export { mockModeActive };
export default api;
