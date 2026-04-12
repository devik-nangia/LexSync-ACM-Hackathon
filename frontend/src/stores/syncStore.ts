import { create } from 'zustand'

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'failed' | 'conflict'

interface SyncState {
  isOnline: boolean
  isSyncing: boolean
  lastSyncedAt: string | null
  syncErrors: string[]
  syncStatus: SyncStatus
  pendingCount: number
  setIsOnline: (online: boolean) => void
  setIsSyncing: (syncing: boolean) => void
  setLastSyncedAt: (ts: string) => void
  addSyncError: (error: string) => void
  clearSyncErrors: () => void
  setSyncStatus: (status: SyncStatus) => void
  setPendingCount: (count: number) => void
  triggerSync: () => void
}

// triggerSync is wired externally by SyncManager
let _triggerSync = () => {}
export function registerSyncTrigger(fn: () => void) {
  _triggerSync = fn
}

export const useSyncStore = create<SyncState>((set) => ({
  isOnline: navigator.onLine,
  isSyncing: false,
  lastSyncedAt: null,
  syncErrors: [],
  syncStatus: navigator.onLine ? 'synced' : 'offline',
  pendingCount: 0,
  setIsOnline: (online) =>
    set({ isOnline: online, syncStatus: online ? 'synced' : 'offline' }),
  setIsSyncing: (syncing) => set({ isSyncing: syncing }),
  setLastSyncedAt: (ts) => set({ lastSyncedAt: ts }),
  addSyncError: (error) =>
    set((s) => ({ syncErrors: [...s.syncErrors, error], syncStatus: 'failed' })),
  clearSyncErrors: () => set({ syncErrors: [], syncStatus: 'synced' }),
  setSyncStatus: (status) => set({ syncStatus: status }),
  setPendingCount: (count) => set({ pendingCount: count }),
  triggerSync: () => _triggerSync(),
}))
