import { db } from './db'
import { api } from '../lib/axios'
import { useSyncStore, registerSyncTrigger } from '../stores/syncStore'
import { useOfflineQueueStore } from '../stores/offlineQueueStore'
import { useConflictStore } from '../stores/conflictStore'
import { useAuthStore } from '../stores/authStore'
import { queryClient } from '../lib/queryClient'

class SyncManager {
  private flushTimer: ReturnType<typeof setTimeout> | null = null
  private pullInterval: ReturnType<typeof setInterval> | null = null
  private backoffMs = 1000
  private activeFlush: Promise<void> | null = null

  private async hydrateFromIndexedDb() {
    const [queue, metadata, openConflicts] = await Promise.all([
      db.offline_queue.orderBy('created_at').toArray(),
      db.sync_metadata.toArray(),
      db.conflicts_cache.where('status').equals('open').toArray(),
    ])

    useOfflineQueueStore.getState().setQueue(queue as any)

    const pendingCount = queue.filter((op) => ['pending', 'failed', 'syncing'].includes(op.status)).length
    useSyncStore.getState().setPendingCount(pendingCount)

    const lastSyncedAt = metadata.reduce<string | null>((latest, item) => {
      if (!latest) return item.lastSyncedAt
      return item.lastSyncedAt > latest ? item.lastSyncedAt : latest
    }, null)

    if (lastSyncedAt) {
      useSyncStore.getState().setLastSyncedAt(lastSyncedAt)
    }

    if (openConflicts.length > 0) {
      useConflictStore.getState().setConflicts(openConflicts as any)
      useSyncStore.getState().setSyncStatus('conflict')
      return
    }

    if (pendingCount > 0) {
      useSyncStore.getState().setSyncStatus(navigator.onLine ? 'syncing' : 'offline')
      return
    }

    useSyncStore.getState().setSyncStatus(navigator.onLine ? 'synced' : 'offline')
  }

  init() {
    // Register triggerSync for external use
    registerSyncTrigger(() => this.flushQueue())

    void this.hydrateFromIndexedDb()

    // Listen to network events
    window.addEventListener('online', () => {
      useSyncStore.getState().setIsOnline(true)
      useSyncStore.getState().setSyncStatus('synced')
      this.flushQueue()
    })

    window.addEventListener('offline', () => {
      useSyncStore.getState().setIsOnline(false)
      useSyncStore.getState().setSyncStatus('offline')
      if (this.pullInterval) {
        clearInterval(this.pullInterval)
        this.pullInterval = null
      }
    })

    // Start periodic pull when online
    if (navigator.onLine) {
      this.startPullInterval()
    }
  }

  private startPullInterval() {
    if (this.pullInterval) clearInterval(this.pullInterval)
    this.pullInterval = setInterval(() => {
      if (navigator.onLine) this.pullChanges()
    }, 30_000)
  }

  async flushQueue() {
    if (this.activeFlush) {
      return this.activeFlush
    }

    this.activeFlush = this.runFlushQueue()
    try {
      await this.activeFlush
    } finally {
      this.activeFlush = null
    }
  }

  private async runFlushQueue() {
    const { isOnline } = useSyncStore.getState()
    if (!isOnline) return

    const pending = await db.offline_queue
      .where('status')
      .anyOf(['pending', 'failed'])
      .sortBy('created_at')

    if (pending.length === 0) {
      useSyncStore.getState().setSyncStatus('synced')
      useSyncStore.getState().setPendingCount(0)
      return
    }

    useSyncStore.getState().setSyncStatus('syncing')
    useSyncStore.getState().setIsSyncing(true)
    useSyncStore.getState().setPendingCount(pending.length)

    try {
      for (const op of pending) {
        await db.offline_queue.update(op.id, { status: 'syncing' })
        useOfflineQueueStore.getState().updateStatus(op.id, 'syncing')
      }

      const response = await api.post('/sync/push', { operations: pending })

      if (response.status === 200) {
        const results = response.data?.data?.results || []

        // Mark only successful operations as synced
        for (const op of pending) {
          const result = results.find((r: any) => r.operation_id === op.id)

          if (result?.status === 'synced') {
            await db.offline_queue.update(op.id, { status: 'synced' })
            useOfflineQueueStore.getState().updateStatus(op.id, 'synced')
          } else if (result?.status === 'failed' || result?.status === 'skipped') {
            await db.offline_queue.update(op.id, {
              status: 'failed',
              retry_count: (op.retry_count || 0) + 1,
            })
            useOfflineQueueStore.getState().updateStatus(op.id, 'failed')
            useSyncStore.getState().addSyncError(result.error || result.reason || 'Sync operation failed')
          } else {
            await db.offline_queue.update(op.id, {
              status: 'pending',
              retry_count: op.retry_count || 0,
            })
            useOfflineQueueStore.getState().updateStatus(op.id, 'pending')
          }
        }

        this.backoffMs = 1000

        await this.reconcileSavedBranchesWithServer(pending)

        await this.pullChanges()

        const remaining = await db.offline_queue.where('status').anyOf(['pending']).count()
        useSyncStore.getState().setPendingCount(remaining)
        useSyncStore.getState().setSyncStatus(remaining === 0 ? 'synced' : 'syncing')
        useSyncStore.getState().setLastSyncedAt(new Date().toISOString())
      }
    } catch (err: any) {
      if (err.response?.status === 409) {
        // Collision detected
        const { collisions, results = [] } = err.response.data.data

        for (const op of pending) {
          const result = results.find((r: any) => r.operation_id === op.id)
          if (result?.status === 'synced') {
            await db.offline_queue.update(op.id, { status: 'synced' })
            useOfflineQueueStore.getState().updateStatus(op.id, 'synced')
          } else if (result?.status === 'failed' || result?.status === 'skipped') {
            await db.offline_queue.update(op.id, {
              status: 'failed',
              retry_count: (op.retry_count || 0) + 1,
            })
            useOfflineQueueStore.getState().updateStatus(op.id, 'failed')
          }
        }

        for (const collision of collisions) {
          await db.offline_queue.update(collision.operation_id, { status: 'collision' })
          useOfflineQueueStore.getState().updateStatus(collision.operation_id, 'collision')
          // Store conflict in cache
          if (collision.conflict_version) {
            await db.conflicts_cache.put({
              id: `collision_${collision.operation_id}`,
              mergeRequestId: '',
              clauseId: collision.conflict_version.clauseId,
              versionAId: collision.conflict_version.id,
              versionBId: collision.operation_id,
              status: 'open',
            })
          }
        }
        useSyncStore.getState().setSyncStatus('conflict')
        useConflictStore.getState().setConflicts(
          await db.conflicts_cache.where('status').equals('open').toArray()
        )
      } else {
        // Network error — backoff
        for (const op of pending) {
          const newRetry = (op.retry_count || 0) + 1
          if (newRetry > 10) {
            await db.offline_queue.update(op.id, { status: 'failed', retry_count: newRetry })
            useOfflineQueueStore.getState().updateStatus(op.id, 'failed')
          } else {
            await db.offline_queue.update(op.id, { status: 'pending', retry_count: newRetry })
            useOfflineQueueStore.getState().updateStatus(op.id, 'pending')
            useOfflineQueueStore.getState().incrementRetry(op.id)
          }
        }

        useSyncStore.getState().setSyncStatus('failed')
        useSyncStore.getState().addSyncError(err.message)

        // Exponential backoff retry
        if (this.flushTimer) clearTimeout(this.flushTimer)
        this.flushTimer = setTimeout(() => this.flushQueue(), this.backoffMs)
        this.backoffMs = Math.min(this.backoffMs * 2, 60_000)
      }
    } finally {
      useSyncStore.getState().setIsSyncing(false)
    }
  }

