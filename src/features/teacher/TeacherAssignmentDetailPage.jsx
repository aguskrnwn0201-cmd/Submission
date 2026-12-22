import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Badge from '../../components/Badge.jsx'
import Button from '../../components/Button.jsx'
import Modal from '../../components/Modal.jsx'
import Toast from '../../components/Toast.jsx'
import { useSession } from '../../hooks/useSession.js'
import { teacherApi } from '../../api/teacher.js'
import { useRealtime } from '../../hooks/useRealtime.js'

const DUMMY_DETAIL = {
  id: 101,
  title: 'Laporan Jaringan LAN',
  subject_name: 'Jaringan Dasar',
  class_name: 'XII-TKJ-1',
  deadline: '2027-01-10T15:00:00',
  description: 'Susun laporan konfigurasi jaringan LAN beserta skema topologi dan hasil pengujian.',
  is_active: true,
  allow_student_download: true,
  submissions: [
    { id: 201, student_name: 'Alya Putri', file_name: 'laporan-alya.pdf', file_ext: 'pdf', file_size: 420000, submitted_at: '2026-12-18T10:20:00', status: 'graded', grade: 92, feedback: 'Laporan lengkap.', continued_from_previous: true },
    { id: 202, student_name: 'Bima Saputra', file_name: 'laporan-bima.docx', file_ext: 'docx', file_size: 510000, submitted_at: '2026-12-18T11:05:00', status: 'submitted', grade: null, feedback: null, continued_from_previous: false },
    { id: 203, student_name: 'Citra Dewi', file_name: 'laporan-citra.zip', file_ext: 'zip', file_size: 980000, submitted_at: '2026-12-18T12:10:00', status: 'submitted', grade: null, feedback: null },
  ],
}

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export default function TeacherAssignmentDetailPage() {
  const { id } = useParams()
  const { teacherToken } = useSession()
  const [assignment, setAssignment] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('semua')
  const [grading, setGrading] = useState(null)
  const [grade, setGrade] = useState('')
  const [feedback, setFeedback] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [reopenOpen, setReopenOpen] = useState(false)
  const [reopenDeadline, setReopenDeadline] = useState('')
  const [allowResubmitAll, setAllowResubmitAll] = useState(false)
  const [unlocking, setUnlocking] = useState(null)
  const [durationMinutes, setDurationMinutes] = useState(1440)
  const [toast, setToast] = useState(null)
  const [realtimeVersion, setRealtimeVersion] = useState(0)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const data = await teacherApi.getAssignment(id, teacherToken)
        if (!active) return
        const assignmentData = data.assignment || data
        const submissionRows = data.submissions || data.assignment?.submissions || []
        setAssignment(assignmentData && typeof assignmentData === 'object' ? assignmentData : null)
        setSubmissions(Array.isArray(submissionRows) ? submissionRows.filter(Boolean) : [])
      } catch (error) {
        if (!active) return
        if (teacherToken === 'guru-demo') {
          setAssignment(DUMMY_DETAIL)
          setSubmissions(DUMMY_DETAIL.submissions)
        } else {
          setToast({ tone: 'error', message: error.message })
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    if (teacherToken) load()
    return () => { active = false }
  }, [id, teacherToken, realtimeVersion])

  useRealtime({
    channels: [`assignments.${id}`],
    events: ['submission.created', 'assignment.updated'],
    enabled: Boolean(teacherToken && id),
    onEvent: (eventName, payload) => {
      setRealtimeVersion((value) => value + 1)
      if (eventName === 'submission.created') {
        setToast({ tone: 'success', message: `${payload?.student_name || 'Siswa'} mengumpulkan tugas.` })
      }
    },
    onReconnect: () => setRealtimeVersion((value) => value + 1),
  })

  const filtered = useMemo(() => submissions.filter((item) => {
    if (filter === 'dinilai' && item.status !== 'graded') return false
    if (filter === 'belum' && item.status === 'graded') return false
    const query = search.trim().toLowerCase()
    return !query || item.student_name?.toLowerCase().includes(query) || item.file_name?.toLowerCase().includes(query)
  }), [submissions, search, filter])

  if (!teacherToken) return <Navigate to="/guru" replace />

  function openGrade(submission) {
    setGrading(submission)
    setGrade(submission.grade ?? '')
    setFeedback(submission.feedback || '')
  }

  async function saveGrade(event) {
    event.preventDefault()
    const numericGrade = Number(grade)
    if (!Number.isFinite(numericGrade) || numericGrade < 0 || numericGrade > 100) return
    try {
      if (teacherToken !== 'guru-demo') {
        await teacherApi.gradeSubmission(grading.id, teacherToken, numericGrade, feedback)
      }
      setSubmissions((current) => current.map((item) => item.id === grading.id
        ? { ...item, grade: numericGrade, feedback, status: 'graded' }
        : item))
      setToast({ tone: 'success', message: 'Nilai dan feedback berhasil disimpan.' })
      setGrading(null)
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  async function toggleAccess() {
    try {
      let nextActive = !assignment.is_active
      if (teacherToken !== 'guru-demo') {
        const response = await teacherApi.toggleAccess(id, teacherToken)
        nextActive = response.is_active ?? nextActive
      }
      setAssignment((current) => ({ ...current, is_active: nextActive }))
      setToast({ tone: 'success', message: nextActive ? 'Akses tugas dibuka.' : 'Akses tugas ditutup.' })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  async function toggleDownload() {
    try {
      let nextAllowed = !assignment.allow_student_download
      if (teacherToken !== 'guru-demo') {
        const response = await teacherApi.toggleStudentDownload(id, teacherToken)
        nextAllowed = response.allow_student_download ?? nextAllowed
      }
      setAssignment((current) => ({ ...current, allow_student_download: nextAllowed }))
      setToast({ tone: 'success', message: nextAllowed ? 'Siswa dapat mengunduh soal.' : 'Unduhan soal untuk siswa dinonaktifkan.' })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  async function confirmDeleteSubmission() {
    try {
      if (teacherToken !== 'guru-demo') await teacherApi.deleteSubmission(deleting.id, teacherToken)
      setSubmissions((current) => current.filter((item) => item.id !== deleting.id))
      setToast({ tone: 'success', message: 'Submission berhasil dihapus beserta filenya.' })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    } finally {
      setDeleting(null)
    }
  }

  async function download(method, submissionId) {
    try {
      if (teacherToken === 'guru-demo') {
        setToast({ tone: 'info', message: 'Unduhan hanya aktif saat terhubung ke backend.' })
        return
      }
      await (submissionId ? teacherApi.downloadSubmission(submissionId, teacherToken) : teacherApi[method](id, teacherToken))
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  async function confirmReopen(event) {
    event.preventDefault()
    if (!reopenDeadline) return
    if (new Date(reopenDeadline).getTime() <= Date.now()) {
      setToast({ tone: 'error', message: 'Deadline baru harus setelah waktu sekarang.' })
      return
    }
    try {
      let response = null
      if (teacherToken !== 'guru-demo') {
        response = await teacherApi.reopenAssignment(id, teacherToken, reopenDeadline, allowResubmitAll)
      }
      const nextDeadline = response?.deadline || new Date(reopenDeadline).toISOString()
      setAssignment((current) => ({ ...current, deadline: nextDeadline, is_active: true }))
      setReopenOpen(false)
      setAllowResubmitAll(false)
      setToast({ tone: 'success', message: 'Tugas dibuka kembali pada round baru.' })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  async function unlockSubmission() {
    if (!unlocking) return
    try {
      if (teacherToken !== 'guru-demo') {
        await teacherApi.toggleSubmissionResubmission(unlocking.id, teacherToken, true, durationMinutes)
      }
      const until = new Date(Date.now() + durationMinutes * 60000).toISOString()
      setSubmissions((current) => current.map((item) => item.id === unlocking.id
        ? { ...item, can_resubmit: true, can_resubmit_until: until }
        : item))
      setToast({ tone: 'success', message: 'Jendela upload ulang siswa berhasil dibuka.' })
      setUnlocking(null)
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  async function lockSubmission(submission) {
    try {
      if (teacherToken !== 'guru-demo') {
        await teacherApi.toggleSubmissionResubmission(submission.id, teacherToken, false)
      }
      setSubmissions((current) => current.map((item) => item.id === submission.id
        ? { ...item, can_resubmit: false, can_resubmit_until: null }
        : item))
      setToast({ tone: 'success', message: 'Jendela upload ulang siswa dikunci.' })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  if (loading) return <main className="teacher-page"><section className="empty-state"><p>Memuat detail tugas…</p></section></main>

  return (
    <main className="teacher-page">
      <Link className="back-link" to="/guru/dashboard">← Kembali ke daftar tugas</Link>
      <header className="teacher-detail-header">
        <div>
          {assignment?.series_label && <span className="series-label">{assignment.series_label}</span>}
          <h1>{assignment?.title || 'Detail tugas'}</h1>
          <p>{assignment?.subject_name} · {assignment?.class_name}</p>
        </div>
        <div className="toggle-actions">
          <Button type="button" variant="secondary" onClick={toggleAccess}>{assignment?.is_active ? 'Tutup akses' : 'Buka akses'}</Button>
          <Button type="button" variant="secondary" onClick={toggleDownload}>{assignment?.allow_student_download ? 'Matikan unduh soal' : 'Izinkan unduh soal'}</Button>
          <Button type="button" variant="secondary" onClick={() => setReopenOpen(true)}>Reopen tugas</Button>
          <Link className="button button--secondary" to={`/guru/tugas/baru?lanjutan=${id}`}>Buat lanjutan</Link>
        </div>
      </header>

      {assignment?.description && <section className="teacher-detail-card"><h2>Deskripsi</h2><p>{assignment.description}</p></section>}

      <section className="submission-summary">
        <div><small>Deadline</small><strong>{formatDate(assignment?.deadline)}</strong></div>
        <div><small>Terkumpul</small><strong>{submissions.length}</strong></div>
        <div><small>Sudah dinilai</small><strong>{submissions.filter((item) => item.status === 'graded').length}</strong></div>
      </section>

      <section className="submission-toolbar">
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau file" aria-label="Cari submission" />
        <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter submission"><option value="semua">Semua status</option><option value="belum">Belum dinilai</option><option value="dinilai">Sudah dinilai</option></select>
        <Button type="button" variant="secondary" onClick={() => download('downloadZip')}>Unduh ZIP</Button>
        <Button type="button" variant="secondary" onClick={() => download('exportExcel')}>Ekspor XLS</Button>
      </section>

      {filtered.length === 0 ? <section className="empty-state"><h2>Tidak ada submission</h2><p>Belum ada hasil yang cocok dengan pencarian atau filter.</p></section> : (
        <section className="submission-table-wrap">
          <table className="submission-table">
            <thead><tr><th>Nama</th><th>File</th><th>Waktu</th><th>Status</th><th>Nilai</th><th>Aksi</th></tr></thead>
            <tbody>{filtered.map((submission) => (
              <tr key={submission.id}>
                <td data-label="Nama"><strong>{submission.student_name}</strong></td>
                <td data-label="File">{submission.file_name}</td>
                <td data-label="Waktu">{formatDate(submission.submitted_at)}</td>
                <td data-label="Status">
                  <div className="status-stack">
                    <Badge status={submission.status === 'graded' ? 'graded' : 'submitted'}>{submission.status === 'graded' ? 'Dinilai' : 'Terkumpul'}</Badge>
                    {submission.can_resubmit && submission.can_resubmit_until && <Badge status="resubmit">Resubmit dibuka</Badge>}
                    {submission.continued_from_previous && <Badge status="resubmit">Ada dari pertemuan sebelumnya</Badge>}
                  </div>
                </td>
                <td data-label="Nilai">{submission.grade ?? '-'}</td>
                <td data-label="Aksi">
                  <div className="submission-actions">
                    <Button type="button" variant="secondary" onClick={() => openGrade(submission)}>Nilai</Button>
                    <Button type="button" variant="secondary" onClick={() => download(null, submission.id)}>Unduh</Button>
                    {submission.can_resubmit
                      ? <Button type="button" variant="secondary" onClick={() => lockSubmission(submission)}>Kunci resubmit</Button>
                      : <Button type="button" variant="secondary" onClick={() => setUnlocking(submission)}>Buka resubmit</Button>}
                    <Button type="button" variant="danger" onClick={() => setDeleting(submission)}>Hapus</Button>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}

      <Modal open={Boolean(grading)} title={`Beri nilai · ${grading?.student_name || ''}`} onClose={() => setGrading(null)}>
        <form onSubmit={saveGrade} className="grade-form">
          <label>Nilai (0–100)<input type="number" min="0" max="100" value={grade} onChange={(event) => setGrade(event.target.value)} required /></label>
          <label>Feedback (maks. 500 karakter)<textarea maxLength="500" rows="5" value={feedback} onChange={(event) => setFeedback(event.target.value)} /></label>
          <div className="button-row modal-actions"><Button type="button" variant="secondary" onClick={() => setGrading(null)}>Batal</Button><Button type="submit" variant="primary">Simpan nilai</Button></div>
        </form>
      </Modal>

      <Modal open={Boolean(deleting)} title="Hapus submission?" description={`File milik ${deleting?.student_name || 'siswa'} beserta data submission akan dihapus permanen.`} onClose={() => setDeleting(null)}>
        <div className="button-row modal-actions"><Button type="button" variant="secondary" onClick={() => setDeleting(null)}>Batal</Button><Button type="button" variant="danger" onClick={confirmDeleteSubmission}>Ya, hapus</Button></div>
      </Modal>

      <Modal open={reopenOpen} title="Reopen tugas" description="Tugas akan dibuka kembali sebagai round baru dengan deadline baru." onClose={() => setReopenOpen(false)}>
        <form onSubmit={confirmReopen} className="grade-form">
          <label>Deadline baru<input type="datetime-local" value={reopenDeadline} onChange={(event) => setReopenDeadline(event.target.value)} required /></label>
          <label className="checkbox-label"><input type="checkbox" checked={allowResubmitAll} onChange={(event) => setAllowResubmitAll(event.target.checked)} /> Izinkan semua siswa upload ulang pada round ini</label>
          <div className="button-row modal-actions"><Button type="button" variant="secondary" onClick={() => setReopenOpen(false)}>Batal</Button><Button type="submit" variant="primary">Reopen tugas</Button></div>
        </form>
      </Modal>

      <Modal open={Boolean(unlocking)} title={`Buka resubmit · ${unlocking?.student_name || ''}`} description="Pilih durasi akses upload ulang untuk siswa ini." onClose={() => setUnlocking(null)}>
        <div className="grade-form">
          <label>Durasi (menit)<input type="number" min="1" max="10080" value={durationMinutes} onChange={(event) => setDurationMinutes(Math.min(10080, Math.max(1, Number(event.target.value))))} /></label>
          <p>Default 1440 menit (24 jam). Maksimal 10080 menit (7 hari).</p>
          <div className="button-row modal-actions"><Button type="button" variant="secondary" onClick={() => setUnlocking(null)}>Batal</Button><Button type="button" variant="primary" onClick={unlockSubmission}>Buka resubmit</Button></div>
        </div>
      </Modal>

      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />
    </main>
  )
}
