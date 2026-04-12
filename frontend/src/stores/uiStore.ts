import { create } from 'zustand'

interface Toast {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
}

interface UIState {
  sidebarCollapsed: boolean
  activeDiffVersions: { versionAId: string | null; versionBId: string | null }
  toasts: Toast[]
  modals: Record<string, boolean>
  toggleSidebar: () => void
  setSidebarCollapsed: (v: boolean) => void
  setActiveDiffVersions: (vA: string | null, vB: string | null) => void
  openModal: (name: string) => void
  closeModal: (name: string) => void
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
}

let toastId = 0

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  activeDiffVersions: { versionAId: null, versionBId: null },
  toasts: [],
  modals: {},
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
  setActiveDiffVersions: (vA, vB) =>
    set({ activeDiffVersions: { versionAId: vA, versionBId: vB } }),
  openModal: (name) => set((s) => ({ modals: { ...s.modals, [name]: true } })),
  closeModal: (name) => set((s) => ({ modals: { ...s.modals, [name]: false } })),
  addToast: (toast) => {
    const id = String(++toastId)
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }))
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
    }, 4000)
  },
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))
