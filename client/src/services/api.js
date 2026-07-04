import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Auth ──
export const registerUser  = (data) => API.post('/auth/register', data);
export const loginUser     = (data) => API.post('/auth/login', data);
export const getMe         = ()     => API.get('/auth/me');

// ── Users ──
export const getProfile        = ()     => API.get('/users/profile');
export const updateProfile     = (data) => API.put('/users/profile', data);
export const getDashboardStats = ()     => API.get('/users/stats');
export const toggleAvailability= (data) => API.put('/users/availability', data);
export const updateLocation    = (data) => API.put('/users/location', data);

// ── Blood Requests ──
export const createRequest    = (data) => API.post('/requests', data);
export const getAllRequests    = ()     => API.get('/requests');
export const getRequestById   = (id)   => API.get(`/requests/${id}`);
export const acceptRequest    = (id)   => API.put(`/requests/${id}/accept`);
export const updateStatus     = (id, data) => API.put(`/requests/${id}/status`, data);
export const cancelRequest    = (id)   => API.delete(`/requests/${id}`);

// ── Donors (public) ──
export const getDonors = (params) => API.get('/donors', { params });

// ── Donations ──
export const getDonations  = ()         => API.get('/donations');
export const getDonationByRequest = (requestId) => API.get(`/donations/by-request/${requestId}`);
export const rateDonation  = (id, data) => API.post(`/donations/${id}/rate`, data);

export default API;
