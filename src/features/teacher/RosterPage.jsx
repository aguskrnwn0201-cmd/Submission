import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Modal from '../../components/Modal.jsx'
import Toast from '../../components/Toast.jsx'
import { useSession } from '../../hooks/useSession.js'
import { teacherApi } from '../../api/teacher.js'
import readXlsxFile from 'read-excel-file/browser'

const DUMMY_ROSTER = {
  'XII-TKJ-1': ['Alya Putri', 'Bima Saputra', 'Citra Dewi', 'Dimas Pratama', 'Rani Nurhaliza'],
  'XII-TKJ-2': ['Eka Ramadhan', 'Fajar Hidayat', 'Gita Maharani'],
}

export default function RosterPage() {
  const params = useParams()
  const { teacherToken } = useSession()
  const [classes, setClasses] = useState(['XII-TKJ-1', 'XII-TKJ-2', 'XI-TKJ-1'])
  const [className, setClassName] = useState(params.className ? decodeURIComponent(params.className) : 'XII-TKJ-1')
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [bulkText, setBulkText] = useState('')
  const [importFileName, setImportFileName] = useState('')
  const [importPreview, setImportPreview] = useState([])
  const [parsingImport, setParsingImport] = useState(false)
  const [editing, setEditing] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const meta = await teacherApi.getMeta(teacherToken)
        const metaClasses = meta?.classes || meta?.class_names
        if (active && Array.isArray(metaClasses) && metaClasses.length) {
          setClasses(metaClasses.map((item) => typeof item === 'string' ? item : item.name || item.class_name).filter(Boolean))
        }
      } catch {
        if (active) setClasses(['XII-TKJ-1', 'XII-TKJ-2', 'XI-TKJ-1'])
      }

      try {
        const data = await teacherApi.getRoster(className, teacherToken)
        if (!active) return
        const rows = Array.isArray(data) ? data : data?.students || []
        setStudents(rows.map((row) => typeof row === 'string'
          ? { id: row, name: row }
          : { id: row.id, name: row.name || row.full_name }))
      } catch (error) {
        if (!active) return
        if (teacherToken === 'guru-demo') {
          setStudents((DUMMY_ROSTER[className] || []).map((studentName, index) => ({ id: index + 1, name: studentName })))
        } else {
          setStudents([])
          setToast({ tone: 'error', message: error.message })
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    if (teacherToken) load()
    return () => { active = false }
  }, [className, teacherToken])

  const normalizedNames = useMemo(() => students.map((student) => student.name.trim().toLowerCase().replace(/\s+/g, ' ')), [students])
  if (!teacherToken) return <Navigate to="/guru" replace />

  async function addStudent(event) {
    event.preventDefault()
    const clean = name.trim().replace(/\s+/g, ' ')
    if (!clean || clean.length > 100) return
    const normalized = clean.toLowerCase()
    if (normalizedNames.includes(normalized)) {
      setToast({ tone: 'error', message: 'Nama ganda tidak diperbolehkan pada kelas ini.' })
      return
    }
    try {
      let created
      if (teacherToken !== 'guru-demo') created = await teacherApi.addStudent(className, teacherToken, clean)
      setStudents((current) => [...current, created?.student || created || { id: `local-${Date.now()}`, name: clean }])
      setName('')
      setToast({ tone: 'success', message: 'Siswa berhasil ditambahkan.' })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  async function importStudents(event) {
    event.preventDefault()
    const names = bulkText.split(/\n|,/).map((item) => item.trim().replace(/\s+/g, ' ')).filter(Boolean)
    if (!names.length) return
    const unique = []
    const seen = new Set(normalizedNames)
    names.forEach((item) => {
      const normalized = item.toLowerCase()
      if (!seen.has(normalized) && item.length <= 100) {
        seen.add(normalized)
        unique.push(item)
      }
    })
    if (!unique.length) {
      setToast({ tone: 'error', message: 'Tidak ada nama baru untuk diimpor.' })
      return
    }
    try {
      let result
      if (teacherToken !== 'guru-demo') result = await teacherApi.importStudents(className, teacherToken, unique)
      const imported = result?.students || unique.map((item, index) => ({ id: `import-${Date.now()}-${index}`, name: item }))
      setStudents((current) => [...current, ...imported])
      setBulkText('')
      setToast({ tone: 'success', message: `${imported.length} siswa berhasil diimpor.` })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  async function saveEdit(event) {
    event.preventDefault()
    const clean = editingName.trim().replace(/\s+/g, ' ')
    if (!clean || clean.length > 100) return
    const duplicate = normalizedNames.some((item, index) => students[index].id !== editing.id && item === clean.toLowerCase())
    if (duplicate) {
      setToast({ tone: 'error', message: 'Nama ganda tidak diperbolehkan pada kelas ini.' })
      return
    }
    try {
      if (teacherToken !== 'guru-demo') await teacherApi.updateStudent(editing.id, teacherToken, clean)
      setStudents((current) => current.map((item) => item.id === editing.id ? { ...item, name: clean } : item))
      setEditing(null)
      setToast({ tone: 'success', message: 'Nama siswa berhasil diperbarui.' })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    }
  }

  async function confirmDelete() {
    try {
      if (teacherToken !== 'guru-demo') await teacherApi.deleteStudent(deleting.id, teacherToken)
      setStudents((current) => current.filter((item) => item.id !== deleting.id))
      setToast({ tone: 'success', message: 'Siswa berhasil dihapus.' })
    } catch (error) {
      setToast({ tone: 'error', message: error.message })
    } finally {
      setDeleting(null)
    }
  }

  function parseCsv(text) {
    const rows = []
    let row = []
    let value = ''
    let quoted = false
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index]
      if (char === '"') {
        if (quoted && text[index + 1] === '"') {
          value += '"'
          index += 1
        } else {
          quoted = !quoted
        }
      } else if ((char === ',' || char === ';') && !quoted) {
        row.push(value)
        value = ''
      } else if ((char === '\n' || char === '\r') && !quoted) {
        if (char === '\r' && text[index + 1] === '\n') index += 1
        row.push(value)
        if (row.some((item) => item.trim())) rows.push(row)
        row = []
        value = ''
      } else {
        value += char
      }
    }
    row.push(value)
    if (row.some((item) => item.trim())) rows.push(row)
    return rows
  }

  function extractNames(rows) {
    if (!rows.length) return []
    const header = rows[0].map((item) => String(item ?? '').trim().toLowerCase())
    const headerIndex = header.findIndex((item) => ['nama', 'nama lengkap', 'name', 'full name', 'nama siswa', 'student name'].includes(item))
    const nameColumn = headerIndex >= 0 ? headerIndex : 0
    const startRow = headerIndex >= 0 ? 1 : 0
    return rows.slice(startRow).map((row) => String(row[nameColumn] ?? '').trim().replace(/\s+/g, ' ')).filter((item) => item && item.length <= 100)
  }

  async function handleImportFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const extension = file.name.split('.').pop()?.toLowerCase()
    if (!['xlsx', 'csv'].includes(extension)) {
      setToast({ tone: 'error', message: 'Gunakan file Excel .xlsx atau CSV .csv.' })
      event.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setToast({ tone: 'error', message: 'Ukuran file impor maksimal 5 MB.' })
      event.target.value = ''
      return
    }

    setParsingImport(true)
    setImportFileName(file.name)
    setImportPreview([])
    try {
      const rows = extension === 'xlsx' ? await readXlsxFile(file) : parseCsv(await file.text())
      const names = extractNames(rows)
      if (!names.length) {
        setToast({ tone: 'error', message: 'Tidak ada nama siswa ditemukan. Gunakan kolom “Nama” atau file satu kolom.' })
        return
      }
      setImportPreview(names)
      setBulkText(names.join('\n'))
      setToast({ tone: 'success', message: `${names.length} nama ditemukan dari file.` })
    } catch {
      setToast({ tone: 'error', message: 'File spreadsheet tidak dapat dibaca.' })
    } finally {
      setParsingImport(false)
    }
  }

  return (
    <main className="teacher-page">
      <Link className="back-link" to="/guru/dashboard">← Kembali ke daftar tugas</Link>
      <header className="teacher-detail-header">
        <div><span className="eyebrow">Absensi siswa</span><h1>Data siswa per kelas</h1></div>
        <label className="roster-class-picker">Kelas<select value={className} onChange={(event) => setClassName(event.target.value)}>{classes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      </header>

      <section className="roster-layout">
        <div className="roster-column">
          <form className="roster-form" onSubmit={addStudent}>
            <h2>Tambah siswa</h2>
            <label>Nama lengkap sesuai absensi<input value={name} maxLength="100" onChange={(event) => setName(event.target.value)} placeholder="Contoh: Alya Putri" /></label>
            <Button type="submit" variant="primary" disabled={!name.trim()}>Tambah siswa</Button>
          </form>

          <form className="roster-form" onSubmit={importStudents}>
            <h2>Impor massal dari Excel</h2>
            <label>File Excel atau CSV
              <input type="file" accept=".xlsx,.csv" onChange={handleImportFile} disabled={parsingImport} />
            </label>
            <p className="import-help">Gunakan kolom <strong>Nama</strong> atau <strong>Nama Lengkap</strong>. Maksimal 5 MB.</p>
            {importFileName && <p className="selected-file">File: <strong>{importFileName}</strong></p>}
            {parsingImport && <p>Memproses file…</p>}
            {importPreview.length > 0 && (
              <div className="import-preview">
                <strong>Pratinjau ({importPreview.length})</strong>
                <ul>{importPreview.slice(0, 5).map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
                {importPreview.length > 5 && <span>+{importPreview.length - 5} nama lainnya</span>}
              </div>
            )}
            <Button type="submit" variant="secondary" disabled={parsingImport || (!bulkText.trim() && !importPreview.length)}>Impor daftar</Button>
          </form>
        </div>

        <section className="roster-list-card">
          <div className="roster-list-header"><h2>Daftar siswa</h2><BadgeCount count={students.length} /></div>
          {loading ? <p>Memuat data siswa…</p> : students.length === 0 ? <div className="empty-state"><h2>Belum ada siswa</h2><p>Tambahkan siswa satu per satu atau impor daftar nama.</p></div> : (
            <ol className="roster-list">{students.map((student, index) => <li key={student.id ?? index}><span className="roster-number">{index + 1}</span><strong>{student.name}</strong><div><Button type="button" variant="secondary" onClick={() => { setEditing(student); setEditingName(student.name) }}>Edit</Button><Button type="button" variant="danger" onClick={() => setDeleting(student)}>Hapus</Button></div></li>)}</ol>
          )}
        </section>
      </section>

      <Modal open={Boolean(editing)} title="Edit nama siswa" onClose={() => setEditing(null)}>
        <form className="grade-form" onSubmit={saveEdit}><label>Nama lengkap<input maxLength="100" value={editingName} onChange={(event) => setEditingName(event.target.value)} required /><div className="button-row modal-actions"><Button type="button" variant="secondary" onClick={() => setEditing(null)}>Batal</Button><Button type="submit" variant="primary">Simpan</Button></div></label></form>
      </Modal>
      <Modal open={Boolean(deleting)} title="Hapus siswa?" description={`Siswa “${deleting?.name || ''}” akan dihapus dari absensi kelas ini.`} onClose={() => setDeleting(null)}><div className="button-row modal-actions"><Button type="button" variant="secondary" onClick={() => setDeleting(null)}>Batal</Button><Button type="button" variant="danger" onClick={confirmDelete}>Ya, hapus</Button></div></Modal>
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />
    </main>
  )
}

function BadgeCount({ count }) {
  return <span className="series-label">{count} siswa</span>
}
