import { NavLink, useNavigate } from 'react-router-dom'
import {
  FileText, LayoutDashboard,
  Library, RefreshCw, Settings, LogOut, AlertTriangle, Wifi, WifiOff, Loader2, X
} from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import { useSyncStore } from '../../stores/syncStore'
import { authService } from '../../services/services'
import { queryClient } from '../../lib/queryClient'

const nav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/contracts', icon: FileText, label: 'Contracts' },
  { to: '/templates', icon: Library, label: 'Templates' },
  { to: '/sync', icon: RefreshCw, label: 'Sync Manager' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

type SidebarProps = {
  mobileOpen?: boolean
  onNavigate?: () => void
}

export function Sidebar({ mobileOpen = false, onNavigate }: SidebarProps) {
  const { user, logout } = useAuthStore()
  const { syncStatus, pendingCount, isSyncing } = useSyncStore()
  const navigate = useNavigate()

  async function handleLogout() {
    try { await authService.logout() } catch {}
    queryClient.clear()
    logout()
    onNavigate?.()
    navigate('/auth/login')
  }

  const statusConfig = {
    synced:   { bg: 'bg-resolved/10', text: 'text-resolved',  icon: Wifi,     label: 'Connected' },
    syncing:  { bg: 'bg-resolved/10', text: 'text-resolved',  icon: Loader2,  label: 'Syncing...' },
    offline:  { bg: 'bg-offline/10',  text: 'text-offline',   icon: WifiOff,  label: `Offline${pendingCount > 0 ? ` — ${pendingCount} queued` : ''}` },
    failed:   { bg: 'bg-conflict/10', text: 'text-conflict',  icon: AlertTriangle, label: 'Sync failed' },
    conflict: { bg: 'bg-resolved/10', text: 'text-resolved',  icon: Wifi,     label: 'Connected' },
  }
  const s = statusConfig[syncStatus] || statusConfig.synced
  const SyncIcon = s.icon

  const asideClass =
    'flex h-full w-64 max-w-[85vw] flex-col border-border bg-surface md:h-screen md:max-w-none ' +
    'fixed inset-y-0 left-0 z-40 shrink-0 border-r shadow-xl transition-transform duration-200 ease-out md:relative md:z-0 md:shadow-none ' +
    (mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0')

  return (
    <aside className={asideClass}>
      <div className="flex items-center justify-between border-b border-border px-4 py-4 md:px-6 md:py-5">
        <div>
          <span className="font-serif text-xl font-semibold tracking-tight text-text-primary">LexSync</span>
          <p className="font-sans text-2xs text-text-muted mt-0.5">Contract Intelligence</p>
        </div>
        <button
          type="button"
          aria-label="Close menu"
          className="rounded-lg p-2 text-text-secondary hover:bg-bg md:hidden"
          onClick={onNavigate}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-4">
        <div className={`flex w-fit max-w-full items-center gap-2 rounded-full px-3 py-1.5 ${s.bg}`}>
          <SyncIcon className={`h-3 w-3 shrink-0 ${s.text} ${isSyncing ? 'animate-spin' : ''}`} />
          <span className={`font-sans text-xs font-medium ${s.text}`}>{s.label}</span>
        </div>
      </div>

      <nav className="flex flex-1 flex-col space-y-0.5 overflow-y-auto px-3 py-4">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 font-sans text-sm transition-colors ${
                isActive
                  ? 'bg-primary font-medium text-white'
                  : 'text-text-secondary hover:bg-bg hover:text-text-primary'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
            {label === 'Sync Manager' && pendingCount > 0 && (
              <span className="ml-auto rounded-full bg-offline px-1.5 py-0.5 text-2xs font-medium text-white">
                {pendingCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <span className="font-sans text-xs font-semibold text-primary">
              {user?.full_name?.charAt(0).toUpperCase() ?? 'U'}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-sans text-sm font-medium text-text-primary">{user?.full_name}</p>
            <p className="truncate font-sans text-xs text-text-muted">{user?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="shrink-0 rounded p-1.5 text-text-muted transition-colors hover:bg-bg hover:text-conflict"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}
