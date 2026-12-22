import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { SessionProvider } from './hooks/useSession.js'
import StudentPlaceholder from './features/student/StudentPlaceholder.jsx'
import LoginNamePage from './features/student/LoginNamePage.jsx'
import DashboardPage from './features/student/DashboardPage.jsx'
import AssignmentDetailPlaceholder from './features/student/AssignmentDetailPlaceholder.jsx'
import TeacherPlaceholder from './features/teacher/TeacherPlaceholder.jsx'
import TeacherDashboardPage from './features/teacher/TeacherDashboardPage.jsx'
import AssignmentFormPage from './features/teacher/AssignmentFormPage.jsx'
import TeacherAssignmentDetailPage from './features/teacher/TeacherAssignmentDetailPage.jsx'
import RosterPage from './features/teacher/RosterPage.jsx'

function NotFound() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">404</span>
        <h1>Halaman tidak ditemukan</h1>
        <a className="button button--primary button--full" href="/siswa">Kembali ke halaman utama</a>
      </section>
    </main>
  )
}

export default function App() {
  return (
    <SessionProvider>
      <a className="skip-link" href="#main-content">Lewati ke konten utama</a>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/siswa" replace />} />
          <Route path="/siswa" element={<StudentPlaceholder />} />
          <Route path="/siswa/masuk" element={<LoginNamePage />} />
          <Route path="/siswa/dashboard" element={<DashboardPage />} />
          <Route path="/siswa/tugas/:id" element={<AssignmentDetailPlaceholder />} />
          <Route path="/siswa/*" element={<Navigate to="/siswa" replace />} />
          <Route path="/guru" element={<TeacherPlaceholder />} />
          <Route path="/guru/dashboard" element={<TeacherDashboardPage />} />
          <Route path="/guru/tugas/baru" element={<AssignmentFormPage />} />
          <Route path="/guru/tugas/:id/edit" element={<AssignmentFormPage />} />
          <Route path="/guru/tugas/:id" element={<TeacherAssignmentDetailPage />} />
          <Route path="/guru/kelas/:className/siswa" element={<RosterPage />} />
          <Route path="/guru/*" element={<TeacherPlaceholder />} />
          <Route path="/tugas-lama" element={<Navigate to="/siswa" replace />} />
          <Route path="/tugas-admin-lama" element={<Navigate to="/guru" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  )
}
