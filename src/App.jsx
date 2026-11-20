import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { SessionProvider } from './hooks/useSession.js'
import StudentPlaceholder from './features/student/StudentPlaceholder.jsx'
import LoginNamePage from './features/student/LoginNamePage.jsx'
import DashboardPage from './features/student/DashboardPage.jsx'
import AssignmentDetailPlaceholder from './features/student/AssignmentDetailPlaceholder.jsx'
import TeacherPlaceholder from './features/teacher/TeacherPlaceholder.jsx'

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
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/siswa" replace />} />
          <Route path="/siswa" element={<StudentPlaceholder />} />
          <Route path="/siswa/masuk" element={<LoginNamePage />} />
          <Route path="/siswa/dashboard" element={<DashboardPage />} />
          <Route path="/siswa/tugas/:id" element={<AssignmentDetailPlaceholder />} />
          <Route path="/siswa/*" element={<Navigate to="/siswa" replace />} />
          <Route path="/guru" element={<TeacherPlaceholder />} />
          <Route path="/guru/*" element={<TeacherPlaceholder />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  )
}
