import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Toast from '../../components/Toast.jsx'
import { useSession } from '../../hooks/useSession.js'
import { teacherApi } from '../../api/teacher.js'

export default function TeacherPlaceholder() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { teacherToken, setTeacherToken } = useSession()
  const [credential, setCredential] = useState(searchParams.get('token') || teacherToken || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (teacherToken) navigate('/guru/dashboard', { replace: true })
  }, [navigate, teacherToken])

  async function handleSubmit(event) {
    event.preventDefault()
    const token = credential.trim()
    if (!token) return
    setLoading(true)
    setError('')

    if (token === 'guru-demo') {
      setTeacherToken(token)
      navigate('/guru/dashboard')
      return
    }

    try {
      await teacherApi.getAssignments(token)
      setTeacherToken(token)
      navigate('/guru/dashboard')
    } catch (apiError) {
      setError(apiError.status === 401
        ? 'Token guru tidak valid atau sesi sudah berakhir.'
        : apiError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page auth-page--staff">
      <header className="auth-header">
        <div className="brand-mark brand-mark--staff" aria-hidden="true">L</div>
        <div><strong>Lab Management</strong><span>Portal guru</span></div>
      </header>

      <section className="auth-card" aria-labelledby="teacher-login-title">
        <div className="role-pill">Akses guru</div>
        <h1 id="teacher-login-title">Masuk dengan token</h1>
        <p className="auth-lead">Gunakan token guru untuk mengelola tugas dan penilaian.</p>
        <form onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="teacher-token">Token guru</label>
          <input id="teacher-token" className="text-input" type="password" value={credential} onChange={(event) => setCredential(event.target.value)} placeholder="Masukkan token" autoComplete="current-password" />
          <Button type="submit" variant="primary" className="button--full" isLoading={loading} disabled={!credential.trim() || loading}>Masuk</Button>
        </form>
        <div className="auth-switch"><span>Membuka sebagai siswa?</span><Link to="/siswa">Masuk dengan PIN</Link></div>
      </section>
      <Toast message={error} onClose={() => setError('')} />
    </main>
  )
}
