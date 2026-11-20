# DESIGN — Fitur Submission

> Panduan tampilan agar semua halaman konsisten.
> **Belum ada keputusan visual dari kamu** — nilai warna, font, dan spacing di bawah adalah **usulan awal**. Ganti sesuai selera, lalu anggap file ini sebagai acuan tetap.

---

## 1. Prinsip

1. **Mobile-first.** Siswa kemungkinan membuka dari HP; desain dari layar kecil dulu, baru melebar ke desktop.
2. **Status harus terbaca sekilas.** Belum kumpul, terkumpul, dinilai, ditutup, dan terlambat dibedakan dengan warna **dan** teks/ikon (jangan hanya warna).
3. **Satu aksi utama per layar.** Misalnya di detail tugas siswa: tombol "Kumpulkan".
4. **Pesan error spesifik.** `403`, `410`, `409`, dan `401` punya pesan berbeda (lihat `FRONTEND.md`).
5. **Aksi merusak butuh konfirmasi.** Hapus tugas/submission dan upload ulang (nilai direset) wajib dialog konfirmasi.
6. **Tidak ada layar kosong yang membingungkan.** Selalu sediakan state loading, kosong, dan error.

## 2. Design Tokens (Usulan)

### Warna

| Token | Fungsi | Nilai usulan |
|---|---|---|
| `--color-primary` | Aksi utama, tautan | `#2563EB` |
| `--color-primary-hover` | Hover/aktif | `#1D4ED8` |
| `--color-bg` | Latar halaman | `#F8FAFC` |
| `--color-surface` | Kartu, modal | `#FFFFFF` |
| `--color-border` | Garis, pembatas | `#E2E8F0` |
| `--color-text` | Teks utama | `#0F172A` |
| `--color-text-muted` | Teks sekunder | `#64748B` |

### Warna Status

| Status | Makna | Warna usulan | Label |
|---|---|---|---|
| Belum kumpul | Siswa belum submit | Abu `#64748B` | "Belum dikumpulkan" |
| Terkumpul | `submitted` | Biru `#2563EB` | "Terkumpul" |
| Dinilai | `graded` | Hijau `#16A34A` | "Dinilai" |
| Dapat upload ulang | `can_resubmit` | Kuning `#CA8A04` | "Bisa upload ulang" |
| Ditutup | `is_active = false` | Abu gelap `#475569` | "Ditutup" |
| Terlambat | Deadline lewat | Merah `#DC2626` | "Terlambat" |

### Tipografi

| Elemen | Usulan |
|---|---|
| Font | Sistem (sans-serif) atau satu font web, mis. Inter |
| Judul halaman | 24 px / semibold |
| Judul kartu | 18 px / semibold |
| Teks isi | 16 px / regular (minimum 16 px di HP agar tidak ter-zoom) |
| Teks kecil | 14 px |

### Spacing, Radius, Bayangan

- Skala spacing: kelipatan 4 px (4, 8, 12, 16, 24, 32).
- Radius: 8 px (input, tombol), 12 px (kartu, modal).
- Bayangan: tipis hanya pada kartu dan modal.

## 3. Breakpoint

| Nama | Lebar | Catatan |
|---|---|---|
| Mobile | < 640 px | Satu kolom, tabel diubah jadi kartu |
| Tablet | 640–1024 px | Dua kolom bila perlu |
| Desktop | > 1024 px | Dashboard guru memakai tabel penuh |

## 4. Komponen

### Dasar
- **Button**: primary, secondary, danger, ghost; state loading (spinner + disabled).
- **Input / Select / Textarea**: label di atas, pesan error di bawah.
- **PIN Input**: 6 kotak numerik, keyboard angka di HP, otomatis lanjut ke kotak berikutnya.
- **Badge Status**: sesuai tabel warna status di atas.
- **Modal / Dialog konfirmasi**: judul, penjelasan dampak, tombol batal dan konfirmasi.
- **Toast**: sukses, error, info; hilang otomatis.
- **Skeleton**: untuk daftar dan detail saat memuat.
- **Empty state**: ikon sederhana + kalimat + (bila perlu) tombol aksi.

### Domain
- **Kartu Tugas** (dashboard siswa): judul, mapel, label "Pertemuan N", deadline + sisa waktu, badge status.
- **Uploader File**: area pilih file, nama + ukuran, validasi tipe/ukuran, progress bar, tombol coba lagi.
- **Hitung Mundur**: untuk deadline dan jendela resubmit (`resubmit_window_left_seconds`).
- **Tabel Submission** (guru): kolom nama, file, waktu, status, nilai, aksi; menjadi kartu di mobile.
- **Form Nilai**: input 0–100 + feedback (counter 500 karakter).
- **Panel Aksi Tugas** (guru): toggle akses, toggle izin unduh soal, reopen, tugas lanjutan.
- **Pemilih Kelas Multi-pilih** (buat tugas).
- **Tabel Absensi**: daftar siswa per kelas, tambah, impor, hapus.

## 5. Halaman Utama (Wireframe Teks)

### Siswa — Dashboard
```
[ Header: nama siswa · kelas · tombol Keluar ]
[ Kartu Tugas ]  Judul · Mapel · Pertemuan 2
                 Deadline: 3 hari lagi        [Badge: Belum dikumpulkan]
[ Kartu Tugas ]  ...
```

### Siswa — Detail Tugas
```
[ Judul · Mapel · deadline + sisa waktu ]
[ Deskripsi ]
[ Unduh soal ]            (tampil bila diizinkan)
[ Uploader File ]  [ Kumpulkan ]
[ Status saya: nilai · feedback · Unduh jawaban · Upload ulang ]
```

### Guru — Detail Tugas
```
[ Judul · kelas · deadline ]   [ Toggle akses ] [ Toggle unduh soal ] [ Reopen ]
[ Ringkasan: n terkumpul · n dinilai ]
[ Cari / filter ]              [ Unduh ZIP ] [ Ekspor Excel ]
[ Tabel Submission ]
```

## 6. Aksesibilitas

- Kontras teks terhadap latar minimal 4.5:1.
- Semua kontrol dapat dioperasikan dengan keyboard dan punya fokus yang terlihat.
- Input punya `label` terhubung; error dibacakan lewat `aria-live`.
- Target sentuh minimal 44 × 44 px di HP.
- Informasi status tidak bergantung pada warna saja.

## 7. Mikrocopy (Contoh Pesan)

| Situasi | Pesan |
|---|---|
| Tugas ditutup (`403`) | "Tugas ini sedang ditutup oleh guru." |
| Deadline lewat (`410`) | "Batas waktu pengumpulan sudah lewat." |
| Sudah submit (`409`) | "Kamu sudah mengumpulkan tugas ini." |
| Sesi habis (`401`) | "Sesi berakhir. Masukkan PIN kelas lagi." |
| Nama tidak terdaftar | "Nama tidak ditemukan di kelas ini. Pastikan sesuai absensi." |
| Konfirmasi upload ulang | "Nilai dan catatan guru akan direset. Lanjutkan?" |
| Terkena throttle (`429`) | "Terlalu banyak percobaan. Coba lagi sebentar lagi." |

## 8. Pertanyaan Terbuka

- Warna merek / identitas sekolah apa yang ingin dipakai?
- Perlu mode gelap?
- Pustaka komponen apa (bawaan sendiri, shadcn/ui, atau lainnya)?
