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

## Fase 2 — Siswa: Kumpul Tugas

**Tujuan:** alur submit sampai lihat nilai berjalan penuh.

- [ ] **Detail tugas**
  - Deskripsi dan instruksi
  - Tombol unduh soal (tampil hanya jika `allow_student_download`)
  - Daftar siswa yang sudah mengumpulkan
- [ ] **Form upload**
  - Validasi tipe file: pdf, doc, docx, ppt, pptx, xls, xlsx, zip, rar
  - Validasi ukuran maksimal 5 MB sebelum dikirim
  - Progress bar upload
  - Nama tidak diketik lagi — diambil dari identitas login
- [ ] **Status submission sendiri**
  - Nilai dan feedback
  - Unduh jawaban sendiri
- [ ] **Resubmit**
  - Tombol upload ulang hanya saat `can_resubmit`
  - Hitung mundur dari `resubmit_window_left_seconds`
  - Peringatan bahwa nilai akan direset

---

## Fase 3 — Guru: Masuk dan Buat Tugas

**Tujuan:** guru bisa masuk dan membuat tugas.

- [ ] Akses lewat token (query string atau sesi) + halaman error jika token salah
- [ ] Daftar tugas milik guru dengan filter kelas dan status
- [ ] **Form buat tugas**
  - Pilih organisasi dan **banyak kelas sekaligus** (data dari `/api/tugas-admin/meta`)
  - Judul (maks. 200), mapel (maks. 100), deadline (harus setelah sekarang)
  - Lampiran opsional maks. 20 MB
- [ ] Edit tugas
- [ ] Hapus tugas dengan dialog konfirmasi (file ikut terhapus)

---

## Fase 4 — Guru: Pantau dan Nilai

**Tujuan:** guru bisa memantau dan menilai submission.

- [ ] **Halaman detail tugas**: tabel submission (nama, file, waktu, status, nilai) dengan filter dan pencarian
- [ ] **Beri nilai** 0–100 + feedback maks. 500 karakter (modal atau inline)
- [ ] Unduh satu file submission
- [ ] Unduh semua submission sebagai ZIP
- [ ] Ekspor rekap nilai ke Excel
- [ ] Hapus submission dengan konfirmasi
- [ ] Toggle akses tugas (buka/tutup)
- [ ] Toggle izin unduh soal untuk siswa

---

## Fase 5 — Absensi dan Data Siswa

**Tujuan:** menyediakan data siswa yang menjadi dasar login siswa.

> Perlu keputusan backend dulu — endpoint absensi belum ada di dokumen. Selama belum jadi, login nama di Fase 1 bisa memakai data dummy.

- [ ] Halaman guru/admin untuk input daftar siswa dan absensi per kelas
- [ ] Impor massal (paste atau CSV) agar tidak mengetik satu per satu
- [ ] Validasi nama ganda dalam satu kelas
- [ ] Edit dan hapus data siswa

---

## Fase 6 — Fitur Lanjutan Guru

**Tujuan:** melengkapi fitur kelola tugas tingkat lanjut.

- [ ] **Reopen tugas**
  - Modal deadline baru
  - Opsi `allow_resubmit` untuk semua siswa
- [ ] **Unlock resubmit individual**
  - Pilihan durasi (default 24 jam, maks. 7 hari)
  - Tombol kunci ulang
  - Badge "resubmit dibuka" di tabel
- [ ] **Tugas lanjutan (series)**
  - Form yang mewarisi data tugas sebelumnya
  - Label pertemuan
  - Penanda `continued_from_previous` pada submission
  - Pengingat bahwa tugas lanjutan dibuat tertutup dan harus dibuka manual

---

## Fase 7 — Realtime

**Tujuan:** UI terbarui otomatis. Dikerjakan setelah semua layar statis stabil agar mudah di-debug.

- [ ] **Dashboard guru** — dengarkan `submission.created`: baris baru muncul otomatis, counter naik
- [ ] **Dashboard siswa** — dengarkan `assignment.updated` dan tangani tiap `action`:
  - `graded`
  - `updated`
  - `submission_deleted`
  - `access_changed`
  - `download_access_changed`
  - `resubmission_unlocked`
  - `resubmission_locked`
  - `submission_replaced`
- [ ] Cadangan bila koneksi putus: refetch saat tab aktif kembali

---

## Fase 8 — Polish dan Rilis

- [ ] State kosong, error, dan loading di semua halaman
- [ ] Uji di HP (layar kecil) dan koneksi lambat; tangani gagal-unggah dan coba lagi
- [ ] Aksesibilitas dasar (fokus keyboard, kontras)
- [ ] Alihkan route Blade legacy (`/tugas-lama`, `/tugas-admin-lama`) ke SPA setelah terverifikasi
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
