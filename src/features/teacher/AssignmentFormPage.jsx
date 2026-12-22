import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Toast from '../../components/Toast.jsx'
import { useSession } from '../../hooks/useSession.js'
import { teacherApi } from '../../api/teacher.js'

const DUMMY_META = {
  organizations: [{ id: 1, name: 'SMK Negeri 1 Lab' }],
  classes: ['XII-TKJ-1', 'XII-TKJ-2', 'XI-TKJ-1'],
}

function toLocalInput(value) {
  if (!value) return ''
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export default function AssignmentFormPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const continuationId = searchParams.get('lanjutan')
  const continuation = Boolean(continuationId)
  const editing = Boolean(id)
  const navigate = useNavigate()
  const { teacherToken } = useSession()
  const [meta, setMeta] = useState(DUMMY_META)
  const [loading, setLoading] = useState(editing || continuation)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [toast, setToast] = useState(null)
  const [form, setForm] = useState({ title: '', subject_name: '', organization_id: '1', class_names: [], deadline: '', description: '' })
  const [attachment, setAttachment] = useState(null)
  const [attachmentError, setAttachmentError] = useState('')
  const [now, setNow] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const metaData = await teacherApi.getMeta(teacherToken)
        if (active && metaData) {
          setMeta({
            organizations: metaData.organizations || metaData.organization || DUMMY_META.organizations,
            classes: (metaData.classes || metaData.class_names || DUMMY_META.classes).map((item) =>
              typeof item === 'string' ? item : item.name || item.class_name
            ).filter(Boolean),
          })
        }
      } catch {
        if (active) setMeta(DUMMY_META)
      }

      if (editing) {
        try {
          let data
          if (teacherToken === 'guru-demo') {
            data = { id: Number(id), title: 'Laporan Jaringan LAN', subject_name: 'Jaringan Dasar', organization_id: 1, class_names: ['XII-TKJ-1'], deadline: '2027-01-10T15:00:00', description: 'Susun laporan konfigurasi jaringan LAN.' }
          } else {
            data = await teacherApi.getAssignment(id, teacherToken)
          }
          if (active) setForm({
            title: data.title || '',
            subject_name: data.subject_name || '',
            organization_id: String(data.organization_id || data.organization?.id || 1),
            class_names: data.class_names || (data.class_name ? [data.class_name] : []),
            deadline: toLocalInput(data.deadline),
            description: data.description || '',
          })
        } catch (error) {
          if (active) setToast({ tone: 'error', message: error.message })
        } finally {
          if (active) setLoading(false)
        }
      } else if (continuation) {
        try {
          let data
          if (teacherToken === 'guru-demo') {
            data = { title: 'Laporan Jaringan LAN', subject_name: 'Jaringan Dasar', organization_id: 1, class_name: 'XII-TKJ-1', deadline: '2027-01-20T15:00:00', description: 'Susun laporan lanjutan jaringan LAN.' }
          } else {
            data = await teacherApi.getAssignment(continuationId, teacherToken)
          }
          if (active) setForm({
            title: data.title || '',
            subject_name: data.subject_name || '',
            organization_id: String(data.organization_id || data.organization?.id || 1),
            class_names: data.class_names || (data.class_name ? [data.class_name] : []),
            deadline: '',
            description: data.description || '',
          })
        } catch (error) {
          if (active) setToast({ tone: 'error', message: error.message })
        } finally {
          if (active) setLoading(false)
        }
      }
    }
    if (teacherToken) load()
    return () => { active = false }
  }, [editing, id, teacherToken, continuationId, continuation])

  const organizations = useMemo(() => Array.isArray(meta.organizations) ? meta.organizations : [], [meta])
  const classes = useMemo(() => Array.isArray(meta.classes) ? meta.classes : [], [meta])

  if (!teacherToken) return <Navigate to="/guru" replace />

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  function toggleClass(className) {
    setForm((current) => ({
      ...current,
      class_names: current.class_names.includes(className)
        ? current.class_names.filter((item) => item !== className)
        : [...current.class_names, className],
    }))
  }

  function chooseAttachment(event) {
    const selected = event.target.files?.[0] || null
    setAttachment(selected)
    setAttachmentError('')
    if (selected && selected.size > 20 * 1024 * 1024) {
      setAttachmentError('Lampiran maksimal 20 MB.')
      setAttachment(null)
    }
  }

  const deadlineValid = form.deadline && new Date(form.deadline).getTime() > now
  const valid = form.title.trim().length > 0 && form.title.length <= 200
    && form.subject_name.trim().length > 0 && form.subject_name.length <= 100
    && (continuation || (form.organization_id && form.class_names.length > 0))
    && deadlineValid && !attachmentError

  async function submit(event) {
    event.preventDefault()
    if (!valid) return
    setSaving(true)
    setProgress(0)
    setToast(null)
    const values = {
      title: form.title.trim(),
      subject_name: form.subject_name.trim(),
      organization_id: Number(form.organization_id),
      class_names: form.class_names,
      deadline: new Date(form.deadline).toISOString(),
      description: form.description,
    }

    try {
      if (editing) {
        if (teacherToken !== 'guru-demo') await teacherApi.updateAssignment(id, teacherToken, values, attachment)
      } else if (continuation) {
        if (teacherToken !== 'guru-demo') {
          await teacherApi.createContinuation(continuationId, teacherToken, {
            title: values.title,
            subject_name: values.subject_name,
            deadline: values.deadline,
            description: values.description,
          }, attachment, setProgress)
        }
      } else if (teacherToken !== 'guru-demo') {
        await teacherApi.createAssignment(teacherToken, values, attachment, setProgress)
      }
      setProgress(100)
      setToast({ tone: 'success', message: editing
        ? 'Tugas berhasil diperbarui.'
        : continuation
          ? 'Tugas lanjutan dibuat tertutup. Buka akses secara manual.'
          : 'Tugas berhasil dibuat untuk kelas yang dipilih.' })
      window.setTimeout(() => navigate('/guru/dashboard'), 500)
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <main className="teacher-page"><section className="empty-state"><p>Memuat form tugas…</p></section></main>

  return (
    <main className="teacher-page">
      <Link className="back-link" to="/guru/dashboard">← Kembali ke daftar tugas</Link>
      <section className="teacher-form-card">
        <span className="eyebrow">{editing ? 'Edit tugas' : continuation ? 'Tugas lanjutan' : 'Tugas baru'}</span>
        <h1>{editing ? 'Ubah detail tugas' : continuation ? 'Buat tugas lanjutan' : 'Buat tugas'}</h1>
        {continuation && <div className="continuation-note"><strong>Tugas lanjutan akan dibuat tertutup.</strong><p>Buka akses secara manual dari detail tugas setelah semua data siap.</p></div>}
        <form onSubmit={submit}>
          <div className="teacher-form-grid">
            <label>Judul tugas<input name="title" maxLength="200" value={form.title} onChange={updateField} required placeholder="Contoh: Laporan Jaringan LAN" /></label>
            <label>Mata pelajaran<input name="subject_name" maxLength="100" value={form.subject_name} onChange={updateField} required placeholder="Contoh: Jaringan Dasar" /></label>
          </div>

          {!continuation && <label>Organisasi<select name="organization_id" value={form.organization_id} onChange={updateField} required>
            <option value="">Pilih organisasi</option>
            {organizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>}

          {!continuation && <fieldset className="class-picker"><legend>Pilih satu atau banyak kelas</legend>
            {classes.map((item) => {
              const name = typeof item === 'string' ? item : item.name
              const checked = form.class_names.includes(name)
              return <label key={name}><input type="checkbox" checked={checked} onChange={() => toggleClass(name)} />{name}</label>
            })}
          </fieldset>}

          <label>Deadline<input name="deadline" type="datetime-local" value={form.deadline} onChange={updateField} required /></label>
          {form.deadline && !deadlineValid && <p className="field-error">Deadline harus setelah waktu sekarang.</p>}

          <label>Deskripsi dan instruksi<textarea name="description" rows="5" value={form.description} onChange={updateField} placeholder="Tuliskan instruksi tugas untuk siswa." /></label>

          <label>Lampiran soal (opsional)<input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.rar" onChange={chooseAttachment} disabled={saving} /></label>
          {attachmentError && <p className="field-error">{attachmentError}</p>}
          {attachment && <p className="selected-file">Lampiran: <strong>{attachment.name}</strong></p>}
          {saving && <div className="upload-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div>}

          <div className="button-row">
            <Button type="submit" variant="primary" isLoading={saving} disabled={!valid || saving}>{editing ? 'Simpan perubahan' : continuation ? 'Buat tugas lanjutan' : 'Buat tugas'}</Button>
            <Link className="button button--secondary" to="/guru/dashboard">Batal</Link>
          </div>
        </form>
      </section>
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />
    </main>
  )
}
