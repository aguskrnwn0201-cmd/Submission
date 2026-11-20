import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'

export default function TeacherPlaceholder() {
  const [role, setRole] = useState('guru')
  const [credential, setCredential] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
  }

  return (
    <main className="auth-page auth-page--staff">
      <header className="auth-header">
        <div className="brand-mark brand-mark--staff" aria-hidden="true">L</div>
        <div>
          <strong>Lab Management</strong>
          <span>Portal pengelola</span>
        </div>
      </header>

      <section className="auth-card" aria-labelledby="staff-login-title">
        <div className="role-tabs" role="tablist" aria-label="Pilih peran">
          <button type="button" role="tab" aria-selected={role === 'guru'} className={role === 'guru' ? 'active' : ''} onClick={() => setRole('guru')}>Guru</button>
          <button type="button" role="tab" aria-selected={role === 'teknisi'} className={role === 'teknisi' ? 'active' : ''} onClick={() => setRole('teknisi')}>Teknisi</button>
        </div>

        <h1 id="staff-login-title">Masuk sebagai {role === 'guru' ? 'Guru' : 'Teknisi'}</h1>
        <p className="auth-lead">
          {role === 'guru'
            ? 'Masukkan token untuk mengelola tugas dan penilaian.'
            : 'Masukkan akun yang telah diberikan admin untuk mengelola sistem.'}
        </p>

        <form onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="staff-credential">
            {role === 'guru' ? 'Token guru' : 'Nama pengguna atau email'}
          </label>
          <input
            id="staff-credential"
            className="text-input"
            type={role === 'guru' ? 'password' : 'text'}
            value={credential}
            placeholder={role === 'guru' ? 'Masukkan token' : 'Contoh: teknisi@lab.sch.id'}
            onChange={(event) => setCredential(event.target.value)}
            autoComplete={role === 'guru' ? 'current-password' : 'username'}
          />

          {role === 'teknisi' && (
            <>
              <label className="field-label" htmlFor="staff-password">Kata sandi</label>
              <input id="staff-password" className="text-input" type="password" placeholder="Masukkan kata sandi" autoComplete="current-password" />
            </>
          )}

          <Button type="submit" variant="primary" className="button--full" disabled={!credential.trim()}>
            Masuk
          </Button>
        </form>

        <div className="auth-switch">
          <span>Membuka sebagai siswa?</span>
          <Link to="/siswa">Masuk dengan PIN</Link>
        </div>
      </section>
    </main>
  )
}
