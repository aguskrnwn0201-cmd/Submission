import { Link, Navigate, useParams } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import { useSession } from '../../hooks/useSession.js'

export default function AssignmentDetailPlaceholder() {
  const { id } = useParams()
  const { student } = useSession()
  if (!student) return <Navigate to="/siswa" replace />

  return (
    <main className="detail-page">
      <Link className="back-link" to="/siswa/dashboard">← Kembali ke dashboard</Link>
      <section className="detail-card">
        <span className="role-pill">Pertemuan {id}</span>
        <h1>Detail tugas {id}</h1>
        <p>Halaman upload, status, nilai, dan resubmit akan diselesaikan pada Fase 2.</p>
        <Button type="button" variant="primary">Belum dapat dikumpulkan</Button>
      </section>
    </main>
  )
}
