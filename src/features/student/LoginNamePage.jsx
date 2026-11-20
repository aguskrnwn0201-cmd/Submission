import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Toast from '../../components/Toast.jsx'
import { useSession } from '../../hooks/useSession.js'

const DUMMY_STUDENTS = ['Alya Putri', 'Bima Saputra', 'Citra Dewi', 'Dimas Pratama', 'Rani Nurhaliza']

export default function LoginNamePage() {
  const navigate = useNavigate()
  const { studentClass, setStudent } = useSession()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  if (!studentClass) return <Navigate to="/siswa" replace />

  function submit(event) {
    event.preventDefault()
    const normalized = name.trim().toLowerCase().replace(/\s+/g, ' ')
    const match = DUMMY_STUDENTS.find((student) => student.toLowerCase() === normalized)

    if (!name.trim()) {
      setError('Nama lengkap wajib diisi.')
      return
    }

    if (!match) {
      setError('Nama tidak ditemukan di kelas ini. Pastikan sesuai absensi.')
      return
    }

    setStudent({ id: 1, name: match, class: studentClass })
    navigate('/siswa/dashboard')
  }

  return (
    <main className="auth-page auth-page--student">
      <header className="auth-header">
        <div className="brand-mark" aria-hidden="true">L</div>
        <div><strong>Lab Management</strong><span>{studentClass.name}</span></div>
      </header>

      <section className="auth-card" aria-labelledby="name-login-title">
        <div className="role-pill">Verifikasi identitas</div>
        <h1 id="name-login-title">Siapa nama kamu?</h1>
        <p className="auth-lead">Gunakan nama lengkap sesuai daftar absensi kelas.</p>
        <form onSubmit={submit}>
          <label className="field-label" htmlFor="student-name">Nama lengkap</label>
          <input
            id="student-name"
            className="text-input"
            value={name}
            maxLength="100"
            placeholder="Contoh: Alya Putri"
            autoComplete="name"
            onChange={(event) => { setName(event.target.value); setError('') }}
          />
          <Button type="submit" variant="primary" className="button--full" disabled={!name.trim()}>
            Buka dashboard
          </Button>
        </form>
        <Toast message={error} onClose={() => setError('')} />
      </section>
    </main>
  )
}
