# Roadmap Frontend — Fitur Submission

> Disusun dari `SUBMISSION.md` dan revisi alur siswa (login nama lengkap sesuai absensi + dashboard pribadi, absensi per kelas oleh guru/admin).
> Asumsi: React SPA di `/siswa/` dan `/guru/` yang memakai API JSON. Urutan dari fondasi ke fitur; tiap fase menghasilkan sesuatu yang bisa dicoba sendiri sebelum lanjut.

---

## Daftar Isi

1. [Fase 0 — Fondasi](#fase-0--fondasi)
2. [Fase 1 — Siswa: Masuk dan Dashboard](#fase-1--siswa-masuk-dan-dashboard)
3. [Fase 2 — Siswa: Kumpul Tugas](#fase-2--siswa-kumpul-tugas)
4. [Fase 3 — Guru: Masuk dan Buat Tugas](#fase-3--guru-masuk-dan-buat-tugas)
5. [Fase 4 — Guru: Pantau dan Nilai](#fase-4--guru-pantau-dan-nilai)
6. [Fase 5 — Absensi dan Data Siswa](#fase-5--absensi-dan-data-siswa)
7. [Fase 6 — Fitur Lanjutan Guru](#fase-6--fitur-lanjutan-guru)
8. [Fase 7 — Realtime](#fase-7--realtime)
9. [Fase 8 — Polish dan Rilis](#fase-8--polish-dan-rilis)
10. [Ringkasan Urutan](#ringkasan-urutan)
11. [Keputusan yang Perlu Diambil](#keputusan-yang-perlu-diambil)

---

## Fase 0 — Fondasi — SELESAI

**Tujuan:** kerangka yang dipakai semua halaman.

- [x] Struktur folder dan routing dua area: `/siswa/*` dan `/guru/*`
- [x] API client terpusat dengan satu tempat penanganan error:
  - `401` sesi habis / PIN tidak valid
  - `403` tugas ditutup
  - `410` deadline lewat
  - `409` duplikat submission
  - `422` validasi gagal
  - `429` terkena throttle
- [x] State sesi siswa (PIN + identitas) dan guru (token)
- [x] Komponen dasar: tombol, input, modal, toast, badge status
- [x] Skala desain: warna sage hijau lembut, tipografi, dan layout mobile-first
- [x] Build Vite berhasil dan server pengembangan dapat dijalankan

---

## Fase 1 — Siswa: Masuk dan Dashboard — SELESAI DENGAN DATA DUMMY

**Tujuan:** siswa bisa masuk dan melihat tugas kelasnya.

- [x] **Halaman PIN kelas**
  - Input 6 digit numerik dengan validasi klien
  - Pesan jika PIN salah atau nama tidak terdaftar
  - PIN demo: `123456`
- [x] **Input nama lengkap dalam satu halaman PIN**
  - Data dummy siswa digunakan karena endpoint backend absensi belum tersedia
  - Nama demo: `Alya Putri`, `Bima Saputra`, `Citra Dewi`, `Dimas Pratama`, atau `Rani Nurhaliza`
  - Submit berhasil langsung membuka dashboard pribadi
- [x] **Dashboard siswa**
  - Daftar tugas aktif dengan judul, mapel, deadline, dan label pertemuan
  - Filter status: semua, belum dikumpulkan, terkumpul, dan dinilai
  - Route detail tugas tersedia sebagai placeholder untuk Fase 2

> Backend login nama, endpoint dashboard, dan data absensi masih mengikuti fase B1–B4 pada `ROADMAP.md`; integrasi akan mengganti data dummy setelah endpoint tersedia.

---

## Fase 2 — Siswa: Kumpul Tugas — SELESAI

**Tujuan:** alur submit sampai lihat nilai berjalan penuh.

- [x] **Detail tugas**
  - Deskripsi dan instruksi
  - Tombol unduh soal (tampil hanya jika `allow_student_download`)
  - Daftar siswa yang sudah mengumpulkan
- [x] **Form upload**
  - Validasi tipe file: pdf, doc, docx, ppt, pptx, xls, xlsx, zip, rar
  - Validasi ukuran maksimal 5 MB sebelum dikirim
  - Progress bar upload
  - Nama tidak diketik lagi — diambil dari identitas login
- [x] **Status submission sendiri**
  - Nilai dan feedback
  - Unduh jawaban sendiri
- [x] **Resubmit**
  - Tombol upload ulang hanya saat `can_resubmit`
  - Hitung mundur dari `resubmit_window_left_seconds`
  - Peringatan bahwa nilai akan direset

---

## Fase 3 — Guru: Masuk dan Buat Tugas — SELESAI

**Tujuan:** guru bisa masuk dan membuat tugas.

- [x] Akses lewat token (query string atau sesi) + halaman error jika token salah
- [x] Daftar tugas milik guru dengan filter kelas dan status
- [x] **Form buat tugas**
  - Pilih organisasi dan **banyak kelas sekaligus** (data dari `/api/tugas-admin/meta`)
  - Judul (maks. 200), mapel (maks. 100), deadline (harus setelah sekarang)
  - Lampiran opsional maks. 20 MB
- [x] Edit tugas
- [x] Hapus tugas dengan dialog konfirmasi (file ikut terhapus)

---

## Fase 4 — Guru: Pantau dan Nilai

**Tujuan:** guru bisa memantau dan menilai submission.

- [x] **Halaman detail tugas**: tabel submission (nama, file, waktu, status, nilai) dengan filter dan pencarian
- [x] **Beri nilai** 0–100 + feedback maks. 500 karakter (modal atau inline)
- [x] Unduh satu file submission
- [x] Unduh semua submission sebagai ZIP
- [x] Ekspor rekap nilai ke Excel
- [x] Hapus submission dengan konfirmasi
- [x] Toggle akses tugas (buka/tutup)
- [x] Toggle izin unduh soal untuk siswa

---

## Fase 5 — Absensi dan Data Siswa — SELESAI DENGAN ENDPOINT USULAN

**Tujuan:** menyediakan data siswa yang menjadi dasar login siswa.

- [x] Halaman guru/admin untuk input daftar siswa dan absensi per kelas
- [x] Impor massal (paste atau CSV) agar tidak mengetik satu per satu
- [x] Validasi nama ganda dalam satu kelas
- [x] Edit dan hapus data siswa

---

## Fase 6 — Fitur Lanjutan Guru

**Tujuan:** melengkapi fitur kelola tugas tingkat lanjut.

- [x] **Reopen tugas**
  - Modal deadline baru
  - Opsi `allow_resubmit` untuk semua siswa
- [x] **Unlock resubmit individual**
  - Pilihan durasi (default 24 jam, maks. 7 hari)
  - Tombol kunci ulang
  - Badge "resubmit dibuka" di tabel
- [x] **Tugas lanjutan (series)**
  - Form yang mewarisi data tugas sebelumnya
  - Label pertemuan
  - Penanda `continued_from_previous` pada submission
  - Pengingat bahwa tugas lanjutan dibuat tertutup dan harus dibuka manual

---

## Fase 7 — Realtime

**Tujuan:** UI terbarui otomatis. Dikerjakan setelah semua layar statis stabil agar mudah di-debug.

- [x] **Dashboard guru** — dengarkan `submission.created`: baris baru muncul otomatis, counter naik
- [x] **Dashboard siswa** — dengarkan `assignment.updated` dan tangani tiap `action`:
  - [x] `graded`
  - [x] `updated`
  - [x] `submission_deleted`
  - [x] `access_changed`
  - [x] `download_access_changed`
  - [x] `resubmission_unlocked`
  - [x] `resubmission_locked`
  - [x] `submission_replaced`
- [x] Cadangan bila koneksi putus: refetch saat tab aktif kembali

---

## Fase 8 — Polish dan Rilis

- [x] State kosong, error, dan loading di semua halaman utama
- [x] Tangani layar kecil, koneksi lambat, gagal-unggah, dan coba lagi
- [x] Aksesibilitas dasar (fokus keyboard, escape/focus modal, skip link, kontras)
- [x] Siapkan pengalihan route Blade legacy ke SPA
- [ ] Build produksi dan deploy ke VPS

---

## Ringkasan Urutan

| Fase | Fokus | Hasil yang bisa dicoba |
|---|---|---|
| 0 | Fondasi | Kerangka + routing jalan |
| 1 | Siswa: masuk + dashboard | Login PIN/nama, daftar tugas |
| 2 | Siswa: kumpul tugas | Upload, status, resubmit |
| 3 | Guru: masuk + buat tugas | Buat tugas multi-kelas |
| 4 | Guru: pantau + nilai | Beri nilai, ZIP, Excel |
| 5 | Absensi | Data siswa per kelas |
| 6 | Fitur lanjutan | Reopen, resubmit individual, series |
| 7 | Realtime | Update otomatis tanpa refresh |
| 8 | Polish + rilis | Siap dipakai |

---

## Keputusan yang Perlu Diambil

1. **Backend login siswa dan absensi** — endpoint dan skema tabel (`students`, relasi ke kelas) belum ada di dokumen.
2. **Keamanan login nama** — nama lengkap mudah ditebak; putuskan apakah cukup atau perlu faktor tambahan (misalnya NIS atau tanggal lahir).
3. **Library realtime di frontend** — dokumen hanya menyebut event dan channel, belum klien yang dipakai.
