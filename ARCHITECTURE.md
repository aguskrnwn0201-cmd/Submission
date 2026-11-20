# ARCHITECTURE — Fitur Submission

> Struktur sistem, schema database, relasi, alur, storage, cache, dan realtime.
> Bagian bertanda **(Usulan)** belum ada di backend.

---

## 1. Gambaran Umum

```
┌───────────────┐        ┌───────────────┐
│  React SPA    │        │  Blade legacy │
│  /siswa /guru │        │  (sementara)  │
└──────┬────────┘        └──────┬────────┘
       │  JSON API              │  form HTML
       └───────────┬────────────┘
                   ▼
        ┌─────────────────────┐
        │ Laravel Controllers │
        │  Public  /  Admin   │
        └──────┬──────────────┘
               ▼
        ┌─────────────────────┐        ┌───────────────┐
        │ AssignmentSeries    │───────▶│ Database      │
        │ Service             │        └───────────────┘
        └──────┬──────────────┘        ┌───────────────┐
               ├──────────────────────▶│ Disk `local`  │
               │                       └───────────────┘
               ▼
        ┌─────────────────────┐
        │ Events (broadcast)  │──▶ Channel realtime ──▶ SPA
        └─────────────────────┘
```

Dua antarmuka (SPA dan Blade) memakai **controller dan API yang sama**.

## 2. Aktor dan Akses

| Aktor | Mekanisme | Penyimpanan identitas |
|---|---|---|
| Siswa | PIN kelas 6 digit + **nama lengkap sesuai absensi** | Session: `assignment_class_pin` + identitas siswa **(Usulan)** |
| Guru | Token (`?token=` atau session) dicocokkan ke `teachers` (`is_active=true`) | `session('teacher_token')` |
| Admin/Teknisi/Staff | Login Laravel (`auth()`), role ∈ admin, teknisi, staff, technician | Session Laravel |

Resolusi akses di `AssignmentAdminController::resolveAccess()`:

```
1. auth()->check() + role ∈ [admin, teknisi, staff, technician]  → role: admin
2. token query/session → cocokkan ke teachers                      → role: teacher
3. tidak keduanya                                                  → role: null (401/403)
```

Guru hanya mengakses tugas dengan `teacher_id` miliknya; admin tanpa filter.

## 3. Schema Database

### `assignments`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | bigint PK | |
| `series_id` | uuid nullable | UUID yang sama untuk semua tugas dalam satu series |
| `session_number` | uint nullable | Nomor pertemuan (1, 2, 3, …) |
| `teacher_id` | FK → teachers | |
| `organization_id` | FK → organizations | |
| `title` | string | |
| `description` | text nullable | |
| `subject_name` | string | |
| `class_name` | string | Teks, misal `XII-TKJ-1` |
| `deadline` | datetime | |
| `is_active` | boolean | Terbuka untuk siswa atau tidak |
| `allow_student_download` | boolean | Izin siswa unduh soal |
| `attachment_path` | string nullable | |
| `attachment_name` | string nullable | |
| `attachment_size` | string nullable | Teks, misal "1.2 MB" |

### `assignment_submissions`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | bigint PK | |
| `assignment_id` | FK → assignments (cascade delete) | |
| `open_period_id` | FK nullable | Null = round pertama implisit |
| `student_id` | FK → students nullable | **(Usulan)** identitas siswa terdaftar |
| `student_name` | string | Nama siswa |
| `student_class` | string | |
| `file_path` | string | Path di `storage/app/local` |
| `file_name` | string | Nama asli, dipakai saat download |
| `file_size` | string nullable | Misal `245.3 KB` |
| `file_ext` | string nullable | Misal `pdf` |
| `status` | enum | `submitted` \| `graded` |
| `grade` | decimal(5,2) nullable | 0–100 |
| `feedback` | text nullable | |
| `submitted_at` | timestamp | Atau upload ulang terakhir |
| `can_resubmit_until` | timestamp nullable | Jendela resubmit individual |
| `resubmit_count` | tinyint default 0 | |
| `resubmission_unlocked_at` | timestamp nullable | |

**Accessor (tidak disimpan):**
- `can_resubmit` → `can_resubmit_until` ada **dan** `>= now()`
- `resubmit_window_left_seconds` → sisa detik, atau `null`

**Scope:** `scopeCurrentlyResubmittable()` → `can_resubmit_until >= now`.

### `assignment_open_periods`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | bigint PK | |
| `assignment_id` | FK → assignments (cascade delete) | |
| `round_number` | uint | Ke-N kali dibuka (mulai 1) |
| `opened_at` | datetime | |
| `deadline` | datetime | Deadline khusus round ini |
| `allow_resubmit` | boolean default false | Izinkan **semua** siswa resubmit |
| `closed_at` | datetime nullable | Null = masih terbuka |

### `students` **(Usulan)**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | bigint PK | |
| `lab_class_id` | FK → lab_classes | Relasi ke kelas |
| `name` | string | Nama lengkap sesuai absensi |
| `normalized_name` | string | `lowercase + squish`, dipakai untuk pencocokan |
| unique | `(lab_class_id, normalized_name)` | Cegah nama ganda per kelas |

> Jika "absensi" juga mencakup kehadiran per tanggal, tambahkan tabel `attendances` (lihat pertanyaan terbuka di `PRD.md`).

## 4. Relasi Antar Model

