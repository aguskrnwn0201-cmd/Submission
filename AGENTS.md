# AGENTS.md — Panduan untuk AI Coding Assistant

> File ini dibaca di awal setiap sesi. Singkat, tegas, dan harus selalu sinkron dengan kode.
> Bagian bertanda **(ASUMSI)** belum dikonfirmasi — ubah sesuai kondisi proyek yang sebenarnya.

---

## 1. Ringkasan Proyek

**Fitur Submission** pada Lab Management System: siswa mengumpulkan file tugas secara digital, guru memantau, menilai, dan membuka ulang tugas.

- Siswa **tanpa akun/password**: masuk dengan **PIN kelas (6 digit)**, lalu **nama lengkap sesuai absensi sekolah** untuk membuka **dashboard pribadi**.
- Guru masuk dengan **token** (bukan password). Admin/teknisi/staff memakai login Laravel biasa.
- Guru/admin menginput **absensi (daftar siswa) per kelas** — ini dasar login siswa.
- Update realtime lewat broadcast event.

## 2. Stack

| Lapisan | Teknologi |
|---|---|
| Backend | Laravel (controller + service + event broadcast) |
| Frontend | React SPA (`/siswa/`, `/guru/`) memakai API JSON |
| Legacy | Blade (`/tugas-lama`, `/tugas-admin-lama`) — hanya dipertahankan sementara |
| Realtime | Laravel Broadcasting (`ShouldBroadcastNow`, tanpa queue worker) |
| Storage file | Disk `local` (tidak publik), diakses lewat controller |
| Build frontend | **(ASUMSI)** Vite |
| Styling | **(ASUMSI)** Tailwind CSS — lihat `DESIGN.md` |

## 3. Dokumen Rujukan

Baca dokumen yang relevan **sebelum** menulis kode. Jangan menebak.

| Butuh tahu soal… | Baca |
|---|---|
| Tujuan & lingkup | `PRD.md` |
| Urutan pengerjaan | `ROADMAP.md`, `ROADMAP-FRONTEND.md` |
| Struktur sistem, schema DB, alur | `ARCHITECTURE.md` |
| Endpoint, request/response, kode error | `API.md` |
| Tampilan & komponen | `DESIGN.md` |
| Struktur kode React, state, error handling | `FRONTEND.md` |
| Cara menjalankan | `README.md` |

## 4. Struktur Folder Penting

```
app/Http/Controllers/AssignmentPublicController.php   # sisi siswa
app/Http/Controllers/AssignmentAdminController.php    # sisi guru/admin
app/Services/AssignmentSeriesService.php              # series, normalisasi nama, reopen, toggle
app/Models/Assignment.php
app/Models/AssignmentSubmission.php
app/Models/AssignmentOpenPeriod.php
app/Events/AssignmentSubmitted.php
app/Events/AssignmentUpdated.php
routes/api.php                                        # semua route API submission
routes/web.php                                        # Blade legacy + redirect ke SPA
resources/views/assignments/                          # view Blade legacy
```

## 5. Aturan Bisnis yang TIDAK BOLEH Dilanggar

1. Siswa tidak bisa submit jika `is_active = false` → `403`.
2. Submit ditolak jika deadline lewat → `410` (bukan `403`).
3. `class_name` dari sesi PIN harus cocok dengan `class_name` tugas → `401`.
4. Anti-duplikat memakai nama yang dinormalisasi (`lowercase + squish`) → `409`.
5. Individual unlock (`can_resubmit_until >= now`) mengalahkan gate lain untuk resubmit.
6. Resubmit **selalu** mereset `grade`, `feedback`, `status` kembali ke `submitted`.
7. Jendela resubmit **sekali pakai** — di-null setelah upload ulang berhasil.
8. File lama **wajib dihapus** dari storage saat resubmit.
9. Jika upload berhasil tapi transaksi DB gagal, file **langsung dihapus** (tidak ada file yatim).
10. Guru tidak boleh menilai/menghapus/unlock submission milik guru lain → `403`.
11. Tugas lanjutan (series) **selalu dibuat tertutup** (`is_active = false`).
12. Setiap perubahan `is_active`, `deadline`, atau tambah/hapus tugas **wajib** membersihkan cache `active_assignments_class_{classId}`.
13. PIN verify dan submit dibatasi **10 request/menit per IP**.

## 6. Konvensi

- Bahasa teks UI: **Indonesia**. Identifier kode dan nama commit: **(ASUMSI)** Inggris.
- Validasi dilakukan di **dua sisi**: klien untuk UX, server sebagai sumber kebenaran.
- Semua error API dipetakan di satu tempat (lihat `FRONTEND.md`), bukan per halaman.
- Jangan membuat file/endpoint baru tanpa mencocokkan dengan `API.md` lebih dulu.
- Setiap perubahan perilaku harus memperbarui dokumen terkait di commit yang sama.

## 7. Cara Kerja yang Diharapkan dari AI

Pemilik proyek adalah pembelajar yang ingin **memahami tiap langkah**, bukan menerima kode sekaligus banyak.

1. Kerjakan **satu fase / satu tugas kecil** per sesi sesuai `ROADMAP.md`.
2. Sebelum menulis kode, jelaskan singkat **apa yang akan dibuat dan kenapa**.
3. Beri langkah yang bisa diuji sendiri (perintah, URL, atau hasil yang diharapkan).
4. Jika ada yang ambigu atau bertentangan dengan dokumen, **tanyakan**, jangan menebak.
5. Jangan mengubah file di luar lingkup tugas. Sebutkan jika ada yang perlu diubah di luar itu.
6. Jangan menyentuh route/view Blade legacy kecuali diminta.
7. Jangan menyimpan kredensial, token, atau data rahasia di kode maupun dokumen.

## 8. Perintah Umum **(ASUMSI — verifikasi)**

```bash
# Backend
composer install
php artisan migrate
php artisan serve

# Frontend
npm install
npm run dev
npm run build
```

## 9. Status Dokumen

- Dokumen ini mencerminkan revisi: siswa login dengan nama lengkap sesuai absensi, dashboard pribadi per siswa, guru/admin menginput absensi per kelas.
- Endpoint dan tabel yang ditandai **(Usulan)** di `API.md` / `ARCHITECTURE.md` belum ada di backend.
