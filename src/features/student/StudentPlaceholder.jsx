import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Toast from '../../components/Toast.jsx'
import { useSession } from '../../hooks/useSession.js'

const DUMMY_STUDENTS = ['Alya Putri', 'Bima Saputra', 'Citra Dewi', 'Dimas Pratama', 'Rani Nurhaliza']

export default function StudentPlaceholder() {
  const navigate = useNavigate()
  const { setStudent } = useSession()
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const inputs = useRef([])

  function updateDigit(index, value) {
    const digit = value.replace(/\D/g, '').slice(-1)
    setDigits((current) => current.map((item, itemIndex) => itemIndex === index ? digit : item))
    setError('')
    if (digit && index < 5) inputs.current[index + 1]?.focus()
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) inputs.current[index - 1]?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const pin = digits.join('')
    const normalizedName = name.trim().toLowerCase().replace(/\s+/g, ' ')
    const studentName = DUMMY_STUDENTS.find((item) => item.toLowerCase() === normalizedName)

    setLoading(true)
    try {
      if (pin !== '123456') {
        setError('PIN salah atau kelas tidak ditemukan.')
        return
      }

      if (!studentName) {
        setError('Nama tidak ditemukan di kelas ini. Pastikan sesuai absensi.')
        return
      }

      setStudent({
        id: 1,
        name: studentName,
        class: { id: 1, name: 'XII-TKJ-1' },
      })
      navigate('/siswa/dashboard')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page auth-page--student">
      <header className="auth-header">
        <div className="brand-mark" aria-hidden="true">L</div>
        <div>
          <strong>Lab Management</strong>
          <span>Pengumpulan tugas</span>
        </div>
      </header>

      <section className="auth-card auth-card--pin" aria-labelledby="student-login-title">
        <div className="role-pill">Akses Siswa</div>
        <h1 id="student-login-title">Masuk ke kelas</h1>
        <p className="auth-lead">Masukkan PIN kelas dan nama lengkap sesuai daftar absensi.</p>

        <form onSubmit={handleSubmit}>
          <fieldset className="pin-fieldset">
            <legend>PIN kelas</legend>
            <div className="pin-grid">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => { inputs.current[index] = element }}
                  className="pin-input"
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  value={digit}
                  aria-label={`Digit PIN ${index + 1}`}
                  onChange={(event) => updateDigit(index, event.target.value)}
                  onKeyDown={(event) => handleKeyDown(index, event)}
                />
              ))}
            </div>
          </fieldset>

          <label className="field-label" htmlFor="student-full-name">Nama lengkap</label>
          <input
            id="student-full-name"
            className="text-input"
            type="text"
            value={name}
            maxLength="100"
            placeholder="Sesuaikan dengan daftar absensi"
            autoComplete="name"
            onChange={(event) => { setName(event.target.value); setError('') }}
          />

          <Button
            type="submit"
            variant="primary"
            className="button--full"
            isLoading={loading}
            disabled={digits.some((digit) => !digit) || !name.trim()}
          >
            Masuk dan lihat tugas
          </Button>
        </form>

        <div className="auth-switch">
          <span>Punya akses guru atau teknisi?</span>
          <Link to="/guru">Masuk di sini</Link>
        </div>
      </section>
      <Toast message={error} onClose={() => setError('')} />
    </main>
  )
}
