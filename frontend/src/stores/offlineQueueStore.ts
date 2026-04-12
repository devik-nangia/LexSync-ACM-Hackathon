import { create } from 'zustand'

export interface QueuedOperation {
  id: string
  operation_type: string
  payload: Record<string, unknown>
  contract_id: string
  branch_name: string
  created_at: string
  retry_count: number
  status: 'pending' | 'syncing' | 'synced' | 'failed' | 'collision'
}

interface OfflineQueueState {
  queue: QueuedOperation[]
  setQueue: (queue: QueuedOperation[]) => void
  addToQueue: (op: Omit<QueuedOperation, 'retry_count' | 'status'>) => void
  removeFromQueue: (id: string) => void
  updateStatus: (id: string, status: QueuedOperation['status']) => void
  incrementRetry: (id: string) => void
  getQueueStatus: () => { pending: number; failed: number; syncing: number }
  clearSynced: () => void
}

export const useOfflineQueueStore = create<OfflineQueueState>((set, get) => ({
  queue: [],
  setQueue: (queue) => set({ queue }),
  addToQueue: (op) =>
    set((s) => ({
      queue: [...s.queue, { ...op, retry_count: 0, status: 'pending' }],
    })),
  removeFromQueue: (id) =>
    set((s) => ({ queue: s.queue.filter((o) => o.id !== id) })),
  updateStatus: (id, status) =>
    set((s) => ({
      queue: s.queue.map((o) => (o.id === id ? { ...o, status } : o)),
    })),
  incrementRetry: (id) =>
    set((s) => ({
      queue: s.queue.map((o) =>
        o.id === id ? { ...o, retry_count: o.retry_count + 1 } : o
      ),
    })),
  getQueueStatus: () => {
    const { queue } = get()
    return {
      pending: queue.filter((o) => o.status === 'pending').length,
      failed: queue.filter((o) => o.status === 'failed').length,
      syncing: queue.filter((o) => o.status === 'syncing').length,
    }
  },
  clearSynced: () =>
    set((s) => ({ queue: s.queue.filter((o) => o.status !== 'synced') })),
}))
