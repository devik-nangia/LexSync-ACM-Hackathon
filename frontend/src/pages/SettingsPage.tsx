import { useAuthStore } from '../stores/authStore'
import { Settings } from 'lucide-react'

export function SettingsPage() {
  const { user } = useAuthStore()

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="font-serif text-2xl font-semibold text-text-primary mb-2">Settings</h1>
      <p className="font-sans text-text-secondary mb-8">Manage your account preferences</p>

      <div className="bg-surface border border-border rounded-lg divide-y divide-border">
        <div className="px-6 py-5">
          <h2 className="font-sans text-sm font-semibold text-text-primary mb-4">Profile</h2>
          <div className="space-y-4">
            <div>
              <label className="block font-sans text-xs font-medium text-text-secondary mb-1.5">Full Name</label>
              <input defaultValue={user?.full_name} className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-primary focus:outline-none focus:border-primary" />
            </div>
            <div>
              <label className="block font-sans text-xs font-medium text-text-secondary mb-1.5">Email</label>
              <input defaultValue={user?.email} disabled className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-muted cursor-not-allowed" />
              <p className="mt-1 font-sans text-xs text-text-muted">Email cannot be changed</p>
            </div>
            <div>
              <label className="block font-sans text-xs font-medium text-text-secondary mb-1.5">Role</label>
              <input defaultValue={user?.role} disabled className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-muted cursor-not-allowed capitalize" />
            </div>
            <button className="bg-primary text-white font-sans text-sm font-medium px-4 py-2.5 rounded hover:bg-primary-hover transition-colors">Save Changes</button>
          </div>
        </div>

        <div className="px-6 py-5">
          <h2 className="font-sans text-sm font-semibold text-text-primary mb-4">Change Password</h2>
          <div className="space-y-4">
            <input type="password" placeholder="Current password" className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary" />
            <input type="password" placeholder="New password (min. 8 characters)" className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary" />
            <button className="bg-primary text-white font-sans text-sm font-medium px-4 py-2.5 rounded hover:bg-primary-hover transition-colors">Update Password</button>
          </div>
        </div>

        <div className="px-6 py-5">
          <h2 className="font-sans text-sm font-semibold text-text-primary mb-1">Offline Storage</h2>
          <p className="font-sans text-xs text-text-muted mb-4">LexSync stores data locally so you can work without an internet connection.</p>
          <button onClick={async () => { const { db } = await import('../offline/db'); await db.offline_queue.clear(); }} className="font-sans text-xs text-conflict border border-conflict/30 px-3 py-1.5 rounded hover:bg-conflict/5 transition-colors">Clear Offline Queue</button>
        </div>
      </div>
    </div>
  )
}