  /** After a successful push, align ContractParty.branchName with localStorage (offline branch never hit POST /branch). */
  private async reconcileSavedBranchesWithServer(ops: { contract_id: string }[]) {
    const userId = useAuthStore.getState().user?.id
    if (!userId || typeof window === 'undefined') return

    const ids = [...new Set(ops.map((o) => o.contract_id).filter(Boolean))]
    for (const contractId of ids) {
      const saved = window.localStorage.getItem(`lexsync_active_branch_${contractId}`)?.trim()
      if (!saved) continue

      try {
        const res = await api.get(`/contracts/${contractId}`)
        const contract = res.data?.data
        const party = contract?.parties?.find(
          (p: { userId?: string; user_id?: string }) => p.userId === userId || p.user_id === userId
        )
        const serverBranch = String(party?.branchName || party?.branch_name || '').trim()
        if (!serverBranch || serverBranch === saved) continue

        await api.post(`/contracts/${contractId}/branch`, { new_branch: saved })
      } catch {
        /* non-fatal */
      }
    }
  }

  async pullChanges() {
    try {
      const metadata = await db.sync_metadata.toArray()
      const lastSync = metadata.reduce<string | null>((earliest, m) => {
        if (!earliest) return m.lastSyncedAt
        return m.lastSyncedAt < earliest ? m.lastSyncedAt : earliest
      }, null)

      const since = lastSync || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

      const response = await api.get('/sync/pull', { params: { since } })
      const { new_versions, new_conflicts, synced_at } = response.data.data

      // Cache new versions
      for (const version of new_versions) {
        await db.versions_cache.put({
          id: version.id,
          clauseId: version.clauseId,
          branchName: version.branchName,
          versionNumber: version.versionNumber,
          content: version.content,
          contentHash: version.contentHash,
          authorId: version.authorId,
          intentTag: version.intentTag,
          intentNote: version.intentNote,
          createdAt: version.createdAt,
        })
      }

      // Cache new conflicts
      for (const conflict of new_conflicts) {
        await db.conflicts_cache.put(conflict)
      }

      if (new_conflicts.length > 0) {
        useSyncStore.getState().setSyncStatus('conflict')
        useConflictStore.getState().setConflicts(new_conflicts)
      }

      // Update sync metadata
      const contractIds = [...new Set(new_versions.map((v: any) => v.clause?.contractId).filter(Boolean))]
      for (const cid of contractIds) {
        await db.sync_metadata.put({ contractId: cid as string, lastSyncedAt: synced_at })
      }

      // Invalidate React Query caches so UI refreshes
      queryClient.invalidateQueries({ queryKey: ['contracts'] })
      queryClient.invalidateQueries({ queryKey: ['contract'] })
      queryClient.invalidateQueries({ queryKey: ['clauses'] })
      queryClient.invalidateQueries({ queryKey: ['versions'] })
    } catch {
      // Pull failures are non-critical
    }
  }

  async enqueue(operation: Omit<Parameters<typeof db.offline_queue.put>[0], 'retry_count' | 'status'>) {
    const op = { ...operation, retry_count: 0, status: 'pending' as const }
    await db.offline_queue.put(op)
    useOfflineQueueStore.getState().addToQueue(op)
    useSyncStore.getState().setPendingCount(
      await db.offline_queue.where('status').anyOf(['pending']).count()
    )

    if (navigator.onLine) {
      this.flushQueue()
    } else {
      useSyncStore.getState().setSyncStatus('offline')
    }
  }
}

export const syncManager = new SyncManager()
