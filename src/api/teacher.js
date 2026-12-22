import { apiRequest, upload } from './client.js'

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export const teacherApi = {
  getAssignments: (token) => apiRequest('/api/tugas-admin', { headers: authHeaders(token) }),
  getMeta: (token) => apiRequest('/api/tugas-admin/meta', { headers: authHeaders(token) }),
  getAssignment: (id, token) => apiRequest(`/api/tugas-admin/${id}`, { headers: authHeaders(token) }),
  createAssignment: (token, values, attachment, onProgress) => {
    const formData = new FormData()
    Object.entries(values).forEach(([key, value]) => {
      if (Array.isArray(value)) value.forEach((item) => formData.append(`${key}[]`, item))
      else if (value !== '' && value != null) formData.append(key, value)
    })
    if (attachment) formData.append('attachment', attachment)
    return upload('/api/tugas-admin', formData, onProgress, token)
  },
  updateAssignment: (id, token, values, attachment) => {
    const formData = new FormData()
    Object.entries(values).forEach(([key, value]) => {
      if (Array.isArray(value)) value.forEach((item) => formData.append(`${key}[]`, item))
      else if (value !== '' && value != null) formData.append(key, value)
    })
    if (attachment) formData.append('attachment', attachment)
    return apiRequest(`/api/tugas-admin/${id}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: formData,
    })
  },
  deleteAssignment: (id, token) => apiRequest(`/api/tugas-admin/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }),
  toggleAccess: (id, token) => apiRequest(`/api/tugas-admin/${id}/toggle-access`, {
    method: 'PATCH', headers: authHeaders(token),
  }),
  toggleStudentDownload: (id, token) => apiRequest(`/api/tugas-admin/${id}/toggle-student-download`, {
    method: 'PATCH', headers: authHeaders(token),
  }),
  reopenAssignment: (id, token, deadline, allowResubmit) => apiRequest(`/api/tugas-admin/${id}/reopen`, {
    method: 'POST',
    headers: { ...authHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ deadline: new Date(deadline).toISOString(), allow_resubmit: allowResubmit }),
  }),
  gradeSubmission: (submissionId, token, grade, feedback) => apiRequest(`/api/tugas-admin/submission/${submissionId}/grade`, {
    method: 'POST',
    headers: { ...authHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ grade: Number(grade), feedback }),
  }),
  deleteSubmission: (submissionId, token) => apiRequest(`/api/tugas-admin/submission/${submissionId}`, {
    method: 'DELETE', headers: authHeaders(token),
  }),
  downloadFile: async (path, token, fallbackName = 'unduhan') => {
    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || ''}${path}`, {
      credentials: 'include', headers: authHeaders(token),
    })
    if (!response.ok) {
      if (response.status === 401) {
        window.location.assign('/guru')
        throw new Error('Sesi guru berakhir. Masukkan token lagi.')
      }
      if (response.status === 403) throw new Error('Anda tidak memiliki izin untuk mengunduh file ini.')
      if (response.status === 404) throw new Error('File tidak ditemukan.')
      throw new Error('File tidak dapat diunduh.')
    }
    const blob = await response.blob()
    const disposition = response.headers.get('content-disposition') || ''
    const match = disposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i)
    const name = decodeURIComponent(match?.[1] || match?.[2] || fallbackName)
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = name
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  },
  downloadSubmission: (submissionId, token) => {
    return teacherApi.downloadFile(`/api/tugas-admin/submission/${submissionId}/download`, token, 'submission')
  },
  downloadZip: (id, token) => {
    return teacherApi.downloadFile(`/api/tugas-admin/${id}/download-zip`, token, 'submission.zip')
  },
  exportExcel: (id, token) => {
    return teacherApi.downloadFile(`/api/tugas-admin/${id}/export-excel`, token, 'rekap-nilai.xls')
  },
  getRoster: (className, token) => apiRequest(`/api/tugas-admin/kelas/${encodeURIComponent(className)}/siswa`, { headers: authHeaders(token) }),
  addStudent: (className, token, name) => apiRequest(`/api/tugas-admin/kelas/${encodeURIComponent(className)}/siswa`, {
    method: 'POST', headers: { ...authHeaders(token), 'Content-Type': 'application/json' }, body: JSON.stringify({ name }),
  }),
  importStudents: (className, token, names) => apiRequest(`/api/tugas-admin/kelas/${encodeURIComponent(className)}/siswa/import`, {
    method: 'POST', headers: { ...authHeaders(token), 'Content-Type': 'application/json' }, body: JSON.stringify({ names }),
  }),
  updateStudent: (studentId, token, name) => apiRequest(`/api/tugas-admin/siswa/${studentId}`, {
    method: 'PUT', headers: { ...authHeaders(token), 'Content-Type': 'application/json' }, body: JSON.stringify({ name }),
  }),
  deleteStudent: (studentId, token) => apiRequest(`/api/tugas-admin/siswa/${studentId}`, {
    method: 'DELETE', headers: authHeaders(token),
  }),
  toggleSubmissionResubmission: (submissionId, token, allow, durationMinutes = 1440) => apiRequest(`/api/tugas-admin/submission/${submissionId}/resubmission`, {
    method: 'PATCH',
    headers: { ...authHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ allow, duration_minutes: durationMinutes }),
  }),
  createContinuation: (previousId, token, values, attachment, onProgress) => {
    const formData = new FormData()
    Object.entries(values).forEach(([key, value]) => {
      if (value !== '' && value != null) formData.append(key, value)
    })
    if (attachment) formData.append('attachment', attachment)
    return upload(`/api/tugas-admin/${previousId}/continuation`, formData, onProgress, token)
  },
}
