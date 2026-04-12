import { create } from 'zustand'

interface Conflict {
  id: string
  mergeRequestId: string
  clauseId: string
  versionAId: string
  versionBId: string
  aiSuggestion?: string
  status: 'open' | 'resolved'
  clause?: any
  versionA?: any
  versionB?: any
}

interface ConflictState {
  conflicts: Conflict[]
  openConflictCount: number
  setConflicts: (conflicts: Conflict[]) => void
  addConflict: (conflict: Conflict) => void
  resolveConflict: (id: string) => void
  loadConflicts: (contractId: string) => void
}

export const useConflictStore = create<ConflictState>((set) => ({
  conflicts: [],
  openConflictCount: 0,
  setConflicts: (conflicts) =>
    set({
      conflicts,
      openConflictCount: conflicts.filter((c) => c.status === 'open').length,
    }),
  addConflict: (conflict) =>
    set((s) => ({
      conflicts: [...s.conflicts, conflict],
      openConflictCount: s.openConflictCount + 1,
    })),
  resolveConflict: (id) =>
    set((s) => {
      const updated = s.conflicts.map((c) =>
        c.id === id ? { ...c, status: 'resolved' as const } : c
      )
      return {
        conflicts: updated,
        openConflictCount: updated.filter((c) => c.status === 'open').length,
      }
    }),
  loadConflicts: (_contractId) => {
    // Triggered externally via API hook
  },
}))
