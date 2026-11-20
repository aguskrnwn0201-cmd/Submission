import { apiRequest } from './client.js'

export const teacherApi = {
  getAssignments: (token) => apiRequest('/api/tugas-admin', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }),
  getMeta: (token) => apiRequest('/api/tugas-admin/meta', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }),
}
