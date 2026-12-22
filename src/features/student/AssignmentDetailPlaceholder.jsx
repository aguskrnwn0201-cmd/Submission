import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Badge from '../../components/Badge.jsx'
import Button from '../../components/Button.jsx'
import Modal from '../../components/Modal.jsx'
import Toast from '../../components/Toast.jsx'
import { useSession } from '../../hooks/useSession.js'
import { useRealtime } from '../../hooks/useRealtime.js'
import { studentApi } from '../../api/student.js'

const DUMMY_ASSIGNMENTS = {
  1: { id: 1, title: 'Laporan Jaringan LAN', subject_name: 'Jaringan Dasar', description: 'Susun laporan konfigurasi jaringan LAN yang mencakup kebutuhan perangkat, skema topologi, konfigurasi IP, dan hasil pengujian konektivitas.', attachment_name: 'Instruksi-jaringan-lan.pdf', allow_student_download: true, has_attachment: true, is_active: true, deadline: '2027-01-10T15:00:00', series_label: 'Pertemuan 4', submissions: [{ student_name: 'Alya Putri', submitted_at: '2026-12-18T10:20:00' }, { student_name: 'Citra Dewi', submitted_at: '2026-12-18T11:05:00' }] },
  2: { id: 2, title: 'Konfigurasi VLAN', subject_name: 'Administrasi Sistem', description: 'Dokumentasikan proses pembuatan VLAN, penentuan port trunk/access, dan hasil pengujian antar VLAN.', attachment_name: 'Soal-VLAN.docx', allow_student_download: true, has_attachment: true, is_active: true, deadline: '2027-01-12T16:00:00', series_label: 'Pertemuan 3', submissions: [{ student_name: 'Alya Putri', submitted_at: '2026-12-18T09:30:00' }, { student_name: 'Bima Saputra', submitted_at: '2026-12-18T09:45:00' }] },
  3: { id: 3, title: 'Dokumentasi Instalasi Linux', subject_name: 'Sistem Operasi', description: 'Unggah dokumentasi proses instalasi Linux beserta tangkapan layar dan penjelasan langkah-langkahnya.', attachment_name: null, allow_student_download: false, has_attachment: false, is_active: true, deadline: '2026-11-18T12:00:00', series_label: null, submissions: [{ student_name: 'Alya Putri', submitted_at: '2026-11-17T14:10:00' }] },
}

const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'zip', 'rar']

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function formatCountdown(seconds) {
  const safe = Math.max(0, Number(seconds) || 0)
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  return hours > 0 ? `${hours}j ${minutes}m ${secs}d` : `${minutes}m ${secs}d`
}

