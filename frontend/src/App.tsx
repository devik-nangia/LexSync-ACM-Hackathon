import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore } from './stores/authStore'
import { syncManager } from './offline/SyncManager'
import { authService } from './services/services'

// Layouts
import { AppShell } from './components/layout/AppShell'
import { ProtectedRoute } from './components/layout/ProtectedRoute'

// Pages
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
import { DashboardPage } from './pages/DashboardPage'
import { ContractsPage } from './pages/contracts/ContractsPage'
import { NewContractPage } from './pages/contracts/NewContractPage'
import { ContractWorkspacePage } from './pages/contracts/ContractWorkspacePage'
import { MergeRequestsPage } from './pages/contracts/MergeRequestsPage'
import { MergeRequestDetailPage } from './pages/contracts/MergeRequestDetailPage'
import { AuditPage } from './pages/contracts/AuditPage'
import { ObligationsContractPage } from './pages/contracts/ObligationsContractPage'
import { GlobalAuditPage } from './pages/GlobalAuditPage'
import { TemplatesPage } from './pages/TemplatesPage'
import { SyncPage } from './pages/SyncPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  const { login } = useAuthStore()

  // Restore session on mount
  useEffect(() => {
    useAuthStore.getState().setInitializing(true)
    authService.me().then((user) => {
      if (user) login(user, useAuthStore.getState().accessToken || '')
    }).catch(() => {
      // If unauthorized, the interceptor handles it, or we just fail silently
    }).finally(() => {
      useAuthStore.getState().setInitializing(false)
    })
  }, [])

  // Init SyncManager
  useEffect(() => {
    syncManager.init()
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />

        {/* Protected routes wrapped in AppShell */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/contracts" element={<ContractsPage />} />
            <Route path="/contracts/new" element={<NewContractPage />} />
            <Route path="/contracts/:id" element={<ContractWorkspacePage />} />
            <Route path="/contracts/:id/merge-requests" element={<MergeRequestsPage />} />
            <Route path="/contracts/:id/merge-requests/:mrId" element={<MergeRequestDetailPage />} />
            <Route path="/contracts/:id/audit" element={<AuditPage />} />
            <Route path="/contracts/:id/obligations" element={<ObligationsContractPage />} />
            <Route path="/audit" element={<GlobalAuditPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/sync" element={<SyncPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
