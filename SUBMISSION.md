# Fitur Submission — Dokumentasi Lengkap

> Dokumen ini mencakup seluruh flow, aturan bisnis, API, schema database, dan arsitektur realtime untuk fitur pengumpulan tugas (submission) di Lab Management System.

---

## Daftar Isi

1. [Gambaran Umum](#1-gambaran-umum)
2. [Aktor dan Akses](#2-aktor-dan-akses)
3. [Database Schema](#3-database-schema)
4. [Relasi Antar Model](#4-relasi-antar-model)
5. [Flow Siswa — Submit Tugas](#5-flow-siswa--submit-tugas)
6. [Flow Guru/Admin — Kelola Submission](#6-flow-guruadmin--kelola-submission)
7. [Resubmission](#7-resubmission)
8. [Series (Tugas Lanjutan)](#8-series-tugas-lanjutan)
9. [Storage Layout](#9-storage-layout)
10. [API Endpoints Lengkap](#10-api-endpoints-lengkap)
11. [Validasi dan Business Rules](#11-validasi-dan-business-rules)
12. [Broadcast Realtime](#12-broadcast-realtime)
13. [File Terkait](#13-file-terkait)

---

## 1. Gambaran Umum

Fitur submission memungkinkan siswa mengumpulkan file tugas secara digital melalui sistem PIN kelas. Guru dapat memantau, memberi nilai, mengunduh semua submission sekaligus, dan membuka ulang tugas untuk pertemuan berikutnya.

Dua antarmuka tersedia secara paralel:

| Antarmuka | URL | Teknologi |
|---|---|---|
| React SPA (aktif) | `/siswa/`, `/guru/` | React + API JSON |
| Blade legacy | `/tugas-lama`, `/tugas-admin-lama` | Blade + form HTML biasa |

Keduanya menggunakan controller dan API yang sama.

---

## 2. Aktor dan Akses

### Siswa
- Tidak memiliki akun — diidentifikasi via **PIN kelas** (6 digit numerik) yang disimpan ke `session`.
- PIN dicocokkan ke tabel `lab_classes` (`pin`, `is_active=true`).
- Nama siswa diinput manual saat submit, dinormalisasi untuk anti-duplikat.

### Guru
- Autentikasi via **token** (bukan password): `?token=XXX` di query string atau `session('teacher_token')`.
- Token dicocokkan ke tabel `teachers` (`token`, `is_active=true`).
- Guru hanya dapat mengakses tugas miliknya sendiri (`teacher_id`).

### Admin / Teknisi / Staff
- Autentikasi via `auth()` session Laravel biasa.
- Dapat mengakses **semua** tugas, tanpa filter `teacher_id`.

**Logika resolusi akses** ada di `AssignmentAdminController::resolveAccess()`:
```
1. Cek auth()->check() + role ∈ [admin, teknisi, staff, technician]  → role: admin
2. Cek token query/session → cocokkan ke teachers                      → role: teacher
3. Tidak keduanya                                                       → role: null (403/401)
```

---

## 3. Database Schema

### Tabel `assignments`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | bigint PK | |
| `series_id` | uuid nullable | UUID yang sama di-share seluruh tugas dalam satu series |
| `session_number` | uint nullable | Nomor pertemuan dalam series (1, 2, 3, …) |
| `teacher_id` | FK → teachers | |
| `organization_id` | bigint FK → organizations | |
| `title` | string | Judul tugas |
| `description` | text nullable | Deskripsi/instruksi |
| `subject_name` | string | Nama mata pelajaran |
| `class_name` | string | Nama kelas teks, misal `XII-TKJ-1` |
| `deadline` | datetime | Batas waktu pengumpulan |
| `is_active` | boolean | Apakah tugas terbuka untuk siswa |
| `allow_student_download` | boolean | Izin siswa unduh soal dari guru |
| `attachment_path` | string nullable | Path file soal di storage |
| `attachment_name` | string nullable | Nama asli file soal |
| `attachment_size` | string nullable | Ukuran file soal (teks, misal "1.2 MB") |

### Tabel `assignment_submissions`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | bigint PK | |
| `assignment_id` | FK → assignments (cascade delete) | |
| `open_period_id` | FK → assignment_open_periods nullable | Null = submit round pertama implisit |
| `student_name` | string | Nama siswa (diinput manual) |
| `student_class` | string | Nama kelas siswa |
| `file_path` | string | Path file di `storage/app/local` |
| `file_name` | string | Nama file asli (dipakai untuk download) |
| `file_size` | string nullable | Ukuran file teks, misal `245.3 KB` |
| `file_ext` | string nullable | Ekstensi file, misal `pdf` |
| `status` | enum | `submitted` \| `graded` |
| `grade` | decimal(5,2) nullable | Nilai 0–100 |
| `feedback` | text nullable | Catatan dari guru |
| `submitted_at` | timestamp | Waktu pengumpulan (atau upload ulang terakhir) |
| `can_resubmit_until` | timestamp nullable | Batas waktu jendela resubmit individual |
| `resubmit_count` | tinyint default 0 | Berapa kali siswa sudah upload ulang |
| `resubmission_unlocked_at` | timestamp nullable | Kapan guru terakhir membuka akses resubmit |

**Computed attributes** (via accessor di model, tidak disimpan di DB):

| Accessor | Logika |
|---|---|
| `can_resubmit` | `can_resubmit_until` ada **dan** `>= now()` |
| `resubmit_window_left_seconds` | Detik sisa jendela, atau `null` jika tidak ada |

**Scope**:
- `scopeCurrentlyResubmittable()` → filter submission dengan `can_resubmit_until >= now`.

### Tabel `assignment_open_periods`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | bigint PK | |
| `assignment_id` | FK → assignments (cascade delete) | |
| `round_number` | uint | Ke-N kali tugas dibuka (dimulai dari 1) |
| `opened_at` | datetime | Kapan round ini dibuka |
| `deadline` | datetime | Deadline khusus untuk round ini |
| `allow_resubmit` | boolean default false | Izinkan **semua** siswa submit ulang di round ini |
| `closed_at` | datetime nullable | Null = round masih terbuka |

---

## 4. Relasi Antar Model

```
Teacher
  └── hasMany → Assignment (via teacher_id)

Organization
  └── hasMany → Assignment (via organization_id)

LabClass
  └── (class_name dicocokkan via string, bukan FK langsung)
  └── pin → digunakan verifyPin()

Assignment
  ├── belongsTo  → Teacher
  ├── belongsTo  → Organization
  ├── hasMany    → AssignmentSubmission
  ├── hasMany    → AssignmentOpenPeriod
  ├── series_id  → UUID shared (self-referencing via service, bukan FK tabel)
  └── session_number → urutan dalam series

AssignmentOpenPeriod
  ├── belongsTo → Assignment
  └── [hasMany  → AssignmentSubmission via open_period_id]

AssignmentSubmission
  ├── belongsTo → Assignment
  ├── belongsTo → AssignmentOpenPeriod (nullable)
  ├── [accessor] can_resubmit
  └── [accessor] resubmit_window_left_seconds
```

---

## 5. Flow Siswa — Submit Tugas

### Langkah 1 — Masuk PIN Kelas

**Endpoint**: `POST /api/tugas/pin`  
**Throttle**: 10 request/menit per IP

```
Request  : { pin: "123456" }
Validasi : required | string | size:6 | regex:/^\d{6}$/
```

Server mencari `LabClass` dengan `pin` cocok, `is_active=true`, belum di-soft-delete. PIN disimpan ke `session('assignment_class_pin')`.

```
Response 200 : { class: { id, name } }
Response 404 : PIN salah atau kelas tidak ditemukan
Response 422 : Format PIN tidak valid
```

---

### Langkah 2 — Lihat Daftar Tugas Aktif

**Endpoint**: `GET /api/tugas`

Server membaca PIN dari session → query `LabClass` → query `Assignment` aktif untuk kelas tersebut. Hasil di-cache **2 menit** per `class_id` (`Cache::remember`).

```
Response 200 : array tugas aktif dengan field:
  id, title, subject_name, class_name, deadline,
  allow_student_download, has_attachment, attachment_name,
  series_label ("Pertemuan N" / null), submissions_count
Response 401 : PIN session tidak ada
```

---

### Langkah 3 — Buka Detail Tugas

**Endpoint**: `GET /api/tugas/{assignment}`

Server memeriksa:
1. `is_active = true`
2. `class_name` tugas cocok dengan kelas dari PIN session

Mengembalikan submission list (semua siswa yang sudah kumpul) beserta flag `continued_from_previous` untuk tugas berseries.

---

### Langkah 4 — Submit File

**Endpoint**: `POST /api/tugas/{assignment}/submit`  
**Throttle**: 10 request/menit per IP  
**Content-Type**: `multipart/form-data`

```
Request : {
  student_name : string (required, max 100)
  file         : file   (required)
}
```

**Urutan pemeriksaan** (tiap langkah bisa menghentikan proses):

```
403  → is_active = false (tugas ditutup guru)
410  → deadline sudah lewat (isExpired())
401  → PIN session tidak ada / class_name tidak cocok
422  → validasi form gagal
409  → sudah pernah submit & tidak ada izin resubmit
500  → error server
```

**Alur penyimpanan**:

```
1. Cek duplikat via normalisasi nama
2. Tentukan apakah ini resubmit (individual unlock / mass allow_resubmit)
3. Upload file ke: storage/app/submissions/{orgSlug}/{className}/{assignmentId}/
4. DB Transaction:
   - Resubmit → update record existing (hapus file lama, reset grade/feedback,
                 tutup can_resubmit_until, increment resubmit_count)
   - Submit baru → create AssignmentSubmission baru
5. Bust cache kelas
6. Broadcast event
```

```
Response 201 : {
  is_resubmit : bool
  submission  : { id, student_name, file_name, file_ext, submitted_at,
                  resubmit_count, can_resubmit }
}
```

---

### Langkah 5 — Cek Status Submission Sendiri

**Endpoint**: `POST /api/tugas/{assignment}/my-submission`  
**Body**: `{ student_name }`

Mengembalikan status nilai, apakah bisa resubmit, dan sisa waktu jendela resubmit.

```
Response 200 (ada):
  {
    exists: true,
    submission: {
      id, file_name, file_ext, file_size, status,
      grade, feedback, submitted_at,
      can_resubmit, can_resubmit_until,
      resubmit_count, resubmission_unlocked_at
    }
  }
Response 200 (belum submit): { exists: false, submission: null, can_resubmit: false }
```

---

### Langkah 6 — Download Soal (Opsional)

**Endpoint**: `GET /api/tugas/{assignment}/download-attachment`

Hanya berhasil jika:
- `is_active = true`
- `attachment_path` ada
- `allow_student_download = true`
- PIN session valid

---

### Langkah 7 — Download Jawaban Sendiri

**Endpoint**: `POST /api/tugas/{assignment}/my-submission/download`  
**Body**: `{ student_name }`

Siswa selalu bisa mengunduh file jawaban mereka sendiri (tidak dipengaruhi flag `allow_student_download`). File dicocokkan via normalisasi nama.

---

## 6. Flow Guru/Admin — Kelola Submission

### Membuat Tugas Baru

**Endpoint**: `POST /api/tugas-admin`

```
Request : {
  title         : string   (required, max 200)
  subject_name  : string   (required, max 100)
  class_names   : string[] (required, array min 1)
  deadline      : datetime (required, after:now)
  organization_id: int     (required, exists:organizations)
  attachment    : file     (optional, max 20MB)
  description   : string   (optional)
}
```

Satu request dapat membuat tugas untuk **banyak kelas sekaligus** — server melakukan loop per `class_names`. Cache tiap kelas otomatis di-bust.

---

### Melihat Submission

**Endpoint**: `GET /api/tugas-admin/{assignment}`

Mengembalikan assignment summary + seluruh submission dengan field:

```
id, student_name, student_class, file_name, file_ext, file_size,
status, grade, feedback, submitted_at,
can_resubmit, can_resubmit_until, resubmit_count, resubmission_unlocked_at
```

---

### Memberi Nilai

**Endpoint**: `POST /api/tugas-admin/submission/{submission}/grade`

```
Request : {
  grade    : numeric (required, 0–100)
  feedback : string  (optional, max 500)
}
```

Status submission berubah ke `graded`. Broadcast `AssignmentUpdated` action `graded` dikirim ke semua channel.

---

### Toggle Akses Tugas

**Endpoint**: `PATCH /api/tugas-admin/{assignment}/toggle-access`

Membalik `is_active` (true ↔ false). Cache kelas di-bust. Broadcast `access_changed`.

---

### Toggle Akses Download Soal

**Endpoint**: `PATCH /api/tugas-admin/{assignment}/toggle-student-download`

Membalik `allow_student_download`. Broadcast `download_access_changed`.

---

### Buka Ulang Tugas (Round Baru)

**Endpoint**: `POST /api/tugas-admin/{assignment}/reopen`

```
Request : {
  deadline       : datetime (required, after:now)
  allow_resubmit : boolean  (optional, default false)
}
```

Alur di `AssignmentSeriesService::reopen()`:
1. Tutup semua `open_period` aktif (`closed_at = now`)
2. Buat `open_period` baru (`round_number +1`)
3. Update `assignment.is_active = true`, `assignment.deadline = newDeadline`

Jika `allow_resubmit = true`, **seluruh siswa** yang sudah submit dapat upload ulang di round ini.

---

### Hapus Submission

**Endpoint**: `DELETE /api/tugas-admin/submission/{submission}`

File fisik di storage juga ikut dihapus. Broadcast `submission_deleted`.

---

### Download Bulk

| Endpoint | Keterangan |
|---|---|
| `GET /api/tugas-admin/{assignment}/download-zip` | ZIP semua submission, nama file: `tugas_{kelas}_{judul}.zip` |
| `GET /api/tugas-admin/{assignment}/export-excel` | Export rekap nilai ke XLS |
| `GET /api/tugas-admin/submission/{submission}/download` | Download 1 file submission tertentu |

---

## 7. Resubmission

Ada **dua mekanisme** resubmission yang bisa aktif secara bersamaan. Individual unlock lebih diprioritaskan.

### 7a. Mass Resubmission (via Open Period)

Guru membuka ulang tugas dengan `allow_resubmit = true`. Berlaku untuk **semua siswa** di round itu.

Kondisi aktif: `currentOpenPeriod()->allow_resubmit === true`.

### 7b. Individual Resubmission (per Siswa)

**Endpoint**: `PATCH /api/tugas-admin/submission/{submission}/resubmission`

```
Request : {
  allow             : boolean (required)
  duration_minutes  : integer (optional, default 1440, max 10080 = 7 hari)
}
```

**Saat `allow = true`**:
- `can_resubmit_until = now + duration_minutes`
- `resubmission_unlocked_at = now`
- Grade/feedback **tidak** dihapus dulu — hanya dihapus saat siswa benar-benar upload ulang

**Saat `allow = false`**:
- `can_resubmit_until = null` (jendela ditutup)

Broadcast `resubmission_unlocked` / `resubmission_locked` dikirim agar dashboard siswa sinkron realtime.

---

### Alur Resubmit oleh Siswa

Saat siswa submit dan sudah ada record sebelumnya (`is_resubmit = true`):

```
1. File lama dihapus dari storage (hindari file yatim)
2. Record EXISTING diupdate (ID tidak berubah):
   - file_path, file_name, file_size, file_ext → diganti file baru
   - status              → 'submitted'
   - grade               → null  (nilai direset)
   - feedback            → null  (catatan direset)
   - can_resubmit_until  → null  (jendela resubmit ditutup setelah dipakai)
   - resubmit_count      → resubmit_count + 1
   - submitted_at        → now()
3. Broadcast: AssignmentUpdated action 'submission_replaced'
4. Response: "Upload ulang berhasil! Nilai direset, submission lama diganti dengan file baru."
```

---

## 8. Series (Tugas Lanjutan)

Series memungkinkan satu topik disampaikan dalam beberapa pertemuan berurutan.

### Membuat Tugas Lanjutan

**Endpoint**: `POST /api/tugas-admin/{previous}/continuation`

```
Request : {
  title        : string   (required)
  subject_name : string   (optional, default inherit dari tugas sebelumnya)
  deadline     : datetime (required)
  description  : string   (optional)
  attachment   : file     (optional)
}
```

Alur di `AssignmentSeriesService::continueFrom()`:

```
1. Jika $previous belum punya series_id:
   → assign UUID baru ke $previous.series_id
   → set $previous.session_number = 1
2. Buat tugas baru dengan:
   → series_id      = $previous.series_id
   → session_number = $previous.session_number + 1
   → teacher_id, organization_id, class_name inherit dari $previous
   → is_active = false (WAJIB ditutup, guru harus buka manual)
```

### Relasi dalam Series

```
Assignment A (session_number=1, series_id=UUID-XYZ)
Assignment B (session_number=2, series_id=UUID-XYZ)  ← tugas lanjutan
Assignment C (session_number=3, series_id=UUID-XYZ)  ← dst.
```

Model `Assignment` memiliki method:
- `isPartOfSeries()` → apakah `series_id` tidak null
- `seriesSiblings()` → semua tugas dengan `series_id` yang sama, urut `session_number`
- `previousSession()` → tugas sebelumnya dalam series (session_number - 1)

### Dekorasi `continued_from_previous`

Pada halaman detail tugas, tiap submission mendapat flag `continued_from_previous = true/false` jika nama siswa (dinormalisasi) juga muncul di submission pertemuan sebelumnya. Ini membantu guru melihat konsistensi kehadiran.

---

## 9. Storage Layout

Semua file disimpan di disk `local` (tidak dapat diakses via URL publik), harus diakses via controller:

```
storage/app/
├── submissions/
│   └── {orgSlug}/
│       └── {className}/
│           └── {assignmentId}/
│               └── {randomHash}.{ext}   ← file tugas siswa
├── attachments/
│   └── {orgSlug}/
│       └── {className}/
│           └── {randomHash}.{ext}       ← file soal dari guru
└── temp/
    └── tugas_{kelas}_{judul}.zip        ← ZIP sementara (auto-deleted setelah download)
```

`{orgSlug}`, `{className}` diproses via `safeSlug()` — lowercase, spasi dan karakter khusus diganti `_`.

**Cleanup on error**: jika file sudah terupload tapi DB transaction gagal, file langsung dihapus agar tidak ada file yatim di storage.

---

## 10. API Endpoints Lengkap

### Sisi Siswa (`/api/tugas/...`, middleware `web`)

| Method | Endpoint | Handler | Keterangan |
|---|---|---|---|
| `GET` | `/api/tugas` | `indexJson` | Daftar tugas aktif untuk kelas (cache 2 menit) |
| `POST` | `/api/tugas/pin` | `verifyPin` | Verifikasi PIN kelas, simpan ke session |
| `POST` | `/api/tugas/ganti-kelas` | `clearPin` | Hapus sesi PIN |
| `GET` | `/api/tugas/{assignment}` | `showJson` | Detail tugas + submission list |
| `POST` | `/api/tugas/{assignment}/submit` | `submit` | Upload file tugas |
| `GET` | `/api/tugas/{assignment}/download-attachment` | `downloadAttachment` | Download soal dari guru |
| `POST` | `/api/tugas/{assignment}/my-submission` | `mySubmissionInfo` | Cek status submission + info resubmit |
| `POST` | `/api/tugas/{assignment}/my-submission/download` | `downloadOwnSubmission` | Download file jawaban sendiri |

### Sisi Guru/Admin (`/api/tugas-admin/...`, middleware `web`)

| Method | Endpoint | Handler | Keterangan |
|---|---|---|---|
| `GET` | `/api/tugas-admin` | `index` | Daftar tugas milik guru |
| `GET` | `/api/tugas-admin/meta` | `meta` | Daftar organisasi & kelas (untuk form buat tugas) |
| `POST` | `/api/tugas-admin` | `store` | Buat tugas baru (multi-kelas) |
| `GET` | `/api/tugas-admin/{assignment}` | `show` | Detail tugas + semua submission |
| `PUT` | `/api/tugas-admin/{assignment}` | `update` | Edit tugas |
| `DELETE` | `/api/tugas-admin/{assignment}` | `destroy` | Hapus tugas + semua file |
| `POST` | `/api/tugas-admin/{previous}/continuation` | `storeContinuation` | Buat tugas lanjutan (series) |
| `POST` | `/api/tugas-admin/{assignment}/reopen` | `reopen` | Buka ulang tugas (round baru) |
| `PATCH` | `/api/tugas-admin/{assignment}/toggle-access` | `toggleAccess` | Buka/tutup akses tugas |
| `PATCH` | `/api/tugas-admin/{assignment}/toggle-student-download` | `toggleStudentDownload` | Toggle izin download soal |
| `GET` | `/api/tugas-admin/{assignment}/download-attachment` | `downloadAttachment` | Download soal (sisi guru) |
| `GET` | `/api/tugas-admin/{assignment}/download-zip` | `downloadZip` | Download semua submission sebagai ZIP |
| `GET` | `/api/tugas-admin/{assignment}/export-excel` | `exportExcel` | Export rekap nilai ke XLS |
| `POST` | `/api/tugas-admin/submission/{submission}/grade` | `gradeSubmission` | Beri nilai (0–100) + feedback |
| `DELETE` | `/api/tugas-admin/submission/{submission}` | `destroySubmission` | Hapus submission + file |
| `GET` | `/api/tugas-admin/submission/{submission}/download` | `downloadSubmission` | Download file submission siswa |
| `PATCH` | `/api/tugas-admin/submission/{submission}/resubmission` | `toggleSubmissionResubmission` | Unlock/lock resubmit individual |

---

## 11. Validasi dan Business Rules

### Validasi Form Submit (Siswa)

| Field | Aturan |
|---|---|
| `student_name` | required, string, max:100 |
| `file` | required, mimes: pdf / doc / docx / ppt / pptx / xls / xlsx / zip / rar, max:5120 KB (5 MB) |

### Validasi Form Buat Tugas (Guru)

| Field | Aturan |
|---|---|
| `title` | required, string, max:200 |
| `subject_name` | required, string, max:100 |
| `class_names` | required, array, min:1 |
| `deadline` | required, date, after:now |
| `organization_id` | required, exists:organizations,id |
| `attachment` | nullable, file, max:20480 KB (20 MB) |

### Business Rules

1. **Gate is_active** — siswa tidak bisa submit jika tugas ditutup guru → `403`
2. **Gate deadline** — submit ditolak jika `deadline->isPast()` → `410` (Gone, berbeda dari 403)
3. **Gate PIN session** — `class_name` dari PIN session harus cocok dengan `class_name` tugas → `401`
4. **Anti-duplikat dengan normalisasi nama** — `AssignmentSeriesService::normalizeName()` menerapkan `lowercase + squish` sehingga `"Andi  Wijaya"` == `"andi wijaya"`. Duplikat ditolak → `409`
5. **Prioritas individual unlock** — `can_resubmit_until >= now` mengalahkan semua gate lain untuk resubmission
6. **Resubmit selalu reset nilai** — saat upload ulang, `grade`, `feedback` di-null, `status` kembali ke `submitted`
7. **Jendela resubmit single-use** — `can_resubmit_until` di-null saat siswa berhasil upload ulang (tidak bisa upload dua kali dari satu unlock yang sama)
8. **File lama wajib dihapus** — saat resubmit, file lama dihapus dari storage sebelum record diupdate
9. **Cleanup on error** — jika file terupload tapi DB transaction gagal, file langsung dihapus
10. **Authorization submission** — guru tidak bisa nilai/hapus/unlock submission dari tugas milik guru lain → `403`
11. **Continuation selalu tertutup** — tugas lanjutan dibuat `is_active=false`, guru buka manual via `toggle-access`
12. **Cache invalidation wajib** — setiap perubahan `is_active`, `deadline`, tambah/hapus tugas → bust `active_assignments_class_{classId}` (TTL 2 menit)
13. **Throttle** — PIN verify dan submit dibatasi 10 request/menit per IP

---

## 12. Broadcast Realtime

Kedua event mengimplementasikan `ShouldBroadcastNow` (broadcast sinkronus, tanpa queue worker).

### `AssignmentSubmitted`

Dikirim saat siswa **submit baru** (bukan resubmit).

| Properti | Nilai |
|---|---|
| **Event name** | `submission.created` |
| **Channel** | `assignments.{assignment_id}`, `teacher.{teacher_id}` |
| **Payload** | `submission_id, assignment_id, student_name, student_class, file_name, file_ext, file_size, submitted_at, status, grade, feedback` |

---

### `AssignmentUpdated`

Dikirim untuk semua perubahan dari sisi guru.

| Properti | Nilai |
|---|---|
| **Event name** | `assignment.updated` |
| **Channel** | `assignments.{id}`, `class_assignments.{class_slug}`, `teacher.{teacher_id}` |
| **Payload** | `assignment_id, action, is_active, allow_student_download, deadline, class_name, title, subject_name, has_attachment, series_label, submissions_count, graded_count, teacher_id, teacher_name, data` |

**Nilai `action` yang dikirim**:

| Action | Pemicu |
|---|---|
| `graded` | Guru memberi nilai |
| `updated` | Guru edit tugas / reopen |
| `submission_deleted` | Guru hapus submission |
| `access_changed` | Toggle `is_active` |
| `download_access_changed` | Toggle `allow_student_download` |
| `resubmission_unlocked` | Guru buka jendela resubmit individual |
| `resubmission_locked` | Guru tutup jendela resubmit individual |
| `submission_replaced` | Siswa berhasil upload ulang |

Frontend mendengarkan channel di atas dan memperbarui UI secara realtime berdasarkan `action`.

---

## 13. File Terkait

| File | Peran |
|---|---|
| `app/Http/Controllers/AssignmentPublicController.php` | Entry point sisi siswa (PIN, submit, download, resubmit info) |
| `app/Http/Controllers/AssignmentAdminController.php` | Entry point sisi guru/admin (CRUD, grading, resubmission, export) |
| `app/Services/AssignmentSeriesService.php` | Business logic series, normalisasi nama, reopen, toggle |
| `app/Models/Assignment.php` | Model tugas, relasi, `isExpired()`, series helpers |
| `app/Models/AssignmentSubmission.php` | Model submission, computed `can_resubmit`, scope resubmittable |
| `app/Models/AssignmentOpenPeriod.php` | Model periode pembukaan ulang |
| `app/Events/AssignmentSubmitted.php` | Event broadcast submit baru |
| `app/Events/AssignmentUpdated.php` | Event broadcast semua perubahan tugas (multi-action) |
| `routes/api.php` | Definisi semua route API submission |
| `routes/web.php` | Route Blade legacy + redirect ke React SPA |
| `resources/views/assignments/` | View Blade (public, show, admin, verify-token) |
