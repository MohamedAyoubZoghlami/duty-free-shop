import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Attach access token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Silent refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post('/api/auth/refresh', { refreshToken });
          localStorage.setItem('accessToken', data.accessToken);
          localStorage.setItem('token', data.accessToken);
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(original);
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  verifyCode: ({ email, code }) => api.post('/auth/verify-code', { email, code }),
  resendVerification: (email) => api.post('/auth/resend-verification', { email }),
  logout: () => api.post('/auth/logout'),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  me: () => api.get('/auth/me'),
};

export const productsApi = {
  list: (params) => api.get('/products', { params }),
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  bestSellers: () => api.get('/products/best-sellers'),
  newArrivals: () => api.get('/products/new-arrivals'),
  searchSuggest: (q) => api.get('/products/search-suggest', { params: { q } }),
};

export const categoriesApi = {
  list: () => api.get('/categories'),
  getAll: () => api.get('/categories'),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
};

export const reservationsApi = {
  list: (params) => api.get('/reservations', { params }),
  getAll: (params) => api.get('/reservations', { params }),
  getById: (id) => api.get(`/reservations/${id}`),
  create: (data) => api.post('/reservations', data),
  cancel: (id, reason) => api.post(`/reservations/${id}/cancel`, { reason }),
  updateStatus: (id, status) => api.patch(`/reservations/${id}/status`, { status }),
  getByQrToken: (token) => api.get(`/reservations/qr/${token}`),
};

export const usersApi = {
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/password', data),
  uploadAvatar: (formData) =>
    api.post('/users/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteAvatar: () => api.delete('/users/me/avatar'),
};

export const adminApi = {
  // Dashboard
  getStats: () => api.get('/admin/dashboard/stats'),
  mostReservedProducts: () => api.get('/admin/dashboard/most-reserved-products'),
  reservationsPerMonth: () => api.get('/admin/dashboard/reservations-per-month'),
  salesSimulation: () => api.get('/admin/dashboard/sales-simulation'),
  categoryPerformance: () => api.get('/admin/dashboard/category-performance'),
  recentUsers: () => api.get('/admin/dashboard/recent-users'),
  recentReservations: () => api.get('/admin/dashboard/recent-reservations'),
  sidebarCounts: () => api.get('/admin/dashboard/sidebar-counts'),
  // Users
  listUsers: (params) => api.get('/admin/users', { params }),
  getUsers: (params) => api.get('/admin/users', { params }),
  getUserById: (id) => api.get(`/admin/users/${id}`),
  setBanUser: (id, banned) => api.patch(`/admin/users/${id}/ban`, { banned }),
  banUser: (id, banned) => api.patch(`/admin/users/${id}/ban`, { banned }),
  // Reservations (admin view — uses dedicated admin endpoint)
  listReservations: (params) => api.get('/admin/reservations', { params }),
  updateReservationStatus: (id, status) => api.patch(`/admin/reservations/${id}/status`, { status }),
  // Products (admin)
  listProducts: (params) => api.get('/products', { params }),
  createProduct: (data) => api.post('/products', data),
  updateProduct: (id, data) => api.put(`/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/products/${id}`),
  importProductsCSV: (formData) => api.post('/admin/products/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  exportProductsCSV: () => api.get('/admin/products/export', { responseType: 'blob' }),
  downloadImportTemplate: () => api.get('/admin/products/import-template', { responseType: 'blob' }),
  uploadProductImage: (formData) =>
    api.post('/admin/uploads/product-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  // Categories (admin)
  listCategories: () => api.get('/categories'),
  createCategory: (data) => api.post('/categories', data),
  updateCategory: (id, data) => api.put(`/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/categories/${id}`),
};

export const staffApi = {
  listReservations: (params) => api.get('/staff/reservations', { params }),
  getReservations: (params) => api.get('/staff/reservations', { params }),
  getByQrToken: (token) => api.get(`/staff/reservations/qr/${token}`),
  scanQr: (token) => api.get(`/staff/reservations/qr/${token}`),
  // Manual order-number lookup — alternative to QR scan.
  // Reuses the shared `/reservations/:id` endpoint which already authorises admin/staff.
  getById: (id) => api.get(`/reservations/${id}`),
  updateStatus: (id, status) => {
    if (status === 'packed')     return api.patch(`/staff/reservations/${id}/pack`);
    if (status === 'ready')      return api.patch(`/staff/reservations/${id}/ready`);
    if (status === 'collected')  return api.patch(`/staff/reservations/${id}/collect`);
    // confirmed / cancelled go through the admin/staff reservation route
    return api.patch(`/reservations/${id}/status`, { status });
  },
  packReservation: (id) => api.patch(`/staff/reservations/${id}/pack`),
  readyReservation: (id) => api.patch(`/staff/reservations/${id}/ready`),
  collectReservation: (id) => api.patch(`/staff/reservations/${id}/collect`),
};

export const flightsApi = {
  verify: ({ flightNumber, direction, date }) =>
    api.get('/flights/verify', { params: { flightNumber, direction, date } }),
};

export const contactApi = {
  send: (payload) => api.post('/contact', payload),
};

export const reviewsApi = {
  getForProduct: (productId) => api.get(`/reviews/product/${productId}`),
  create: (productId, data) => api.post(`/reviews/product/${productId}`, data),
  remove: (id) => api.delete(`/reviews/${id}`),
};

export const reportsApi = {
  sales: (params) => api.get('/admin/reports/sales', { params }),
  lowStock: () => api.get('/admin/reports/low-stock'),
  importCsv: (formData) => api.post('/admin/products/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  exportCsv: () => api.get('/admin/products/export', { responseType: 'blob' }),
};

// Dashboard.jsx imports this name — kept as a thin alias over adminApi.
export const dashboardAPI = adminApi;
