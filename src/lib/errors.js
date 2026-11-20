export function getErrorMessage(error, context = 'default') {
  switch (error.status) {
    case 401:
      return 'Sesi berakhir. Masukkan PIN kelas lagi.';
    case 403:
      return context === 'teacher'
        ? 'Akses ditolak. Ini bukan tugas milik Anda.'
        : 'Tugas ini sedang ditutup oleh guru.';
    case 404:
      if (context === 'pin') return 'PIN salah atau kelas tidak ditemukan.';
      if (context === 'name') return 'Nama tidak ditemukan di kelas ini. Pastikan sesuai absensi.';
      return 'Data tidak ditemukan.';
    case 409:
      return 'Sudah mengumpulkan tugas ini.';
    case 410:
      return 'Batas waktu pengumpulan sudah lewat.';
    case 422:
      return error.message || 'Periksa kembali isian yang belum benar.';
    case 429:
      return 'Terlalu banyak percobaan. Coba lagi sebentar lagi.';
    default:
      return error.message || 'Terjadi gangguan. Silakan coba lagi.';
  }
}
