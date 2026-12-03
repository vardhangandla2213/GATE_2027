import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Cloud } from 'lucide-react'
import { useAuth } from './AuthContext'
import { StudyCloudProvider } from './StudyCloudProvider'

export default function RequireAuth() {
  const { configured, loading, session } = useAuth()
  const location = useLocation()
  if (loading) return <main className="cloud-gate"><div className="route-loading"><div /><span>Checking your account…</span></div></main>
  if (!configured || !session) return <Navigate to="/login" replace state={{ from: location }} />
  return <StudyCloudProvider key={session.user.id}><Outlet /></StudyCloudProvider>
}

