# API — Fitur Submission

> Sumber kebenaran untuk endpoint. Semua route memakai middleware `web` (sesi/cookie).
> Endpoint bertanda **(Usulan)** belum ada di backend dan perlu disepakati sebelum dibuat.

---

## Daftar Isi

1. [Konvensi](#1-konvensi)
2. [Kode Error](#2-kode-error)
3. [Sisi Siswa](#3-sisi-siswa-apitugas)
4. [Sisi Guru/Admin](#4-sisi-guruadmin-apitugas-admin)
5. [Endpoint Baru (Usulan)](#5-endpoint-baru-usulan)
6. [Validasi](#6-validasi)
7. [Realtime](#7-realtime)

---

## 1. Konvensi

- Format: JSON, kecuali upload (`multipart/form-data`) dan download (file).
- Siswa: identitas dari **sesi** (PIN kelas, dan nama terdaftar **(Usulan)**).
- Guru: token lewat `?token=XXX` atau `session('teacher_token')`. Admin: login Laravel.
- Throttle **10 request/menit per IP** pada verifikasi PIN dan submit.

## 2. Kode Error

| Kode | Arti | Pemicu umum |
|---|---|---|
| `401` | Tidak terautentikasi | Sesi PIN tidak ada / kelas tidak cocok / token tidak valid |
| `403` | Dilarang | Tugas ditutup guru; guru mengakses milik guru lain |
| `404` | Tidak ditemukan | PIN salah / kelas tidak ditemukan |
| `409` | Konflik | Sudah submit dan tidak ada izin resubmit |
| `410` | Gone | Deadline sudah lewat |
| `422` | Validasi gagal | Format input tidak valid |
| `429` | Terlalu banyak request | Kena throttle |
| `500` | Error server | |

> Deadline lewat memakai `410`, **bukan** `403` — bedakan di UI.

---

## 3. Sisi Siswa (`/api/tugas/...`)

| Method | Endpoint | Handler | Keterangan |
|---|---|---|---|
| `GET` | `/api/tugas` | `indexJson` | Daftar tugas aktif kelas (cache 2 menit) |
| `POST` | `/api/tugas/pin` | `verifyPin` | Verifikasi PIN, simpan ke sesi |
| `POST` | `/api/tugas/ganti-kelas` | `clearPin` | Hapus sesi PIN |
| `GET` | `/api/tugas/{assignment}` | `showJson` | Detail tugas + daftar submission |
| `POST` | `/api/tugas/{assignment}/submit` | `submit` | Upload file tugas |
| `GET` | `/api/tugas/{assignment}/download-attachment` | `downloadAttachment` | Unduh soal dari guru |
| `POST` | `/api/tugas/{assignment}/my-submission` | `mySubmissionInfo` | Status submission + info resubmit |
| `POST` | `/api/tugas/{assignment}/my-submission/download` | `downloadOwnSubmission` | Unduh jawaban sendiri |

### `POST /api/tugas/pin`

```
Request  : { "pin": "123456" }
Validasi : required | string | size:6 | regex:/^\d{6}$/

200 : { "class": { "id": 1, "name": "XII-TKJ-1" } }
404 : PIN salah / kelas tidak ditemukan / kelas tidak aktif
422 : format PIN tidak valid
```

### `GET /api/tugas`

```
200 : [
  {
    "id", "title", "subject_name", "class_name", "deadline",
    "allow_student_download", "has_attachment", "attachment_name",
    "series_label",        // "Pertemuan N" atau null
    "submissions_count"
  }
]
401 : sesi PIN tidak ada
```

### `GET /api/tugas/{assignment}`

Syarat: `is_active = true` dan `class_name` tugas cocok dengan kelas pada sesi PIN.
Mengembalikan detail tugas + daftar submission dengan flag `continued_from_previous` untuk tugas berseries.

### `POST /api/tugas/{assignment}/submit`

`multipart/form-data`

```
Request : {
  "student_name": "string, required, max 100",   // berubah → lihat catatan di bawah
  "file": "file, required"
}

201 : {
  "is_resubmit": false,
  "submission": {
    "id", "student_name", "file_name", "file_ext",
    "submitted_at", "resubmit_count", "can_resubmit"
  }
}
```

Urutan pemeriksaan (berhenti di yang pertama gagal):

```
403 → is_active = false
410 → deadline lewat
401 → sesi PIN tidak ada / kelas tidak cocok
422 → validasi form gagal
409 → sudah submit & tidak ada izin resubmit
500 → error server
```

Pesan sukses resubmit: *"Upload ulang berhasil! Nilai direset, submission lama diganti dengan file baru."*

> **Catatan perubahan (Usulan):** setelah login nama diterapkan, `student_name` tidak lagi dikirim dari klien; server mengambil identitas dari sesi.

### `POST /api/tugas/{assignment}/my-submission`

```
Request : { "student_name": "..." }    // (Usulan) tidak perlu lagi setelah login nama

200 (ada) : {
  "exists": true,
  "submission": {
    "id", "file_name", "file_ext", "file_size", "status",
    "grade", "feedback", "submitted_at",
    "can_resubmit", "can_resubmit_until",
    "resubmit_count", "resubmission_unlocked_at"
  }
}
200 (belum) : { "exists": false, "submission": null, "can_resubmit": false }
```

### `GET /api/tugas/{assignment}/download-attachment`

Berhasil hanya jika: `is_active = true`, `attachment_path` ada, `allow_student_download = true`, dan sesi PIN valid.

### `POST /api/tugas/{assignment}/my-submission/download`

Siswa selalu bisa mengunduh jawabannya sendiri (tidak dipengaruhi `allow_student_download`). Pencocokan memakai nama yang dinormalisasi.

---

## 4. Sisi Guru/Admin (`/api/tugas-admin/...`)

| Method | Endpoint | Handler | Keterangan |
|---|---|---|---|
| `GET` | `/api/tugas-admin` | `index` | Daftar tugas milik guru |
| `GET` | `/api/tugas-admin/meta` | `meta` | Organisasi & kelas (untuk form buat tugas) |
| `POST` | `/api/tugas-admin` | `store` | Buat tugas baru (multi-kelas) |
| `GET` | `/api/tugas-admin/{assignment}` | `show` | Detail tugas + semua submission |
| `PUT` | `/api/tugas-admin/{assignment}` | `update` | Edit tugas |
| `DELETE` | `/api/tugas-admin/{assignment}` | `destroy` | Hapus tugas + semua file |
| `POST` | `/api/tugas-admin/{previous}/continuation` | `storeContinuation` | Buat tugas lanjutan (series) |
| `POST` | `/api/tugas-admin/{assignment}/reopen` | `reopen` | Buka ulang (round baru) |
| `PATCH` | `/api/tugas-admin/{assignment}/toggle-access` | `toggleAccess` | Buka/tutup akses tugas |
| `PATCH` | `/api/tugas-admin/{assignment}/toggle-student-download` | `toggleStudentDownload` | Toggle izin unduh soal |
| `GET` | `/api/tugas-admin/{assignment}/download-attachment` | `downloadAttachment` | Unduh soal (sisi guru) |
| `GET` | `/api/tugas-admin/{assignment}/download-zip` | `downloadZip` | Semua submission sebagai ZIP |
| `GET` | `/api/tugas-admin/{assignment}/export-excel` | `exportExcel` | Ekspor rekap nilai (XLS) |
| `POST` | `/api/tugas-admin/submission/{submission}/grade` | `gradeSubmission` | Beri nilai + feedback |
| `DELETE` | `/api/tugas-admin/submission/{submission}` | `destroySubmission` | Hapus submission + file |
| `GET` | `/api/tugas-admin/submission/{submission}/download` | `downloadSubmission` | Unduh file submission |
| `PATCH` | `/api/tugas-admin/submission/{submission}/resubmission` | `toggleSubmissionResubmission` | Unlock/lock resubmit individual |

### `POST /api/tugas-admin` (buat tugas)

```
Request : {
  "title": "string, required, max 200",
  "subject_name": "string, required, max 100",
  "class_names": ["XII-TKJ-1", "XII-TKJ-2"],     // required, min 1
  "deadline": "datetime, required, after:now",
  "organization_id": "int, required, exists:organizations,id",
  "attachment": "file, opsional, maks 20 MB",
  "description": "string, opsional"
}
```
Server membuat satu tugas per elemen `class_names` dan membersihkan cache tiap kelas.

### `GET /api/tugas-admin/{assignment}`

Mengembalikan ringkasan tugas + seluruh submission:

```
id, student_name, student_class, file_name, file_ext, file_size,
status, grade, feedback, submitted_at,
can_resubmit, can_resubmit_until, resubmit_count, resubmission_unlocked_at
```

### `POST /api/tugas-admin/submission/{submission}/grade`

```
Request : { "grade": 0-100 (numeric, required), "feedback": "string, opsional, max 500" }
```
Status menjadi `graded`; broadcast `AssignmentUpdated` action `graded`.

### `POST /api/tugas-admin/{assignment}/reopen`

```
Request : { "deadline": "datetime, required, after:now", "allow_resubmit": false }
```
Menutup `open_period` aktif, membuat round baru (`round_number + 1`), lalu `is_active = true` dan `deadline` diperbarui. `allow_resubmit = true` mengizinkan **semua** siswa upload ulang di round ini.

### `PATCH /api/tugas-admin/submission/{submission}/resubmission`

```
Request : { "allow": true, "duration_minutes": 1440 }   // default 1440, maks 10080 (7 hari)
```
- `allow = true` → `can_resubmit_until = now + duration`, `resubmission_unlocked_at = now`. Nilai/feedback **tidak** dihapus sampai siswa benar-benar upload ulang.
- `allow = false` → `can_resubmit_until = null`.

### `POST /api/tugas-admin/{previous}/continuation`

```
Request : {
  "title": "string, required",
  "subject_name": "opsional (default mewarisi tugas sebelumnya)",
  "deadline": "datetime, required",
  "description": "opsional",
  "attachment": "file, opsional"
}
```
Tugas lanjutan **selalu dibuat tertutup** (`is_active = false`).

### Unduhan massal

| Endpoint | Hasil |
|---|---|
| `download-zip` | `tugas_{kelas}_{judul}.zip` (file sementara dihapus setelah diunduh) |
| `export-excel` | Rekap nilai dalam XLS |
| `submission/{id}/download` | Satu file submission |

---

## 5. Endpoint Baru (Usulan)

> Belum ada di backend. Nama dan bentuk dapat disesuaikan saat implementasi.

### Siswa

| Method | Endpoint | Keterangan |
|---|---|---|
| `POST` | `/api/tugas/login-siswa` | Login nama lengkap setelah PIN. Body: `{ "name": "..." }` |
| `POST` | `/api/tugas/logout-siswa` | Hapus identitas siswa dari sesi |
| `GET` | `/api/tugas/dashboard` | Dashboard pribadi: tugas aktif + status tiap tugas |

```
POST /api/tugas/login-siswa
200 : { "student": { "id", "name", "class": { "id", "name" } } }
401 : sesi PIN tidak ada
404 : nama tidak terdaftar di kelas ini
422 : nama kosong / terlalu panjang
```
Pencocokan memakai `normalizeName()` (lowercase + squish) terhadap `students.normalized_name` pada kelas dari sesi PIN. Disarankan throttle sama seperti verifikasi PIN.

### Guru/Admin — Absensi & Data Siswa

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/tugas-admin/kelas/{class}/siswa` | Daftar siswa/absensi suatu kelas |
| `POST` | `/api/tugas-admin/kelas/{class}/siswa` | Tambah satu siswa |
| `POST` | `/api/tugas-admin/kelas/{class}/siswa/import` | Impor massal (CSV / daftar nama) |
| `PUT` | `/api/tugas-admin/siswa/{student}` | Ubah nama siswa |
| `DELETE` | `/api/tugas-admin/siswa/{student}` | Hapus siswa |

Aturan: nama unik per kelas (berdasarkan nama ternormalisasi); guru hanya mengelola kelas yang relevan dengannya, admin semua kelas.

---

## 6. Validasi

### Submit (siswa)

| Field | Aturan |
|---|---|
| `student_name` | required, string, max:100 *(berubah setelah login nama)* |
| `file` | required, mimes: pdf/doc/docx/ppt/pptx/xls/xlsx/zip/rar, max 5120 KB (5 MB) |

### Buat tugas (guru)

| Field | Aturan |
|---|---|
| `title` | required, string, max:200 |
| `subject_name` | required, string, max:100 |
| `class_names` | required, array, min:1 |
| `deadline` | required, date, after:now |
| `organization_id` | required, exists:organizations,id |
| `attachment` | nullable, file, max 20480 KB (20 MB) |

---

## 7. Realtime

Detail lengkap ada di `ARCHITECTURE.md` bagian Realtime.

| Event | Nama | Channel |
|---|---|---|
| `AssignmentSubmitted` | `submission.created` | `assignments.{assignment_id}`, `teacher.{teacher_id}` |
| `AssignmentUpdated` | `assignment.updated` | `assignments.{id}`, `class_assignments.{class_slug}`, `teacher.{teacher_id}` |

**Payload `submission.created`:** `submission_id, assignment_id, student_name, student_class, file_name, file_ext, file_size, submitted_at, status, grade, feedback`

**Payload `assignment.updated`:** `assignment_id, action, is_active, allow_student_download, deadline, class_name, title, subject_name, has_attachment, series_label, submissions_count, graded_count, teacher_id, teacher_name, data`

**Nilai `action`:** `graded`, `updated`, `submission_deleted`, `access_changed`, `download_access_changed`, `resubmission_unlocked`, `resubmission_locked`, `submission_replaced`.
