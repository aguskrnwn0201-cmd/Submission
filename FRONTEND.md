# FRONTEND — React SPA Fitur Submission

> Struktur kode, routing, state, API client, penanganan error, dan aturan realtime.
> Bagian bertanda **(Usulan)** adalah rekomendasi — sesuaikan dengan kondisi proyek.

---

## 1. Ringkasan

- Dua area dalam satu SPA: **`/siswa/*`** dan **`/guru/*`**.
- Data lewat API JSON (lihat `API.md`); sesi lewat cookie (middleware `web`).
- Realtime lewat event broadcast (lihat `ARCHITECTURE.md`).
- Tampilan mengikuti `DESIGN.md`.

## 2. Struktur Folder (Usulan)

```
src/
├── main.jsx
├── App.jsx                     # router utama
├── api/
│   ├── client.js               # fetch wrapper + penanganan error terpusat
│   ├── student.js              # pemanggil endpoint /api/tugas/...
│   └── teacher.js              # pemanggil endpoint /api/tugas-admin/...
├── features/
│   ├── student/
│   │   ├── PinPage.jsx
│   │   ├── LoginNamePage.jsx
│   │   ├── DashboardPage.jsx
│   │   └── AssignmentDetailPage.jsx
│   └── teacher/
│       ├── TokenGate.jsx
│       ├── AssignmentListPage.jsx
│       ├── AssignmentFormPage.jsx
│       ├── AssignmentDetailPage.jsx
│       └── RosterPage.jsx       # absensi / data siswa per kelas
├── components/                 # komponen dasar (Button, Modal, Toast, Badge, ...)
├── hooks/
│   ├── useSession.js
│   ├── useCountdown.js
│   └── useRealtime.js
├── lib/
│   ├── errors.js               # pemetaan kode error → pesan
│   ├── validators.js           # validasi file & form di klien
│   └── format.js               # tanggal, ukuran file, label
└── styles/                     # token dari DESIGN.md
```

## 3. Routing

### Siswa
| Path | Halaman | Guard |
|---|---|---|
| `/siswa` | Masuk PIN kelas | — |
| `/siswa/masuk` | Login nama lengkap | Wajib sudah PIN |
| `/siswa/dashboard` | Dashboard pribadi | Wajib PIN + nama |
| `/siswa/tugas/:id` | Detail + submit | Wajib PIN + nama |

### Guru / Admin
| Path | Halaman | Guard |
|---|---|---|
| `/guru` | Gerbang token / daftar tugas | Token atau login admin |
| `/guru/tugas/baru` | Form buat tugas | Terautentikasi |
| `/guru/tugas/:id` | Detail + submission | Terautentikasi, milik sendiri (atau admin) |
| `/guru/kelas/:id/siswa` | Absensi / data siswa | Terautentikasi |

**Guard:** bila API mengembalikan `401`, arahkan ke halaman masuk yang sesuai dan simpan tujuan awal agar bisa kembali setelah masuk.

## 4. State

| Jenis | Cakupan | Contoh | Cara (Usulan) |
|---|---|---|---|
| Sesi | Global | PIN, identitas siswa, token guru | Context + `useSession` |
| Data server | Per halaman | Daftar tugas, detail, submission | Fetch hook atau pustaka seperti TanStack Query |
| UI lokal | Komponen | Modal terbuka, file terpilih | `useState` |
| Realtime | Global ringan | Event masuk | `useRealtime` memperbarui data server (jangan menyalin ke state terpisah) |

Aturan: **satu sumber kebenaran** untuk tiap data. Event realtime memperbarui cache data server, bukan membuat state paralel.

## 5. API Client

Satu wrapper `client.js` yang:

1. Menyertakan kredensial (cookie sesi) di setiap request.
2. Mengirim token guru bila ada.
3. Mengubah respons non-2xx menjadi error terstruktur `{ status, message, fieldErrors }`.
4. Menangani `401` secara terpusat (arahkan ke halaman masuk).
5. Mendukung upload `multipart/form-data` dengan callback progress.

> Jangan menulis `fetch` langsung di komponen. Semua panggilan lewat `api/*.js`.

## 6. Pemetaan Error

Terpusat di `lib/errors.js`. Satu tempat, bukan per halaman.

