import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Badge from '../../components/Badge.jsx'
import Button from '../../components/Button.jsx'
import { useSession } from '../../hooks/useSession.js'
import { studentApi } from '../../api/student.js'
import { useRealtime } from '../../hooks/useRealtime.js'

const DUMMY_ASSIGNMENTS = [
  { id: 1, title: 'Laporan Jaringan LAN', subject_name: 'Jaringan Dasar', deadline: '2026-11-23T15:00:00', series_label: 'Pertemuan 4', status: 'not-submitted' },
  { id: 2, title: 'Konfigurasi VLAN', subject_name: 'Administrasi Sistem', deadline: '2026-11-21T16:00:00', series_label: 'Pertemuan 3', status: 'submitted' },
  { id: 3, title: 'Dokumentasi Instalasi Linux', subject_name: 'Sistem Operasi', deadline: '2026-11-18T12:00:00', series_label: null, status: 'graded', grade: 92 },
]

function formatDeadline(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date)
}

function statusLabel(assignment) {
  if (assignment.status === 'graded') return { tone: 'graded', text: `Dinilai · ${assignment.grade}` }
  if (assignment.status === 'submitted') return { tone: 'submitted', text: 'Terkumpul' }
  return { tone: 'not-submitted', text: 'Belum dikumpulkan' }
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { student, clearStudent } = useSession()
  const [filter, setFilter] = useState('semua')
  const [assignments, setAssignments] = useState(DUMMY_ASSIGNMENTS)
  const [realtimeVersion, setRealtimeVersion] = useState(0)
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setDashboardLoading(true)
      setDashboardError('')
      try {
        let data
        try {
          data = await studentApi.getDashboard()
        } catch {
          data = await studentApi.getAssignments()
        }
        if (active) {
          const rows = Array.isArray(data) ? data : data?.assignments
          setAssignments(Array.isArray(rows) ? rows.filter(Boolean) : DUMMY_ASSIGNMENTS)
        }
      } catch {
        if (active) {
          setAssignments(DUMMY_ASSIGNMENTS)
          setDashboardError('Gagal memuat tugas, menggunakan data lama.')
        }
      } finally {
        if (active) setDashboardLoading(false)
      }
    }
    if (student) load()
    return () => { active = false }
  }, [student, realtimeVersion])

  const filteredAssignments = useMemo(() => assignments.filter((assignment) => {
    if (filter === 'semua') return true
    return assignment.status === filter
  }), [assignments, filter])

  const classSlug = String(student?.class?.name || '')
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

  useRealtime({
    channels: classSlug ? [`class_assignments.${classSlug}`] : [],
    events: ['assignment.updated'],
    enabled: Boolean(student),
    onEvent: () => setRealtimeVersion((value) => value + 1),
    onReconnect: () => setRealtimeVersion((value) => value + 1),
  })

  if (!student) return <Navigate to="/siswa" replace />

  function logout() {
    clearStudent()
    navigate('/siswa')
  }

  return (
    <main className="student-dashboard">
      <header className="dashboard-header">
        <div>
          <span className="dashboard-class">{student.class?.name}</span>
          <h1>Halo, {student.name}</h1>
        </div>
        <Button variant="secondary" type="button" onClick={logout}>Keluar</Button>
      </header>

      <section className="dashboard-toolbar" aria-label="Filter tugas">
        <button type="button" className={filter === 'semua' ? 'active' : ''} onClick={() => setFilter('semua')}>Semua</button>
        <button type="button" className={filter === 'not-submitted' ? 'active' : ''} onClick={() => setFilter('not-submitted')}>Belum</button>
        <button type="button" className={filter === 'submitted' ? 'active' : ''} onClick={() => setFilter('submitted')}>Terkumpul</button>
        <button type="button" className={filter === 'graded' ? 'active' : ''} onClick={() => setFilter('graded')}>Dinilai</button>
      </section>

      {dashboardLoading ? (
        <section className="empty-state" aria-live="polite"><p>Memuat daftar tugas…</p></section>
      ) : dashboardError ? (
        <section className="empty-state" role="alert"><h2>Tugas belum dapat dimuat</h2><p>{dashboardError}</p><Button type="button" variant="secondary" onClick={() => setRealtimeVersion((value) => value + 1)}>Coba lagi</Button></section>
      ) : filteredAssignments.length === 0 ? (
        <section className="empty-state"><h2>Tidak ada tugas</h2><p>Tidak ada tugas pada filter ini.</p></section>
      ) : (
        <section className="assignment-grid">
          {filteredAssignments.map((assignment) => {
            const status = statusLabel(assignment)
            return (
              <Link className="assignment-card" key={assignment.id} to={`/siswa/tugas/${assignment.id}`}>
                {assignment.series_label && <span className="series-label">{assignment.series_label}</span>}
                <h2>{assignment.title}</h2>
                <p>{assignment.subject_name}</p>
                <div className="assignment-card-footer">
                  <span><small>Deadline</small>{formatDeadline(assignment.deadline)}</span>
                  <Badge status={status.tone}>{status.text}</Badge>
                </div>
              </Link>
            )
          })}
        </section>
      )}
    </main>
  )
}
