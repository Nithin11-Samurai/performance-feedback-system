import { api } from './api';

export async function listUsers(params = {}) {
  const { data } = await api.get('/users', { params });
  return data.data.users;
}

export async function getUser(userId) {
  const { data } = await api.get(`/users/${userId}`);
  return data.data.user;
}

export async function getMyDirectReports() {
  const { data } = await api.get('/users/me/direct-reports');
  return data.data.reports;
}

export async function getDirectReportsOf(userId) {
  const { data } = await api.get(`/users/${userId}/direct-reports`);
  return data.data.reports;
}

export async function updateUser(userId, updates) {
  const { data } = await api.patch(`/users/${userId}`, updates);
  return data.data.user;
}

export async function deactivateUser(userId) {
  const { data } = await api.patch(`/users/${userId}/deactivate`);
  return data.data.user;
}

export async function reactivateUser(userId) {
  const { data } = await api.patch(`/users/${userId}/reactivate`);
  return data.data.user;
}

export async function listDepartments() {
  const { data } = await api.get('/users/meta/departments');
  return data.data.departments;
}
