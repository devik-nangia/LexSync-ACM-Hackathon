import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'

export function ProtectedRoute() {
  const { isAuthenticated, isInitializing } = useAuthStore()

  if (isInitializing) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#FAFAF8]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1A3A2A]"></div>
      </div>
    )
  }

  if (!isAuthenticated) return <Navigate to="/auth/login" replace />
  return <Outlet />
}
