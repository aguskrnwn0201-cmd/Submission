import { getErrorMessage } from '../lib/errors.js'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

async function parseResponse(response) {
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) return response.json()
  return response.text()
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {})
  if (!(options.body instanceof FormData)) headers.set('Accept', 'application/json')

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  })

  let data
  try {
    data = await parseResponse(response)
  } catch {
    data = null
  }

  if (!response.ok) {
    if (response.status === 401) {
      const target = path.startsWith('/api/tugas-admin') ? '/guru' : '/siswa'
      if (window.location.pathname !== target) window.location.assign(target)
    }

    const fieldErrors = data?.errors || {}
    const message = data?.message
      ? getErrorMessage({ status: response.status, message: data.message })
      : getErrorMessage({ status: response.status })
    throw new ApiError(response.status, message, fieldErrors)
  }

  return data
}

export function upload(path, formData, onProgress, token = '') {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE}${path}`)
    xhr.withCredentials = true
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    })

    xhr.addEventListener('load', () => {
      let data = null
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null
      } catch {
        data = null
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data)
      } else {
        const status = xhr.status
        if (status === 401) {
          const target = path.startsWith('/api/tugas-admin') ? '/guru' : '/siswa'
          if (window.location.pathname !== target) window.location.assign(target)
        }
        const message = data?.message
          ? getErrorMessage({ status, message: data.message })
          : getErrorMessage({ status })
        reject(new ApiError(status, message, data?.errors || {}))
      }
    })

    xhr.addEventListener('error', () => {
      reject(new ApiError(0, 'Tidak dapat terhubung ke server. Periksa koneksi Anda.'))
    })

    xhr.send(formData)
  })
}
