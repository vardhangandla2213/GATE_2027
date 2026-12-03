import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '../components/layout/AppLayout'
import RequireAuth from '../auth/RequireAuth'
import { AuthProvider } from '../auth/AuthContext'

const DashboardPage = lazy(() => import('../pages/DashboardPage'))
const RoadmapPage = lazy(() => import('../pages/RoadmapPage'))
const CalendarPage = lazy(() => import('../pages/CalendarPage'))
const TodayPage = lazy(() => import('../pages/TodayPage'))
const SyllabusPage = lazy(() => import('../pages/SyllabusPage'))
const FocusPage = lazy(() => import('../pages/FocusPage'))
const AnalyticsPage = lazy(() => import('../pages/AnalyticsPage'))
const ErrorsPage = lazy(() => import('../pages/ErrorsPage'))
const AchievementsPage = lazy(() => import('../pages/AchievementsPage'))
const SettingsPage = lazy(() => import('../pages/SettingsPage'))
const LoginPage = lazy(() => import('../pages/LoginPage'))

export default function App() {
  return <AuthProvider><BrowserRouter><Suspense fallback={<div className="route-loading"><div /><span>Loading your workspace</span></div>}><Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route element={<RequireAuth />}><Route element={<AppLayout />}>
    <Route index element={<Navigate to="/dashboard" replace />} />
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/roadmap" element={<RoadmapPage />} />
    <Route path="/calendar" element={<CalendarPage />} />
    <Route path="/today" element={<TodayPage />} />
    <Route path="/syllabus" element={<SyllabusPage />} />
    <Route path="/focus" element={<FocusPage />} />
    <Route path="/analytics" element={<AnalyticsPage />} />
    <Route path="/errors" element={<ErrorsPage />} />
    <Route path="/achievements" element={<AchievementsPage />} />
    <Route path="/settings" element={<SettingsPage />} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Route></Route>
  </Routes></Suspense></BrowserRouter></AuthProvider>
}
