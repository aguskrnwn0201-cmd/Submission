import { apiRequest, upload } from './client.js'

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
  submit: (id, file, onProgress) => {
    const formData = new FormData()
    formData.append('file', file)
    return upload(`/api/tugas/${id}/submit`, formData, onProgress)
  },
  getMySubmission: (id) => apiRequest(`/api/tugas/${id}/my-submission`, {
    method: 'POST',
  }),
  downloadAttachment: (id) => {
    window.location.assign(`${import.meta.env.VITE_API_BASE_URL || ''}/api/tugas/${id}/download-attachment`)
  },
  downloadOwnSubmission: async (id) => {
    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || ''}/api/tugas/${id}/my-submission/download`, {
      method: 'POST',
      credentials: 'include',
    })
    if (!response.ok) throw new Error('Jawaban tidak dapat diunduh.')
    const blob = await response.blob()
    const disposition = response.headers.get('content-disposition') || ''
    const match = disposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i)
    const fileName = decodeURIComponent(match?.[1] || match?.[2] || 'jawaban-tugas')
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  },
  logout: () => apiRequest('/api/tugas/logout-siswa', { method: 'POST' }),
}
