import { useEffect, useMemo, useState } from 'react'
import { useSyncStore } from '../stores/syncStore'
import { useOfflineQueueStore } from '../stores/offlineQueueStore'
import { queryClient } from '../lib/queryClient'
import { api } from '../lib/axios'
import { db } from '../offline/db'
import { Wifi, WifiOff, AlertTriangle, CheckCircle, Loader2, Clock } from 'lucide-react'
import { format } from 'date-fns'

const operationLabels: Record<string, string> = {
  clause_create: 'Created clause',
  clause_version_create: 'Edited clause',
}

function getContractsListFromCache() {
  const cached = queryClient.getQueryData<any>(['contracts'])
  if (Array.isArray(cached?.data)) return cached.data
  return Array.isArray(cached) ? cached : []
}

function getOperationDetails(
  op: { operation_type: string; payload: Record<string, unknown>; contract_id: string; branch_name: string },
  cachedContracts: Record<string, string>,
  cachedClauses: Record<string, string>
) {
  const contractSnapshot = queryClient.getQueryData<any>(['contract', op.contract_id])
  const contractFromList = getContractsListFromCache().find((contract: any) => contract.id === op.contract_id)
  const payload = op.payload || {}
  const clauseId = typeof payload.clause_id === 'string' ? payload.clause_id : undefined
  const clauseFromSnapshot = clauseId
    ? contractSnapshot?.clauses?.find((clause: any) => clause.id === clauseId)
    : undefined

  const contractTitle =
    (typeof payload.contract_title === 'string' && payload.contract_title.trim()) ||
    contractSnapshot?.title ||
    contractFromList?.title ||
    cachedContracts[op.contract_id] ||
    'Unknown contract'

  const clauseTitle =
    (typeof payload.clause_title === 'string' && payload.clause_title.trim()) ||
    (typeof payload.title === 'string' && payload.title.trim()) ||
    clauseFromSnapshot?.title ||
    (clauseId ? cachedClauses[clauseId] : undefined) ||
    'Unknown clause'

  return {
    actionLabel: operationLabels[op.operation_type] || op.operation_type.replace(/_/g, ' '),
    contractTitle,
    clauseTitle,
    branchLabel: op.branch_name || 'Unknown branch',
  }
}

