const API_BASE = '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('ffp_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getStats: () => request('/stats'),
  getCategories: () => request('/categories'),
  getProducts: (params = {}) => {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.category && params.category !== 'all') query.set('category', params.category);
    if (params.minPrice !== undefined && params.minPrice !== '') {
      query.set('minPrice', String(params.minPrice));
    }
    if (params.maxPrice !== undefined && params.maxPrice !== '') {
      query.set('maxPrice', String(params.maxPrice));
    }
    if (params.location && params.location !== 'all') query.set('location', params.location);
    if (params.featured) query.set('featured', 'true');
    if (params.rescue !== undefined) query.set('rescue', String(params.rescue));
    if (params.farmerId) query.set('farmerId', String(params.farmerId));
    if (params.sort) query.set('sort', params.sort);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request(`/products${qs ? `?${qs}` : ''}`);
  },
  getProductById: (id) => request(`/products/${id}`),
  addProductReview: (productId, payload) =>
    request(`/products/${productId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getWishlist: () => request('/wishlist'),
  toggleWishlist: (productId) => request(`/wishlist/${productId}`, { method: 'POST' }),
  validateCoupon: (code, subtotal) =>
    request('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) }),
  createPaymentIntent: (items, couponCode, paymentMethod = 'upi', maskedSummary = '') =>
    request('/payments/create-intent', {
      method: 'POST',
      body: JSON.stringify({ items, couponCode, paymentMethod, maskedSummary }),
    }),
  verifyPayment: (payload) =>
    request('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  confirmTestPayment: (paymentIntentId) =>
    request('/payments/verify', {
      method: 'POST',
      body: JSON.stringify({ paymentIntentId }),
    }),
  getPaymentHistory: () => request('/payments/history'),
  getOrderByCode: (orderCode) => request(`/orders/${orderCode}`),
  getOrderTracking: (orderCode) => request(`/tracking/${encodeURIComponent(orderCode)}`),
  updateOrderDelivery: (orderCode, payload) =>
    request(`/tracking/${encodeURIComponent(orderCode)}/delivery`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getGroupBuys: (includeClosed = false) =>
    request(`/group-buys${includeClosed ? '?includeClosed=true' : ''}`),
  createGroupBuy: (payload) =>
    request('/group-buys', { method: 'POST', body: JSON.stringify(payload) }),
  joinGroupBuy: (id, payload) =>
    request(`/group-buys/${id}/join`, { method: 'POST', body: JSON.stringify(payload) }),
  leaveGroupBuy: (id, payload = {}) =>
    request(`/group-buys/${id}/leave`, { method: 'POST', body: JSON.stringify(payload) }),
  cancelGroupBuy: (id, reason = '') =>
    request(`/group-buys/${id}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    }),
  getNotifications: () => request('/notifications'),
  getNotificationPreferences: () => request('/notifications/preferences'),
  updateNotificationPreferences: (prefs) =>
    request('/notifications/preferences', {
      method: 'PATCH',
      body: JSON.stringify(prefs),
    }),
  markNotificationsRead: (notificationId) =>
    request('/notifications/read', {
      method: 'PATCH',
      body: JSON.stringify({ notificationId }),
    }),
  getComplaints: () => request('/complaints'),
  submitComplaint: (payload) =>
    request('/complaints', { method: 'POST', body: JSON.stringify(payload) }),
  uploadComplaintImage: async (file) => {
    const token = localStorage.getItem('ffp_token');
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(`${API_BASE}/complaints/upload-image`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Image upload failed');
    return data;
  },
  analyzeLeafDisease: async (file) => {
    const token = localStorage.getItem('ffp_token');
    const formData = new FormData();
    formData.append('leaf', file);
    const res = await fetch(`${API_BASE}/ai/plant-disease`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Plant disease screening failed');
    return data;
  },
  getUpcomingHarvests: () => request('/harvests/upcoming'),
  prebookHarvest: (harvestId, payload) =>
    request(`/harvests/${harvestId}/prebook`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getFairPriceAnalytics: () => request('/fair-price/analytics'),
  getFarmers: () => request('/farmers'),
  registerFarmer: (payload) =>
    request('/farmers/register', { method: 'POST', body: JSON.stringify(payload) }),
  placeOrder: (payload) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  sendContact: (payload) =>
    request('/contact', { method: 'POST', body: JSON.stringify(payload) }),
  subscribeNewsletter: (email) =>
    request('/newsletter', { method: 'POST', body: JSON.stringify({ email }) }),

  // Auth module endpoints
  getAuthConfig: () => request('/auth/config'),
  sendOtp: (mobileNumber) =>
    request('/auth/otp/send', { method: 'POST', body: JSON.stringify({ mobileNumber }) }),
  verifyOtp: (mobileNumber, otpCode) =>
    request('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ mobileNumber, otpCode }),
    }),
  registerAccount: (role, payload) => {
    const endpoint = role === 'farmer' ? '/auth/register/farmer' : '/auth/register/customer';
    return request(endpoint, { method: 'POST', body: JSON.stringify({ ...payload, role }) });
  },
  loginAccount: (portal, payload) => {
    const endpoint = portal && portal !== 'general' ? `/auth/login/${portal}` : '/auth/login';
    return request(endpoint, { method: 'POST', body: JSON.stringify(payload) });
  },
  logoutAccount: () => request('/auth/logout', { method: 'POST' }),
  getCurrentUser: () => request('/auth/me'),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (payload) =>
    request('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),

  // Protected Role Dashboards
  getCustomerDashboard: () => request('/dashboard/customer'),
  getFarmerDashboard: () => request('/dashboard/farmer'),
  getUploadConfig: () => request('/dashboard/farmer/upload-config'),
  uploadFarmerImages: async (files) => {
    const token = localStorage.getItem('ffp_token');
    const formData = new FormData();
    for (const file of files) {
      formData.append('images', file);
    }
    const response = await fetch(`${API_BASE}/dashboard/farmer/upload-images`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Image upload failed');
    }
    return data;
  },
  createFarmerProduct: (payload) =>
    request('/dashboard/farmer/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateFarmerProduct: (productId, payload) =>
    request(`/dashboard/farmer/products/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteFarmerProduct: (productId) =>
    request(`/dashboard/farmer/products/${productId}`, { method: 'DELETE' }),
  updateFarmerOrderStatus: (orderId, status, reason = '') =>
    request(`/dashboard/farmer/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    }),
  createFarmerHarvest: (payload) =>
    request('/dashboard/farmer/harvests', { method: 'POST', body: JSON.stringify(payload) }),
  updateFarmerHarvestStatus: (harvestId, status) =>
    request(`/dashboard/farmer/harvests/${harvestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  replyToFarmerReview: (reviewId, reply) =>
    request(`/dashboard/farmer/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply }),
    }),
  markFarmerNotificationsRead: (notificationId) =>
    request('/dashboard/farmer/notifications/read', {
      method: 'PATCH',
      body: JSON.stringify({ notificationId }),
    }),
  updateFarmerProfile: (payload) =>
    request('/dashboard/farmer/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  getAdminDashboard: () => request('/dashboard/admin'),
  toggleVerifyFarmer: (profileId) =>
    request(`/dashboard/admin/farmers/${profileId}/verify`, { method: 'PATCH' }),
  approveRejectProduct: (productId, approvalStatus, note = '') =>
    request(`/dashboard/admin/products/${productId}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus, note }),
    }),
  updateCustomerStatus: (customerId, status) =>
    request(`/dashboard/admin/customers/${customerId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  resolveAdminComplaint: (complaintId, status, adminResolutionNote = '') =>
    request(`/dashboard/admin/complaints/${complaintId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminResolutionNote }),
    }),
  broadcastAdminNotification: (payload) =>
    request('/dashboard/admin/notifications/broadcast', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAdminSalesReport: (params = {}) => {
    const query = new URLSearchParams();
    if (params.startDate) query.set('startDate', params.startDate);
    if (params.endDate) query.set('endDate', params.endDate);
    if (params.category && params.category !== 'all') query.set('category', params.category);
    const qs = query.toString();
    return request(`/dashboard/admin/reports${qs ? `?${qs}` : ''}`);
  },
};
