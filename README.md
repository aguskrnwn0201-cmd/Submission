# Submission — Lab Management System

Frontend React + Vite untuk fitur pengumpulan tugas siswa dan pengelolaan guru/teknisi.

## Status Implementasi

- Fase 0 — Fondasi: selesai
- Fase 1 — Login siswa dan dashboard: selesai menggunakan data dummy
- Fase 2 — Kumpul tugas: selesai
- Fase 3 — Guru masuk dan buat tugas: selesai
- Fase 4 — Guru pantau dan nilai: selesai
- Fase 5 — Absensi dan data siswa: selesai dengan endpoint usulan/data dummy
- Fase 6 — Fitur lanjutan guru: selesai di frontend
- Fase 7 — Realtime: belum diimplementasikan
- Fase 8 — Polish dan rilis: belum diimplementasikan

Endpoint backend real dan data absensi produksi masih mengikuti roadmap. Jangan menganggap akun demo sebagai kredensial produksi.

## Menjalankan Lokal

```powershell
npm install
npm run dev
```

Buka `http://localhost:5173/siswa` untuk halaman siswa atau `/guru` untuk portal guru.

## Akun dan Kredensial Dummy

| Role | Cara masuk | Akun dummy | Password / kredensial | Status demo |
|---|---|---|---|---|
| Siswa | `http://localhost:5173/siswa` | Nama salah satu dari daftar siswa | PIN kelas: `123456` | Aktif; tidak memakai password |
| Guru | `http://localhost:5173/guru` | — | Token: `guru-demo` | Aktif |
| Admin | Belum tersedia di React SPA | — | Belum ada akun dummy | Belum aktif; memakai login Laravel di backend |
| Teknisi | Belum tersedia di React SPA | — | Belum ada akun dummy | Belum aktif; memakai login Laravel di backend |
| Staff | Belum tersedia di React SPA | — | Belum ada akun dummy | Belum aktif; memakai login Laravel di backend |

### Login Siswa Dummy

- PIN kelas: `123456`
- Nama siswa yang dapat dipakai:
  - `Alya Putri`
  - `Bima Saputra`
  - `Citra Dewi`
  - `Dimas Pratama`
  - `Rani Nurhaliza`

Masukkan PIN dan nama lengkap pada satu halaman login untuk langsung membuka dashboard pribadi siswa.

### Login Guru Dummy

- Token: `guru-demo`
- Masukkan token pada halaman `/guru`; tidak ada username atau password terpisah pada demo React ini.

> **Catatan keamanan:** Kredensial di atas hanya untuk pengujian lokal. Admin, teknisi, dan staff belum memiliki akun dummy di frontend; jangan menambahkan password nyata atau kredensial produksi ke file ini.

## Build Produksi

```powershell
npm run build
npm run preview
```

## Dokumentasi

- `ROADMAP-FRONTEND.md` — urutan dan checklist frontend
- `ROADMAP.md` — roadmap backend dan frontend keseluruhan
- `API.md` — kontrak endpoint
- `ARCHITECTURE.md` — struktur sistem dan alur
- `DESIGN.md` — panduan tampilan
- `FRONTEND.md` — struktur React dan penanganan error

## Konfigurasi Realtime

Salin `.env.example` menjadi `.env.local`, lalu isi key broadcasting frontend yang sesuai:

- Reverb: `VITE_REVERB_APP_KEY`, `VITE_REVERB_HOST`, `VITE_REVERB_PORT`, `VITE_REVERB_SCHEME`
- Pusher: `VITE_PUSHER_APP_KEY`, `VITE_PUSHER_APP_CLUSTER`, `VITE_PUSHER_HOST`, `VITE_PUSHER_PORT`, `VITE_PUSHER_SCHEME`

Frontend mendengarkan channel `assignments.{id}`, `class_assignments.{class_slug}`, dan event `submission.created` / `assignment.updated`. Jika konfigurasi realtime belum tersedia, UI tetap menggunakan refetch saat halaman/tab aktif kembali.
