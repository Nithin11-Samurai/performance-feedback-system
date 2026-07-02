import { api, setTokens, clearTokens } from './api';

export async function login(email, password) {
  const { data } = await api.post('/auth/login', { email, password });
  setTokens(data.data);
  localStorage.setItem('user', JSON.stringify(data.data.user));
  return data.data.user;
}

export async function logout() {
  const refreshToken = localStorage.getItem('refreshToken');
  try {
    await api.post('/auth/logout', { refreshToken });
  } finally {
    clearTokens();
  }
}

export async function fetchMe() {
  const { data } = await api.get('/auth/me');
  localStorage.setItem('user', JSON.stringify(data.data.user));
  return data.data.user;
}

export async function changePassword(currentPassword, newPassword) {
  const { data } = await api.post('/auth/change-password', { currentPassword, newPassword });
  return data;
}

// Admin-only: provision a new user account.
export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data.data.user;
}

export function getStoredUser() {
  const raw = localStorage.getItem('user');
  return raw ? JSON.parse(raw) : null;
}
