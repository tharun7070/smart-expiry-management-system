import api from './client';

export const authAPI = {
    login: (email, password) => api.post('/auth/login', { email, password }),
    logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
    refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
    getProfile: () => api.get('/auth/me'),
    updateProfile: (data) => api.put('/auth/me', data),
    changePassword: (data) => api.put('/auth/change-password', data),
};

export const inventoryAPI = {
    getAll: (params) => api.get('/inventory', { params }),
    getOne: (id) => api.get(`/inventory/${id}`),
    create: (data) => api.post('/inventory', data),
    update: (id, data) => api.put(`/inventory/${id}`, data),
    dispose: (id, data) => api.delete(`/inventory/${id}`, { data }),
    scanBarcode: (barcode) => api.get(`/inventory/scan/${barcode}`),
    bulkImport: (items) => api.post('/inventory/bulk-import', { items }),
};

export const productAPI = {
    getAll: (params) => api.get('/products', { params }),
    getOne: (id) => api.get(`/products/${id}`),
    create: (data) => api.post('/products', data),
    update: (id, data) => api.put(`/products/${id}`, data),
    delete: (id) => api.delete(`/products/${id}`),
};

export const dashboardAPI = {
    getSummary: () => api.get('/dashboard/summary'),
    getHeatmap: (params) => api.get('/dashboard/heatmap', { params }),
    getTrends: () => api.get('/dashboard/trends'),
    getRiskBoard: () => api.get('/dashboard/risk-board'),
    getWasteReport: (params) => api.get('/dashboard/waste-report', { params }),
};

export const notificationAPI = {
    getAll: (params) => api.get('/notifications', { params }),
    markRead: (ids) => api.patch('/notifications/mark-read', { ids }),
    getDiscounts: () => api.get('/notifications/discounts'),
    applyDiscount: (id, action) => api.patch(`/notifications/discounts/${id}`, { action }),
};

export const categoryAPI = {
    getAll: () => api.get('/categories'),
    create: (data) => api.post('/categories', data),
    update: (id, data) => api.put(`/categories/${id}`, data),
    delete: (id) => api.delete(`/categories/${id}`),
};

export const storeAPI = {
    getMyStore: () => api.get('/stores/my-store'),
    updateStore: (data) => api.put('/stores/my-store', data),
    getShelfLocations: () => api.get('/stores/shelf-locations'),
    createShelfLocation: (data) => api.post('/stores/shelf-locations', data),
};

export const userAPI = {
    getAll: () => api.get('/users'),
    create: (data) => api.post('/users', data),
    update: (id, data) => api.put(`/users/${id}`, data),
    getAuditLogs: (params) => api.get('/users/audit-logs', { params }),
};
