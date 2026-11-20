# PRD — Fitur Submission (Lab Management System)

> Product Requirements Document. Menjelaskan **apa** dan **kenapa**. Detail teknis ada di `ARCHITECTURE.md` dan `API.md`.

---

## 1. Latar Belakang

Pengumpulan tugas di lab komputer perlu cepat, tanpa ribet akun, dan mudah dipantau guru. Siswa tidak memiliki akun sistem, sehingga identitas dibangun dari **PIN kelas** dan **nama lengkap yang terdaftar di absensi sekolah**.

## 2. Tujuan

1. Siswa mengumpulkan file tugas secara digital tanpa membuat akun.
2. Setiap siswa punya **dashboard pribadi** untuk melihat tugas, status, nilai, dan feedback.
3. Guru memantau, menilai, dan mengunduh seluruh submission dengan mudah.
4. Guru dapat membuka ulang tugas dan memberi kesempatan upload ulang.
5. Perubahan terlihat **realtime** di sisi guru dan siswa.

### Bukan Tujuan (Non-Goals)

- Sistem akun/password untuk siswa.
- Penilaian otomatis atau pemeriksaan plagiarisme.
- Penyimpanan riwayat versi file (upload ulang **menimpa** file lama).
- Aplikasi mobile native (cukup web responsif).

## 3. Aktor

| Aktor | Cara masuk | Kemampuan utama |
|---|---|---|
| **Siswa** | PIN kelas (6 digit) + nama lengkap sesuai absensi | Lihat dashboard, submit/resubmit, lihat nilai, unduh soal (jika diizinkan) & jawaban sendiri |
| **Guru** | Token | Kelola tugas miliknya, nilai, unlock resubmit, series, **input absensi per kelas** |
| **Admin / Teknisi / Staff** | Login Laravel | Semua kemampuan guru untuk **semua** tugas dan kelas |

## 4. Fitur

### 4.1 Siswa
- Masuk dengan PIN kelas, lalu nama lengkap (harus terdaftar di absensi kelas).
- Dashboard pribadi: daftar tugas aktif, status (belum kumpul / terkumpul / dinilai), nilai, feedback.
- Submit file: pdf, doc, docx, ppt, pptx, xls, xlsx, zip, rar — maks. **5 MB**.
- Unduh soal dari guru (bila diizinkan) dan unduh jawaban sendiri (selalu boleh).
- Upload ulang saat jendela resubmit terbuka.

### 4.2 Guru / Admin
- Buat tugas untuk **banyak kelas sekaligus** (lampiran soal maks. 20 MB).
- Edit, hapus (beserta file), buka/tutup akses, toggle izin unduh soal.
- Pantau submission, beri nilai 0–100 + feedback (maks. 500 karakter).
- Unduh satu file, unduh semua sebagai ZIP, ekspor rekap ke Excel.
- Buka ulang tugas (round baru) dengan deadline baru; opsi resubmit massal.
- Buka resubmit **individual** dengan durasi (default 24 jam, maks. 7 hari).
- Buat tugas lanjutan (series) antar pertemuan.
- **Input dan kelola absensi (daftar siswa) per kelas** — dasar login siswa.

## 5. Aturan Bisnis Utama

1. Tugas ditutup guru → siswa tidak bisa submit (`403`).
2. Deadline lewat → submit ditolak (`410`).
3. Kelas dari sesi PIN harus cocok dengan kelas tugas (`401`).
4. Satu siswa satu submission per tugas (nama dinormalisasi); duplikat ditolak (`409`).
5. Resubmit mereset nilai dan feedback; jendela resubmit hanya sekali pakai.
6. Tugas lanjutan selalu dibuat tertutup dan dibuka manual oleh guru.
7. Guru hanya mengelola tugasnya sendiri; admin mengelola semua.

Daftar lengkap: lihat bagian Business Rules di `AGENTS.md` dan `ARCHITECTURE.md`.

## 6. Kebutuhan Non-Fungsional

| Aspek | Target |
|---|---|
| Keamanan file | Disimpan di disk non-publik, diunduh lewat controller |
| Rate limit | PIN verify dan submit: 10 request/menit per IP |
| Performa | Daftar tugas aktif di-cache 2 menit per kelas |
| Realtime | Event broadcast sinkronus, tanpa queue worker |
| Perangkat | Mobile-first (siswa kemungkinan memakai HP) |
| Integritas | Tidak ada file yatim di storage saat terjadi error |

## 7. Perubahan dari Versi Sebelumnya

| Sebelumnya | Sekarang |
|---|---|
| Siswa mengetik nama bebas saat submit | Siswa login dengan nama lengkap sesuai absensi |
| Tidak ada halaman pribadi siswa | Setiap siswa punya dashboard sendiri |
| Tidak ada data siswa di sistem | Guru/admin menginput absensi per kelas |

## 8. Pertanyaan Terbuka

1. **Keamanan login nama** — nama lengkap mudah ditebak. Cukup, atau perlu faktor tambahan (NIS / tanggal lahir)?
2. **Cakupan "absensi"** — hanya daftar siswa per kelas (roster), atau juga catatan kehadiran per tanggal?
3. **Data lama** — submission lama yang `student_name`-nya bebas: dimigrasi ke `student_id` atau dibiarkan?
4. **Pencocokan nama** — bagaimana menangani nama kembar dalam satu kelas?
5. **Library realtime** di frontend — belum ditentukan.

## 9. Kriteria Selesai (Acceptance)

- [ ] Siswa dapat masuk dengan PIN + nama terdaftar dan melihat dashboard sendiri.
- [ ] Nama yang tidak terdaftar ditolak dengan pesan jelas.
- [ ] Submit, resubmit, dan unduh jawaban berjalan sesuai aturan bisnis.
- [ ] Guru dapat input absensi, membuat tugas multi-kelas, menilai, dan ekspor.
- [ ] Perubahan nilai/akses/resubmit muncul realtime tanpa refresh.
- [ ] Route Blade legacy sudah dialihkan ke SPA.
