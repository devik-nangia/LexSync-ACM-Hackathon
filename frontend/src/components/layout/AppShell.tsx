import { useState, useCallback } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { ToastContainer } from '../ui/ToastContainer'
import { InstallBanner } from './InstallBanner'

export function AppShell() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), [])

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-bg">
      <InstallBanner />
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-4 py-3 md:hidden">
        <button
          type="button"
          aria-label="Open navigation menu"
          aria-expanded={mobileNavOpen}
          onClick={() => setMobileNavOpen(true)}
          className="rounded-lg p-2 -ml-1 text-text-primary hover:bg-bg active:bg-bg"
        >
          <Menu className="h-6 w-6" strokeWidth={2} />
        </button>
        <span className="font-serif text-lg font-semibold tracking-tight text-text-primary">LexSync</span>
      </header>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {mobileNavOpen && (
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
            onClick={closeMobileNav}
          />
        )}
        <Sidebar mobileOpen={mobileNavOpen} onNavigate={closeMobileNav} />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  )
}
