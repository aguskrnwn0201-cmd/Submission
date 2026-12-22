import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Badge from '../../components/Badge.jsx'
import Button from '../../components/Button.jsx'
import Modal from '../../components/Modal.jsx'
import Toast from '../../components/Toast.jsx'
import { useSession } from '../../hooks/useSession.js'
import { useRealtime } from '../../hooks/useRealtime.js'
import { teacherApi } from '../../api/teacher.js'

const DUMMY_ASSIGNMENTS = [
  { id: 101, title: 'Laporan Jaringan LAN', subject_name: 'Jaringan Dasar', class_name: 'XII-TKJ-1', deadline: '2027-01-10T15:00:00', is_active: true, submissions_count: 18, graded_count: 12, series_label: 'Pertemuan 4' },
  { id: 102, title: 'Konfigurasi VLAN', subject_name: 'Administrasi Sistem', class_name: 'XII-TKJ-1', deadline: '2027-01-12T16:00:00', is_active: false, submissions_count: 9, graded_count: 4, series_label: 'Pertemuan 3' },
  { id: 103, title: 'Dokumentasi Instalasi Linux', subject_name: 'Sistem Operasi', class_name: 'XII-TKJ-2', deadline: '2026-11-18T12:00:00', is_active: true, submissions_count: 24, graded_count: 20, series_label: null },
]

function formatDeadline(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export default function TeacherDashboardPage() {
  const navigate = useNavigate()
  const { teacherToken, clearTeacherToken } = useSession()
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [classFilter, setClassFilter] = useState('semua')
  const [statusFilter, setStatusFilter] = useState('semua')
  const [deleting, setDeleting] = useState(null)
  const [toast, setToast] = useState(null)
  const [realtimeVersion, setRealtimeVersion] = useState(0)
  const [dashboardError, setDashboardError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setDashboardError('')
      try {
        const data = await teacherApi.getAssignments(teacherToken)
        const rows = Array.isArray(data) ? data : data?.assignments
        if (active) setAssignments(Array.isArray(rows) ? rows.filter(Boolean) : [])
      } catch (error) {
        if (active) {
          setAssignments(teacherToken === 'guru-demo' ? DUMMY_ASSIGNMENTS : [])
          if (teacherToken !== 'guru-demo') {
            setDashboardError(error.message)
            setToast({ tone: 'error', message: error.message })
          }
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    if (teacherToken) load()
    return () => { active = false }
  }, [teacherToken, realtimeVersion])

  const classes = useMemo(() => ['semua', ...new Set(assignments.map((item) => item.class_name).filter(Boolean))], [assignments])
  const filtered = useMemo(() => assignments.filter((item) => {
    if (classFilter !== 'semua' && item.class_name !== classFilter) return false
    if (statusFilter === 'aktif' && item.is_active !== true) return false
    if (statusFilter === 'ditutup' && item.is_active !== false) return false
    return true
  }), [assignments, classFilter, statusFilter])

  const realtimeChannels = useMemo(() => assignments
    .map((item) => item.id ? `assignments.${item.id}` : null)
    .filter(Boolean), [assignments])

  useRealtime({
    channels: realtimeChannels,
    events: ['submission.created', 'assignment.updated'],
    enabled: Boolean(teacherToken),
    onEvent: (eventName, payload) => {
      setRealtimeVersion((value) => value + 1)
      if (eventName === 'submission.created') {
        setToast({ tone: 'success', message: `${payload?.student_name || 'Siswa'} mengumpulkan tugas baru.` })
      }
    },
    onReconnect: () => setRealtimeVersion((value) => value + 1),
  })

  if (!teacherToken) return <Navigate to="/guru" replace />

  function logout() {
    clearTeacherToken()
    navigate('/guru')
  }

  async function confirmDelete() {
    if (!deleting) return
    try {
      if (teacherToken !== 'guru-demo') await teacherApi.deleteAssignment(deleting.id, teacherToken)
      setAssignments((current) => current.filter((item) => item.id !== deleting.id))
      setToast({ tone: 'success', message: 'Tugas beserta file terkait berhasil dihapus.' })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    } finally {
      setDeleting(null)
    }
  }

  return (
    <main className="teacher-page">
      <header className="teacher-header">
        <div><span className="eyebrow">Portal guru</span><h1>Tugas kelas</h1></div>
        <div className="teacher-header-actions">
          <Link className="button button--primary" to="/guru/tugas/baru">+ Buat tugas</Link>
          <Link className="button button--secondary" to="/guru/kelas/XII-TKJ-1/siswa">Absensi siswa</Link>
          <Button type="button" variant="secondary" onClick={logout}>Keluar</Button>
        </div>
      </header>

      <section className="teacher-toolbar" aria-label="Filter tugas">
        <label>Kelas<select value={classFilter} onChange={(event) => setClassFilter(event.target.value)}>{classes.map((item) => <option key={item} value={item}>{item === 'semua' ? 'Semua kelas' : item}</option>)}</select></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="semua">Semua status</option><option value="aktif">Aktif</option><option value="ditutup">Ditutup</option></select></label>
      </section>

      {loading ? <section className="empty-state"><p>Memuat daftar tugas…</p></section> : dashboardError ? (
        <section className="empty-state" role="alert"><h2>Daftar tugas gagal dimuat</h2><p>{dashboardError}</p><Button type="button" variant="secondary" onClick={() => setRealtimeVersion((value) => value + 1)}>Coba lagi</Button></section>
      ) : filtered.length === 0 ? (
        <section className="empty-state"><h2>Belum ada tugas</h2><p>Buat tugas pertama untuk kelas Anda.</p><Link className="button button--primary" to="/guru/tugas/baru">Buat tugas</Link></section>
      ) : (
        <section className="teacher-assignment-list">
          {filtered.map((assignment) => (
            <article className="teacher-assignment-card" key={assignment.id}>
              <div>
                {assignment.series_label && <span className="series-label">{assignment.series_label}</span>}
                <h2><Link to={`/guru/tugas/${assignment.id}`}>{assignment.title}</Link></h2>
                <p>{assignment.subject_name} · {assignment.class_name}</p>
              </div>
              <div className="teacher-assignment-meta">
                <span><small>Deadline</small><strong>{formatDeadline(assignment.deadline)}</strong></span>
                <span><small>Pengumpulan</small><strong>{assignment.submissions_count ?? 0}</strong></span>
                <Badge status={assignment.is_active ? 'submitted' : 'closed'}>{assignment.is_active ? 'Aktif' : 'Ditutup'}</Badge>
              </div>
              <div className="teacher-card-actions">
                <Link className="button button--secondary" to={`/guru/tugas/${assignment.id}/edit`}>Edit</Link>
                <Button type="button" variant="danger" onClick={() => setDeleting(assignment)}>Hapus</Button>
              </div>
            </article>
          ))}
        </section>
      )}

      <Modal open={Boolean(deleting)} title="Hapus tugas?" description={`Tugas “${deleting?.title || ''}” beserta lampiran dan semua submission akan dihapus permanen.`} onClose={() => setDeleting(null)}>
        <div className="button-row modal-actions"><Button type="button" variant="secondary" onClick={() => setDeleting(null)}>Batal</Button><Button type="button" variant="danger" onClick={confirmDelete}>Ya, hapus</Button></div>
      </Modal>
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />
    </main>
  )
}
