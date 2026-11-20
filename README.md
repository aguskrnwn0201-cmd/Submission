# Submission — Lab Management System

Frontend React + Vite untuk fitur pengumpulan tugas siswa dan pengelolaan guru/teknisi.

## Status Implementasi

- Fase 0 — Fondasi: selesai
- Fase 1 — Login siswa dan dashboard: selesai menggunakan data dummy
- Fase 2+ — belum diimplementasikan

Endpoint backend, data absensi, dan login nama real masih mengikuti roadmap. Jangan menganggap data demo sebagai data siswa produksi.

## Menjalankan Lokal

```powershell
npm install
npm run dev
```

Buka `http://localhost:5173/siswa` untuk halaman siswa atau `/guru` untuk portal pengelola.

## Data Demo Siswa

- PIN: `123456`
- Nama: `Alya Putri`, `Bima Saputra`, `Citra Dewi`, `Dimas Pratama`, atau `Rani Nurhaliza`

Masukkan PIN dan nama lengkap pada satu halaman login untuk langsung membuka dashboard.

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