export default function AssignmentDetailPlaceholder() {
  const { id } = useParams()
  const { student } = useSession()
  const [assignment, setAssignment] = useState(null)
  const [submission, setSubmission] = useState(null)
  const [loading, setLoading] = useState(true)
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [toast, setToast] = useState(null)
  const [confirmResubmit, setConfirmResubmit] = useState(false)
  const [now, setNow] = useState(0)
  const [realtimeVersion, setRealtimeVersion] = useState(0)
  const [uploadError, setUploadError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      const dummy = DUMMY_ASSIGNMENTS[id] || DUMMY_ASSIGNMENTS[1]
      try {
        const [assignmentData, submissionData] = await Promise.allSettled([
          studentApi.getAssignment(id),
          studentApi.getMySubmission(id),
        ])
        if (!active) return
        if (assignmentData.status === 'fulfilled') setAssignment(assignmentData.value)
        else setAssignment(dummy)
        if (submissionData.status === 'fulfilled') {
          const response = submissionData.value
          if (response?.exists && response.submission) {
            const submissionInfo = response.submission
            setSubmission({
              ...submissionInfo,
              can_resubmit_until: submissionInfo.can_resubmit_until
                || (submissionInfo.resubmit_window_left_seconds > 0
                  ? new Date(Date.now() + submissionInfo.resubmit_window_left_seconds * 1000).toISOString()
                  : null),
            })
          } else {
            setSubmission(null)
          }
        } else {
          const fallbackSubmission = id === '2'
            ? { id: 20, file_name: 'konfigurasi-vlan-alya.zip', file_size: 1048576, status: 'submitted', grade: null, feedback: null, submitted_at: '2026-12-18T09:30:00', can_resubmit: true, can_resubmit_until: '2027-01-20T23:59:59', resubmit_count: 0 }
            : id === '3'
              ? { id: 30, file_name: 'dokumentasi-linux.pdf', file_size: 734000, status: 'graded', grade: 92, feedback: 'Dokumentasi lengkap dan langkah-langkahnya jelas.', submitted_at: '2026-11-17T14:10:00', can_resubmit: false, can_resubmit_until: null, resubmit_count: 0 }
              : null
          setSubmission(fallbackSubmission)
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [id, realtimeVersion])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const deadlinePassed = assignment?.deadline && now > 0
    ? new Date(assignment.deadline).getTime() <= now
    : false

  const remainingSeconds = submission?.can_resubmit && submission?.can_resubmit_until && now > 0
    ? Math.max(0, Math.ceil((new Date(submission.can_resubmit_until).getTime() - now) / 1000))
    : 0

  const canResubmit = submission?.can_resubmit && remainingSeconds > 0
  const isSubmitted = Boolean(submission)
  const submissionGateAllows = canResubmit || (assignment?.is_active !== false && !deadlinePassed)

  useRealtime({
    channels: [`assignments.${id}`],
    events: ['assignment.updated'],
    enabled: Boolean(student && id),
    onEvent: (eventName, payload) => {
      setRealtimeVersion((value) => value + 1)
      const action = payload?.action
      if (action === 'graded') setToast({ tone: 'success', message: 'Nilai tugas diperbarui.' })
      if (action === 'resubmission_unlocked') setToast({ tone: 'info', message: 'Guru membuka kesempatan upload ulang.' })
      if (action === 'resubmission_locked') setToast({ tone: 'info', message: 'Guru menutup kesempatan upload ulang.' })
      if (action === 'access_changed') setToast({ tone: 'info', message: 'Status akses tugas diperbarui.' })
      if (action === 'download_access_changed') setToast({ tone: 'info', message: 'Izin unduh soal diperbarui.' })
    },
    onReconnect: () => setRealtimeVersion((value) => value + 1),
  })

  if (!student) return <Navigate to="/siswa" replace />

  function selectFile(event) {
    const selected = event.target.files?.[0] || null
    setFile(selected)
    setFileError('')
    if (!selected) return
    const extension = selected.name.split('.').pop()?.toLowerCase()
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setFileError('Tipe file tidak didukung. Gunakan PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, ZIP, atau RAR.')
      setFile(null)
      return
    }
    if (selected.size > 5 * 1024 * 1024) {
      setFileError('Ukuran file maksimal 5 MB.')
      setFile(null)
    }
  }

  async function uploadFile() {
    if (!file || fileError) return
    setUploading(true)
    setUploadError('')
    setProgress(0)
    setToast(null)
    try {
      const result = await studentApi.submit(id, file, setProgress)
      setSubmission({
        id: result.submission?.id,
        file_name: result.submission?.file_name || file.name,
        file_size: file.size,
        status: 'submitted',
        grade: null,
        feedback: null,
        submitted_at: result.submission?.submitted_at || new Date().toISOString(),
        can_resubmit: Boolean(result.submission?.can_resubmit),
        can_resubmit_until: result.submission?.can_resubmit_until
          || (result.submission?.resubmit_window_left_seconds > 0
            ? new Date(Date.now() + result.submission.resubmit_window_left_seconds * 1000).toISOString()
            : null),
      })
      setConfirmResubmit(false)
      setFile(null)
      setProgress(100)
      setToast({ tone: 'success', message: result.is_resubmit ? 'Upload ulang berhasil! Nilai dan catatan guru direset.' : 'Tugas berhasil dikumpulkan.' })
    } catch (error) {
      setUploadError(error.message || 'Gagal mengumpulkan tugas. Silakan coba lagi.')
      setToast({ tone: 'error', message: error.message || 'Gagal mengumpulkan tugas.' })
    } finally {
      setUploading(false)
    }
  }

  async function downloadOwn() {
    try {
      await studentApi.downloadOwnSubmission(id)
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  if (loading) return <main className="detail-page"><section className="detail-card"><p>Memuat detail tugas…</p></section></main>
  if (!assignment) return <main className="detail-page"><Link className="back-link" to="/siswa/dashboard">← Kembali</Link><section className="detail-card"><h1>Tugas tidak ditemukan</h1></section></main>

  return (
    <main className="detail-page">
      <Link className="back-link" to="/siswa/dashboard">← Kembali ke dashboard</Link>
      <article className="detail-card assignment-detail-card">
        <div className="detail-heading">
          <div>
            {assignment.series_label && <span className="series-label">{assignment.series_label}</span>}
            <h1>{assignment.title}</h1>
            <p className="detail-subject">{assignment.subject_name}</p>
          </div>
          <Badge status={submission?.status === 'graded' ? 'graded' : isSubmitted ? 'submitted' : 'not-submitted'}>
            {submission?.status === 'graded' ? `Dinilai · ${submission.grade}` : isSubmitted ? 'Terkumpul' : 'Belum dikumpulkan'}
          </Badge>
        </div>

        <div className="detail-meta">
          <div><small>Deadline</small><strong>{formatDate(assignment.deadline)}</strong></div>
          <div><small>Status tugas</small><strong>{assignment.is_active === false ? 'Ditutup' : deadlinePassed ? 'Terlambat' : 'Aktif'}</strong></div>
        </div>

        {assignment.description && <section className="detail-section"><h2>Deskripsi & instruksi</h2><p>{assignment.description}</p></section>}

        {assignment.allow_student_download && assignment.has_attachment && (
          <Button type="button" variant="secondary" onClick={() => studentApi.downloadAttachment(assignment.id)}>
            Unduh soal
          </Button>
        )}

        {Array.isArray(assignment.submissions) && assignment.submissions.length > 0 && (
          <section className="detail-section">
            <h2>Sudah mengumpulkan ({assignment.submissions.length})</h2>
            <ul className="submitter-list">
              {assignment.submissions.map((item, index) => <li key={`${item.student_name}-${index}`}><span>{item.student_name}</span><time>{formatDate(item.submitted_at)}</time></li>)}
            </ul>
          </section>
        )}

        {submission && (
          <section className="detail-section submission-panel">
            <h2>Status pengumpulan</h2>
            <dl>
              <div><dt>File</dt><dd>{submission.file_name}</dd></div>
              <div><dt>Dikumpulkan</dt><dd>{formatDate(submission.submitted_at)}</dd></div>
              {submission.status === 'graded' && <><div><dt>Nilai</dt><dd className="grade-value">{submission.grade}</dd></div><div><dt>Catatan guru</dt><dd>{submission.feedback || '-'}</dd></div></>}
            </dl>
            <Button type="button" variant="secondary" onClick={downloadOwn}>Unduh jawaban sendiri</Button>

            {canResubmit && (
              <div className="resubmit-box">
                <Badge status="resubmit">Bisa upload ulang</Badge>
                <p>Sisa waktu: <strong>{formatCountdown(remainingSeconds)}</strong></p>
                <Button type="button" onClick={() => setConfirmResubmit(true)}>Upload ulang</Button>
              </div>
            )}
          </section>
        )}

        {(!isSubmitted || canResubmit) && (
          <section className="detail-section uploader-section">
            <h2>{isSubmitted ? 'Unggah pengganti' : 'Kumpulkan tugas'}</h2>
            {!submissionGateAllows ? (
              <p className="gate-message">Pengumpulan tidak tersedia karena tugas ditutup atau batas waktu sudah lewat.</p>
            ) : (
              <>
                <label className="file-drop" htmlFor="submission-file">
                  <strong>Pilih file jawaban</strong>
                  <span>PDF, DOC, PPT, XLS, ZIP, atau RAR · maks. 5 MB</span>
                  <input id="submission-file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.rar" onChange={selectFile} disabled={uploading} />
                </label>
                {file && <p className="selected-file">Dipilih: <strong>{file.name}</strong> ({Math.ceil(file.size / 1024)} KB)</p>}
                {fileError && <p className="field-error" role="alert">{fileError}</p>}
                {uploading && <div className="upload-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div>}
                <div className="button-row">
                  {isSubmitted
                    ? <Button type="button" variant="primary" isLoading={uploading} disabled={!file || uploading} onClick={() => setConfirmResubmit(true)}>Ganti jawaban</Button>
                    : <Button type="button" variant="primary" isLoading={uploading} disabled={!file || uploading} onClick={uploadFile}>Kumpulkan</Button>}
                </div>
                {uploadError && <div className="gate-message" role="alert"><p>{uploadError}</p><Button type="button" variant="secondary" disabled={uploading || !file} onClick={() => isSubmitted ? setConfirmResubmit(true) : uploadFile()}>Coba lagi</Button></div>}
              </>
            )}
          </section>
        )}
      </article>

      <Modal open={confirmResubmit} title="Upload ulang tugas?" description="Nilai dan catatan guru akan direset. Lanjutkan?" onClose={() => !uploading && setConfirmResubmit(false)}>
        <div className="button-row modal-actions">
          <Button type="button" variant="secondary" disabled={uploading} onClick={() => setConfirmResubmit(false)}>Batal</Button>
          <Button type="button" variant="primary" isLoading={uploading} disabled={!file || uploading} onClick={uploadFile}>Lanjutkan upload</Button>
        </div>
      </Modal>
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />
    </main>
  )
}