export function SyncPage() {
  const { isOnline, isSyncing, syncStatus, lastSyncedAt, syncErrors, clearSyncErrors } = useSyncStore()
  const { queue } = useOfflineQueueStore()
  const [cachedContracts, setCachedContracts] = useState<Record<string, string>>({})
  const [cachedClauses, setCachedClauses] = useState<Record<string, string>>({})

  const pending = queue.filter((o) => o.status === 'pending')
  const failed = queue.filter((o) => o.status === 'failed')
  const synced = queue.filter((o) => o.status === 'synced')

  const queueContractIds = useMemo(
    () => [...new Set(queue.map((op) => op.contract_id).filter(Boolean))],
    [queue]
  )
  const queueClauseIds = useMemo(
    () =>
      [
        ...new Set(
          queue
            .map((op) => (typeof op.payload?.clause_id === 'string' ? op.payload.clause_id : null))
            .filter((value): value is string => Boolean(value))
        ),
      ],
    [queue]
  )

  useEffect(() => {
    let cancelled = false

    async function loadCachedMetadata() {
      let [contracts, clauses] = await Promise.all([
        queueContractIds.length > 0 ? db.contracts_cache.bulkGet(queueContractIds) : Promise.resolve([]),
        queueClauseIds.length > 0 ? db.clauses_cache.bulkGet(queueClauseIds) : Promise.resolve([]),
      ])

      const missingClauseIds = queueClauseIds.filter(
        (clauseId) => !clauses.some((clause) => clause?.id === clauseId && clause.title)
      )

      if (isOnline && (contracts.length === 0 || missingClauseIds.length > 0)) {
        const fetchedContracts = await Promise.all(
          queueContractIds.map(async (contractId) => {
            try {
              const res = await api.get(`/contracts/${contractId}`)
              const contract = res.data?.data
              if (!contract?.id) return null

              await db.contracts_cache.put({
                ...contract,
                id: contract.id,
                title: contract.title || 'Untitled Contract',
                description: contract.description,
                status: contract.status || 'draft',
                created_by: contract.created_by || contract.createdBy || '',
                updated_at: contract.updated_at || contract.updatedAt || new Date().toISOString(),
              })

              const fetchedClauses = Array.isArray(contract.clauses) ? contract.clauses : []
              if (fetchedClauses.length > 0) {
                await db.clauses_cache.bulkPut(
                  fetchedClauses
                    .filter((clause: any) => clause?.id)
                    .map((clause: any) => ({
                      ...clause,
                      id: clause.id,
                      contractId: contract.id,
                      title: clause.title || 'Untitled Clause',
                      orderIndex: clause.orderIndex ?? clause.order_index ?? 0,
                      status: clause.status || 'untouched',
                    }))
                )
              }

              return contract
            } catch {
              return null
            }
          })
        )

        if (!cancelled && fetchedContracts.some(Boolean)) {
          ;[contracts, clauses] = await Promise.all([
            queueContractIds.length > 0 ? db.contracts_cache.bulkGet(queueContractIds) : Promise.resolve([]),
            queueClauseIds.length > 0 ? db.clauses_cache.bulkGet(queueClauseIds) : Promise.resolve([]),
          ])
        }
      }

      if (cancelled) return

      setCachedContracts(
        Object.fromEntries(
          (contracts || [])
            .filter((contract) => Boolean(contract?.id))
            .map((contract) => [contract!.id, contract!.title || 'Untitled Contract'])
        )
      )

      setCachedClauses(
        Object.fromEntries(
          (clauses || [])
            .filter((clause) => Boolean(clause?.id))
            .map((clause) => [clause!.id, clause!.title || 'Untitled Clause'])
        )
      )
    }

    void loadCachedMetadata()

    return () => {
      cancelled = true
    }
  }, [isOnline, queueClauseIds, queueContractIds])

  const statusConfig = {
    synced: { icon: CheckCircle, color: 'text-resolved', bg: 'bg-resolved/10', label: 'All changes synced' },
    syncing: { icon: Loader2, color: 'text-primary', bg: 'bg-primary/10', label: 'Syncing changes...' },
    offline: { icon: WifiOff, color: 'text-offline', bg: 'bg-offline/10', label: 'Working offline' },
    failed: { icon: AlertTriangle, color: 'text-conflict', bg: 'bg-conflict/10', label: 'Sync failed' },
    conflict: { icon: AlertTriangle, color: 'text-conflict', bg: 'bg-conflict/10', label: 'Conflict detected' },
  }

  const s = statusConfig[syncStatus] || statusConfig.synced
  const StatusIcon = s.icon

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="font-serif text-2xl font-semibold text-text-primary mb-2">Sync Manager</h1>
      <p className="font-sans text-text-secondary mb-8">Monitor your offline queue and sync status</p>

      {syncStatus === 'synced' ? (
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <StatusIcon className={`w-5 h-5 ${s.color}`} />
            <p className={`font-sans text-sm font-semibold ${s.color}`}>{s.label}</p>
          </div>
          {lastSyncedAt && (
            <p className="font-sans text-xs text-text-muted mt-1.5">
              Last synced: {format(new Date(lastSyncedAt), 'MMM d, HH:mm:ss')}
            </p>
          )}
        </div>
      ) : (
        <div className={`flex items-center gap-4 p-5 rounded-lg border mb-6 ${s.bg} border-current/10`}>
          <StatusIcon className={`w-6 h-6 ${s.color} ${isSyncing ? 'animate-spin' : ''} shrink-0`} />
          <div className="flex-1">
            <p className={`font-sans text-sm font-semibold ${s.color}`}>{s.label}</p>
            {lastSyncedAt && (
              <p className="font-sans text-xs text-text-muted mt-0.5">
                Last synced: {format(new Date(lastSyncedAt), 'MMM d, HH:mm:ss')}
              </p>
            )}
            {isOnline && (
              <p className="font-sans text-xs text-resolved mt-0.5 flex items-center gap-1">
                <Wifi className="w-3 h-3" /> Online
              </p>
            )}
            {!isOnline && (
              <p className="font-sans text-xs text-offline mt-0.5 flex items-center gap-1">
                <WifiOff className="w-3 h-3" /> Offline - changes queued locally
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: 'Pending', count: pending.length, color: 'text-offline' },
          { label: 'Failed', count: failed.length, color: 'text-conflict' },
          { label: 'Synced', count: synced.length, color: 'text-resolved' },
        ].map(({ label, count, color }) => (
          <div key={label} className="bg-surface border border-border rounded-lg p-4 text-center">
            <p className={`font-serif text-2xl font-semibold ${color}`}>{count}</p>
            <p className="font-sans text-xs text-text-secondary mt-1">{label}</p>
          </div>
        ))}
      </div>

      {syncErrors.length > 0 && (
        <div className="bg-conflict/5 border border-conflict/20 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between mb-3">
            <p className="font-sans text-sm font-semibold text-conflict">Sync Errors</p>
            <button onClick={clearSyncErrors} className="font-sans text-xs text-conflict hover:underline">Clear</button>
          </div>
          {syncErrors.map((err, i) => <p key={i} className="font-sans text-xs text-conflict mb-1">- {err}</p>)}
        </div>
      )}

      {queue.length > 0 && (
        <div className="bg-surface border border-border rounded-lg">
          <div className="px-5 py-3 border-b border-border">
            <p className="font-sans text-sm font-semibold text-text-primary">Operation Queue</p>
          </div>
          <div className="divide-y divide-border">
            {[...queue].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((op) => {
              const details = getOperationDetails(op, cachedContracts, cachedClauses)

              return (
                <div key={op.id} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-sans text-xs font-semibold text-text-primary">{details.actionLabel}</p>
                    <p className="font-sans text-sm text-text-primary mt-1 truncate">{details.clauseTitle}</p>
                    <p className="font-sans text-xs text-text-secondary mt-0.5 truncate">{details.contractTitle}</p>
                    <p className="font-mono text-2xs text-text-muted mt-1">
                      {details.branchLabel}{' · '}{format(new Date(op.created_at), 'HH:mm:ss')}
                    </p>
                    {op.retry_count > 0 && <p className="font-sans text-2xs text-offline mt-0.5">Retry {op.retry_count}</p>}
                  </div>
                  <span
                    className={`shrink-0 font-sans text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                      op.status === 'synced'
                        ? 'bg-resolved/10 text-resolved'
                        : op.status === 'failed' || op.status === 'collision'
                          ? 'bg-conflict/10 text-conflict'
                          : op.status === 'syncing'
                            ? 'bg-primary/10 text-primary'
                            : 'bg-offline/10 text-offline'
                    }`}
                  >
                    {op.status}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {queue.length === 0 && (
        <div className="text-center py-8">
          <Clock className="w-8 h-8 text-text-muted mx-auto mb-3" />
          <p className="font-sans text-text-secondary">No queued operations.</p>
        </div>
      )}
    </div>
  )
}