| Status | Perlakuan UI |
|---|---|
| `401` | Sesi habis → arahkan ke halaman masuk, tampilkan pesan |
| `403` | Pesan "tugas ditutup" (siswa) / "bukan tugas Anda" (guru) |
| `404` | Pesan sesuai konteks (PIN salah / nama tidak terdaftar / data tidak ada) |
| `409` | "Sudah mengumpulkan"; tampilkan opsi lihat status |
| `410` | "Deadline lewat"; nonaktifkan form submit |
| `422` | Tampilkan pesan per field dari `fieldErrors` |
| `429` | "Terlalu banyak percobaan"; nonaktifkan tombol sementara |
| `5xx` / jaringan | Toast error + tombol coba lagi |

Contoh teks pesan: lihat bagian Mikrocopy di `DESIGN.md`.

## 7. Validasi di Klien

Untuk UX saja — server tetap sumber kebenaran.

| Field | Aturan |
|---|---|
| PIN | tepat 6 digit angka |
| Nama (login) | tidak kosong, maks 100 karakter |
| File submit | tipe: pdf, doc, docx, ppt, pptx, xls, xlsx, zip, rar; maks **5 MB** |
| Lampiran soal | maks **20 MB** |
| Judul tugas | wajib, maks 200 |
| Mapel | wajib, maks 100 |
| Kelas | minimal 1 dipilih |
| Deadline | harus di masa depan |
| Nilai | angka 0–100 |
| Feedback | maks 500 karakter |
| Durasi resubmit | maks 10080 menit (7 hari), default 1440 |

## 8. Alur Upload

1. Pilih file → validasi tipe dan ukuran langsung.
2. Tombol "Kumpulkan" aktif hanya jika valid dan belum `410`/`403`.
3. Kirim `multipart/form-data` dengan progress bar.
4. Sukses (`201`) → perbarui status; jika `is_resubmit`, tampilkan pesan bahwa nilai direset.
5. Gagal → tampilkan pesan sesuai tabel error; sediakan **coba lagi** tanpa memilih ulang file.
6. Cegah klik ganda (disable tombol selama proses).

## 9. Resubmit

- Tombol "Upload ulang" tampil hanya jika `can_resubmit = true`.
- Hitung mundur dari `resubmit_window_left_seconds` (`useCountdown`); saat nol, sembunyikan tombol dan muat ulang status.
- Wajib dialog konfirmasi: nilai dan catatan guru akan direset.
- Setelah berhasil, jendela resubmit sekali pakai sehingga tombol hilang.

## 10. Realtime

`useRealtime` berlangganan channel sesuai peran:

| Peran | Channel | Event |
|---|---|---|
| Guru | `teacher.{teacher_id}`, `assignments.{id}` | `submission.created`, `assignment.updated` |
| Siswa | `class_assignments.{class_slug}`, `assignments.{id}` | `assignment.updated` |

Reaksi terhadap `assignment.updated` berdasarkan `action`:

| `action` | Siswa | Guru |
|---|---|---|
| `graded` | Perbarui nilai dan status di dashboard | Perbarui baris |
| `updated` | Muat ulang detail tugas | Muat ulang |
| `submission_deleted` | Perbarui status submission sendiri bila terkait | Hapus baris |
| `access_changed` | Tampilkan/sembunyikan tugas; nonaktifkan form | Perbarui toggle |
| `download_access_changed` | Tampil/sembunyikan tombol unduh soal | Perbarui toggle |
| `resubmission_unlocked` | Munculkan tombol upload ulang + hitung mundur | Tampilkan badge |
| `resubmission_locked` | Sembunyikan tombol upload ulang | Hapus badge |
| `submission_replaced` | — | Perbarui baris (nilai reset) |

Cadangan: bila koneksi putus atau tab kembali aktif, **refetch** data halaman.

> Library klien realtime belum ditentukan (lihat `PRD.md` pertanyaan terbuka).

## 11. Performa & Kualitas

- Daftar tugas di sisi server sudah di-cache 2 menit; hindari polling agresif.
- Pisahkan bundle per area (`/siswa` dan `/guru`) dengan lazy loading.
- State loading, kosong, dan error wajib ada di setiap halaman.
- Uji di layar kecil dan koneksi lambat (terutama upload 5 MB).

## 12. Checklist Sebelum Merge

- [ ] Tidak ada `fetch` langsung di komponen
- [ ] Error dipetakan lewat `lib/errors.js`
- [ ] Validasi klien sesuai tabel di atas
- [ ] State loading/kosong/error ada
- [ ] Aksi merusak memakai dialog konfirmasi
- [ ] Layout dicek di lebar HP
- [ ] `API.md` / dokumen terkait diperbarui bila kontrak berubah