```
Teacher
  └── hasMany → Assignment

Organization
  └── hasMany → Assignment

LabClass
  ├── pin → dipakai verifyPin()
  ├── (class_name dicocokkan via string dengan Assignment, bukan FK)
  └── hasMany → Student                          (Usulan)

Student                                          (Usulan)
  ├── belongsTo → LabClass
  └── hasMany   → AssignmentSubmission

Assignment
  ├── belongsTo → Teacher
  ├── belongsTo → Organization
  ├── hasMany   → AssignmentSubmission
  ├── hasMany   → AssignmentOpenPeriod
  ├── series_id → UUID shared (self-reference via service, bukan FK)
  └── session_number → urutan dalam series

AssignmentOpenPeriod
  ├── belongsTo → Assignment
  └── hasMany   → AssignmentSubmission (via open_period_id)

AssignmentSubmission
  ├── belongsTo → Assignment
  ├── belongsTo → AssignmentOpenPeriod (nullable)
  ├── belongsTo → Student (nullable)             (Usulan)
  ├── [accessor] can_resubmit
  └── [accessor] resubmit_window_left_seconds
```

## 5. Alur Utama

### 5.1 Masuk Siswa
```
PIN kelas (POST /api/tugas/pin)
   → session: assignment_class_pin
Nama lengkap (login siswa)                       (Usulan)
   → cocokkan normalized_name di kelas tersebut
   → session: identitas siswa
Dashboard pribadi
```

### 5.2 Submit
Urutan pemeriksaan:
```
403 → is_active = false
410 → deadline lewat (isExpired())
401 → sesi PIN tidak ada / kelas tidak cocok
422 → validasi form gagal
409 → sudah submit & tidak ada izin resubmit
500 → error server
```
Alur simpan:
```
1. Cek duplikat (normalisasi nama / student_id)
2. Tentukan apakah resubmit (individual unlock / mass allow_resubmit)
3. Upload ke storage/app/submissions/{orgSlug}/{className}/{assignmentId}/
4. DB Transaction:
   - Resubmit  → update record existing (hapus file lama, reset grade/feedback,
                 tutup can_resubmit_until, resubmit_count + 1)
   - Submit baru → create AssignmentSubmission
5. Bust cache kelas
6. Broadcast event
```

### 5.3 Resubmission
Dua mekanisme, bisa aktif bersamaan; **individual diprioritaskan**.
- **Massal:** `currentOpenPeriod()->allow_resubmit === true`.
- **Individual:** `can_resubmit_until = now + duration_minutes` (default 1440, maks 10080). Grade/feedback baru dihapus saat siswa benar-benar upload ulang.

### 5.4 Reopen
`AssignmentSeriesService::reopen()`:
1. Tutup semua `open_period` aktif (`closed_at = now`)
2. Buat `open_period` baru (`round_number + 1`)
3. Set `is_active = true`, `deadline = deadline baru`

### 5.5 Series
`AssignmentSeriesService::continueFrom()`:
1. Jika `$previous` belum punya `series_id` → beri UUID baru dan `session_number = 1`
2. Buat tugas baru: `series_id` sama, `session_number + 1`, mewarisi `teacher_id`, `organization_id`, `class_name`
3. `is_active = false` (guru membuka manual)

Helper model: `isPartOfSeries()`, `seriesSiblings()`, `previousSession()`. Flag `continued_from_previous` dihitung dari kemunculan nama yang sama di pertemuan sebelumnya.

## 6. Storage

Disk `local` (tidak publik), diakses lewat controller:

```
storage/app/
├── submissions/{orgSlug}/{className}/{assignmentId}/{randomHash}.{ext}   # file siswa
├── attachments/{orgSlug}/{className}/{randomHash}.{ext}                  # soal dari guru
└── temp/tugas_{kelas}_{judul}.zip                                        # ZIP sementara (dihapus setelah download)
```

`{orgSlug}` dan `{className}` diproses `safeSlug()` (lowercase, spasi/karakter khusus → `_`).
Cleanup on error: jika file terupload tapi transaksi DB gagal, file langsung dihapus.

## 7. Cache

| Key | TTL | Invalidasi |
|---|---|---|
| `active_assignments_class_{classId}` | 2 menit | Setiap perubahan `is_active`, `deadline`, tambah/hapus tugas |

## 8. Realtime

Keduanya memakai `ShouldBroadcastNow` (sinkronus, tanpa queue worker).

| Event | Nama | Channel | Pemicu |
|---|---|---|---|
| `AssignmentSubmitted` | `submission.created` | `assignments.{id}`, `teacher.{teacher_id}` | Submit **baru** (bukan resubmit) |
| `AssignmentUpdated` | `assignment.updated` | `assignments.{id}`, `class_assignments.{class_slug}`, `teacher.{teacher_id}` | Semua perubahan dari guru + resubmit |

Nilai `action` pada `AssignmentUpdated`: `graded`, `updated`, `submission_deleted`, `access_changed`, `download_access_changed`, `resubmission_unlocked`, `resubmission_locked`, `submission_replaced`.

## 9. Keputusan Arsitektur

| Keputusan | Alasan |
|---|---|
| Siswa tanpa akun, identitas dari PIN + nama terdaftar | Menekan kompleksitas; sesuai kebiasaan lab |
| Guru via token | Akses cepat tanpa manajemen password |
| Disk non-publik + download via controller | File siswa tidak boleh terbuka lewat URL |
| Broadcast sinkronus | Tidak perlu menjalankan queue worker |
| Satu API untuk SPA dan Blade | Mencegah duplikasi logika selama masa transisi |
