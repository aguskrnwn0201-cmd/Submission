import { createContext, createElement, useContext, useEffect, useMemo, useState } from 'react'

const SessionContext = createContext(null)
const STUDENT_KEY = 'submission.studentSession'
const TEACHER_KEY = 'submission.teacherToken'

export function SessionProvider({ children }) {
  const [student, setStudent] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(STUDENT_KEY)) } catch { return null }
  })
  const [teacherToken, setTeacherToken] = useState(() => sessionStorage.getItem(TEACHER_KEY) || '')

  useEffect(() => {
    if (student) sessionStorage.setItem(STUDENT_KEY, JSON.stringify(student))
    else sessionStorage.removeItem(STUDENT_KEY)
  }, [student])

  useEffect(() => {
    if (teacherToken) sessionStorage.setItem(TEACHER_KEY, teacherToken)
    else sessionStorage.removeItem(TEACHER_KEY)
  }, [teacherToken])

  const value = useMemo(() => ({
    student,
    setStudent,
    studentClass: student?.class || null,
    clearStudent: () => setStudent(null),
    setStudentClass: (studentClass) => setStudent((current) => ({ ...(current || {}), class: studentClass })),
    teacherToken,
    setTeacherToken,
    clearTeacherToken: () => setTeacherToken(''),
  }), [student, teacherToken])

  return createElement(SessionContext.Provider, { value }, children)
}

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession harus digunakan dalam SessionProvider')
  return context
}
