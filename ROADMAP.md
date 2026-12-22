# ROADMAP — Fitur Submission (Keseluruhan)

> Roadmap induk. Detail fase frontend ada di `ROADMAP-FRONTEND.md`.
> Pakai checklist: centang saat selesai, dan kerjakan **satu fase per sesi**.

---

## Status Saat Ini

- **Sudah ada (menurut dokumentasi):** alur PIN kelas, submit/resubmit, penilaian, reopen, series, ZIP/Excel, broadcast realtime, API lengkap, antarmuka Blade legacy.
- **Belum ada:** data siswa/absensi per kelas, login nama lengkap melalui backend, endpoint dashboard pribadi, dan perubahan endpoint terkait.
- **Frontend React SPA:** Fase 0–1 sudah tersedia; validasi siswa Fase 1 menggunakan data dummy sampai backend B1–B4 tersedia.

---

## Fase Backend

### B1 — Data Siswa & Absensi
- [ ] Migrasi tabel `students` (relasi ke kelas, nama, nama ternormalisasi)
- [ ] Model `Student` dan relasi ke `LabClass`
- [ ] Endpoint CRUD siswa/absensi per kelas untuk guru dan admin
- [ ] Impor massal (CSV / paste)
- [ ] Validasi nama ganda per kelas

### B2 — Login Siswa
- [ ] Endpoint login nama lengkap (setelah PIN kelas), menyimpan identitas ke sesi
- [ ] Pencocokan nama memakai `normalizeName()` yang sudah ada
- [ ] Endpoint logout / ganti identitas
- [ ] Throttle sama seperti PIN verify

### B3 — Adaptasi Submission
- [ ] Tambah `student_id` pada `assignment_submissions` (nullable dulu)
- [ ] `submit` memakai identitas sesi, bukan `student_name` dari body
- [ ] `my-submission` dan `my-submission/download` memakai identitas sesi
- [ ] Anti-duplikat berdasarkan `student_id`
- [ ] Strategi migrasi data submission lama

### B4 — Dashboard Siswa
- [ ] Endpoint dashboard: tugas aktif + status per tugas untuk siswa yang login
- [ ] Cache dan invalidasi cache tetap konsisten (aturan #12)

### B5 — Penyelarasan Realtime
- [ ] Pastikan payload `AssignmentUpdated` cukup untuk dashboard pribadi
- [ ] Tentukan channel privat per siswa bila diperlukan

---

## Fase Frontend

Ringkasan (rincian di `ROADMAP-FRONTEND.md`):

- [x] F0 — Fondasi (routing, API client, state sesi, komponen dasar)
- [x] F1 — Siswa: masuk + dashboard (menggunakan data dummy sampai backend tersedia)
- [x] F2 — Siswa: kumpul tugas
- [x] F3 — Guru: masuk + buat tugas
- [x] F4 — Guru: pantau + nilai
- [x] F5 — Absensi & data siswa
- [x] F6 — Fitur lanjutan guru (reopen, resubmit individual, series)
- [x] F7 — Realtime
- [ ] F8 — Polish dan rilis (deploy VPS belum dilakukan)

---

## Urutan Kerja yang Disarankan

| Urutan | Fase | Alasan |
|---|---|---|
| 1 | B1 + B2 | Login siswa bergantung pada data siswa |
| 2 | F0 | Kerangka frontend bisa dibuat paralel dengan B1–B2 |
| 3 | B3 | Submission harus siap memakai identitas sesi |
| 4 | F1 → F2 | Alur siswa utama |
| 5 | F3 → F4 | Alur guru utama |
| 6 | F5 | UI absensi (backend sudah dari B1) |
| 7 | B4, B5, F6 | Dashboard, realtime, dan fitur lanjutan |
| 8 | F7 → F8 | Realtime frontend, lalu polish dan rilis |

> Selama B1–B2 belum jadi, Fase F1 dapat dikerjakan dengan data dummy.

---

## Rilis

- [ ] Semua kriteria di `PRD.md` bagian Kriteria Selesai terpenuhi
- [ ] Route Blade legacy dialihkan ke SPA
- [ ] Build produksi dan deploy ke server
- [ ] Dokumen (`API.md`, `ARCHITECTURE.md`, `AGENTS.md`) diperbarui sesuai kondisi akhir
