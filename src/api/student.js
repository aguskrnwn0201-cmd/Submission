import { apiRequest } from './client.js'

export const studentApi = {
  verifyPin: (pin) => apiRequest('/api/tugas/pin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  }),
  clearPin: () => apiRequest('/api/tugas/ganti-kelas', { method: 'POST' }),
  loginName: (name) => apiRequest('/api/tugas/login-siswa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }),
  getDashboard: () => apiRequest('/api/tugas/dashboard'),
  getAssignments: () => apiRequest('/api/tugas'),
  getAssignment: (id) => apiRequest(`/api/tugas/${id}`),
  logout: () => apiRequest('/api/tugas/logout-siswa', { method: 'POST' }),
}
