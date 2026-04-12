import { api } from '../lib/axios'
import { queryClient } from '../lib/queryClient'
import { syncManager } from '../offline/SyncManager'
import { db } from '../offline/db'
import { useAuthStore } from '../stores/authStore'
import { useOfflineQueueStore } from '../stores/offlineQueueStore'
import { useSyncStore } from '../stores/syncStore'
import { v4 as uuidv4 } from 'uuid'

// For uuid in browser — use crypto.randomUUID if available
function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return uuidv4()
}

type LocalClauseVersion = {
  id: string
  clauseId: string
  branchName: string
  versionNumber?: number
  content: string
  intentTag?: string
  intentNote?: string
  author?: { fullName?: string }
  createdAt: string
  isOfflineCommit?: boolean
  priority: number
}

const ACTIVE_LOCAL_QUEUE_STATUSES = ['pending', 'failed', 'syncing'] as const
const FULL_CONTRACT_MR_SCOPE = '__all__'

function getContractsListFromCache() {
  const cached = queryClient.getQueryData<any>(['contracts'])
  if (Array.isArray(cached?.data)) return cached.data
  return Array.isArray(cached) ? cached : []
}

async function cacheContractsLocally(contracts: any[]) {
  if (!Array.isArray(contracts) || contracts.length === 0) return

  await db.contracts_cache.bulkPut(
    contracts
      .filter((contract) => contract?.id)
      .map((contract) => ({
        ...contract,
        id: contract.id,
        title: contract.title || 'Untitled Contract',
        description: contract.description,
        status: contract.status || 'draft',
        created_by: contract.created_by || contract.createdBy || '',
        updated_at: contract.updated_at || contract.updatedAt || new Date().toISOString(),
      }))
  )
}

async function cacheClausesLocally(contractId: string, clauses: any[]) {
  if (!Array.isArray(clauses) || clauses.length === 0) return

  await db.clauses_cache.bulkPut(
    clauses
      .filter((clause) => clause?.id)
      .map((clause) => ({
        ...clause,
        id: clause.id,
        contractId,
        title: clause.title || 'Untitled Clause',
        orderIndex: clause.orderIndex ?? clause.order_index ?? 0,
        status: clause.status || 'untouched',
      }))
  )
}

async function getQueuedOperationMetadata(contractId: string, clauseId?: string) {
  const savedBranch =
    typeof window !== 'undefined'
      ? window.localStorage.getItem(`lexsync_active_branch_${contractId}`)?.trim() || ''
      : ''
  const contractSnapshot =
    queryClient.getQueryData<any>(['contract', contractId, savedBranch]) ||
    queryClient.getQueryData<any>(['contract', contractId])
  const contractFromList = getContractsListFromCache().find((contract: any) => contract.id === contractId)
  const cachedContract = await db.contracts_cache.get(contractId)

  const contractTitle =
    contractSnapshot?.title ||
    contractFromList?.title ||
    (typeof cachedContract?.title === 'string' ? cachedContract.title : undefined)

  if (!clauseId) {
    return { contractTitle, clauseTitle: undefined }
  }

  const clauseFromSnapshot = contractSnapshot?.clauses?.find((clause: any) => clause.id === clauseId)
  const cachedClause = await db.clauses_cache.get(clauseId)
  const clauseTitle =
    clauseFromSnapshot?.title ||
    (typeof cachedClause?.title === 'string' ? cachedClause.title : undefined)

  return { contractTitle, clauseTitle }
}

function getContractBranchesStorageKey(contractId: string) {
  return `lexsync_contract_branches_${contractId}`
}

/** Exported for workspace UI: offline branch names must survive without a successful contract GET. */
export function readPersistedContractBranches(contractId: string) {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(getContractBranchesStorageKey(contractId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string' && value.trim().length > 0) : []
  } catch {
    return []
  }
}

function persistContractBranches(contractId: string, branches: string[]) {
  if (typeof window === 'undefined') return

  const merged = Array.from(
    new Set(
      branches
        .map((branch) => branch?.trim())
        .filter((branch): branch is string => Boolean(branch))
    )
  )

  window.localStorage.setItem(getContractBranchesStorageKey(contractId), JSON.stringify(merged))
}

/** Merge a branch name into localStorage for this contract (online switchBranch + offline UI). */
export function rememberContractBranch(contractId: string, branchName?: string) {
  if (!branchName?.trim()) return
  persistContractBranches(contractId, [...readPersistedContractBranches(contractId), branchName])
}

function getMergeRequestScopeStorageKey(contractId: string, mrId: string) {
  return `lexsync_mr_scope_${contractId}_${mrId}`
}

function persistMergeRequestScope(
  contractId: string,
  mrId: string,
  clauseId?: string
) {
  if (typeof window === 'undefined') return

  const value = clauseId || FULL_CONTRACT_MR_SCOPE
  window.localStorage.setItem(getMergeRequestScopeStorageKey(contractId, mrId), value)
}

function readMergeRequestScope(contractId: string, mrId: string) {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(getMergeRequestScopeStorageKey(contractId, mrId))
}

function sanitizeMergeRequestPayload(data: {
  title: string
  from_branch: string
  to_branch: string
  clause_id?: string
}) {
  const { clause_id: _clauseId, ...rest } = data
  const clauseId = data.clause_id?.trim()

  return {
    ...rest,
    ...(clauseId ? { clause_id: clauseId } : {}),
  }
}

function updateMergeRequestCaches(contractId: string, mrId: string, updater: (mr: any) => any) {
  const listKey = ['merge-requests', contractId]
  const detailKey = ['merge-request', contractId, mrId]

  const existingList = queryClient.getQueryData<any[]>(listKey)
  if (existingList) {
    queryClient.setQueryData(
      listKey,
      existingList.map((mr: any) => (mr.id === mrId ? updater(mr) : mr))
    )
  }

  const existingDetail = queryClient.getQueryData<any>(detailKey)
  if (existingDetail) {
    queryClient.setQueryData(detailKey, updater(existingDetail))
  }
}

function pickPreferredVersion(
  existing: LocalClauseVersion | undefined,
  candidate: LocalClauseVersion
) {
  if (!existing) return candidate

  if (candidate.priority !== existing.priority) {
    return candidate.priority > existing.priority ? candidate : existing
  }

  const existingVersion = existing.versionNumber ?? -1
  const candidateVersion = candidate.versionNumber ?? -1
  if (candidateVersion !== existingVersion) {
    return candidateVersion > existingVersion ? candidate : existing
  }

  return new Date(candidate.createdAt).getTime() >= new Date(existing.createdAt).getTime()
    ? candidate
    : existing
}

async function loadLocalBranchVersions(contractId: string, branches: string[]) {
  const relevantBranches = new Set(branches.filter(Boolean))
  const contractSnapshot =
    branches
      .map((branch) => queryClient.getQueryData<any>(['contract', contractId, branch]))
      .find(Boolean) || queryClient.getQueryData<any>(['contract', contractId])
  const clauseMap = new Map<string, any>()
  const latestByBranch = new Map<string, LocalClauseVersion>()

  const considerVersion = (candidate: LocalClauseVersion) => {
    if (!relevantBranches.has(candidate.branchName)) return

    const key = `${candidate.clauseId}::${candidate.branchName}`
    latestByBranch.set(key, pickPreferredVersion(latestByBranch.get(key), candidate))
  }

  for (const clause of contractSnapshot?.clauses || []) {
    clauseMap.set(clause.id, clause)

    for (const version of clause.versions || []) {
      if (!version?.branchName) continue

      considerVersion({
        id: version.id,
        clauseId: clause.id,
        branchName: version.branchName,
        versionNumber: version.versionNumber,
        content: version.content || '',
        intentTag: version.intentTag,
        intentNote: version.intentNote,
        author: version.author,
        createdAt: version.createdAt || clause.updatedAt || new Date(0).toISOString(),
        isOfflineCommit: version.isOfflineCommit,
        priority: 0,
      })
    }
  }

  const clauseIds = [...clauseMap.keys()]
  if (clauseIds.length > 0) {
    const cachedVersions = await db.versions_cache.where('clauseId').anyOf(clauseIds).toArray()

    for (const version of cachedVersions) {
      considerVersion({
        id: version.id,
        clauseId: version.clauseId,
        branchName: version.branchName,
        versionNumber: version.versionNumber,
        content: version.content,
        intentTag: version.intentTag,
        intentNote: version.intentNote,
        createdAt: version.createdAt,
        isOfflineCommit: Boolean((version as any).isOfflineCommit),
        priority: 1,
      })
    }
  }

  const localOperations = await db.offline_queue
    .filter((op: any) =>
      op.contract_id === contractId &&
      ['clause_create', 'clause_version_create'].includes(op.operation_type) &&
      ACTIVE_LOCAL_QUEUE_STATUSES.includes(op.status)
    )
    .toArray()

  for (const op of localOperations) {
    const payload = op.payload as any

    if (op.operation_type === 'clause_create') {
      const clauseId = payload.clause_id || op.id

      if (!clauseMap.has(clauseId)) {
        clauseMap.set(clauseId, {
          id: clauseId,
          title: payload.title || 'Untitled Clause',
          orderIndex: 10_000,
          status: 'in_progress',
          isOfflineOnly: true,
        })
      }

      considerVersion({
        id: `${op.id}_initial`,
        clauseId,
        branchName: op.branch_name,
        versionNumber: Number.MAX_SAFE_INTEGER - 1,
        content: payload.content || '',
        intentTag: payload.intent_tag,
        intentNote: payload.intent_note,
        author: { fullName: 'You (Offline)' },
        createdAt: op.created_at,
        isOfflineCommit: true,
        priority: 2,
      })
      continue
    }

    const clauseId = payload.clause_id
    if (!clauseId) continue

    if (!clauseMap.has(clauseId)) {
      clauseMap.set(clauseId, {
        id: clauseId,
        title: 'Untitled Clause',
        orderIndex: 10_000,
        status: 'in_progress',
      })
    }

    considerVersion({
      id: op.id,
      clauseId,
      branchName: op.branch_name,
      versionNumber: Number.MAX_SAFE_INTEGER,
      content: payload.content || '',
      intentTag: payload.intent_tag,
      intentNote: payload.intent_note,
      author: { fullName: 'You (Offline)' },
      createdAt: op.created_at,
      isOfflineCommit: true,
      priority: 2,
    })
  }

  return { clauseMap, latestByBranch }
}

async function buildLocalMergeRequestConflicts(
  contractId: string,
  params: {
    mrId: string
    fromBranch: string
    toBranch: string
    clauseIds?: string[]
    existingClauseIds?: Set<string>
  }
) {
  const { mrId, fromBranch, toBranch, clauseIds, existingClauseIds = new Set<string>() } = params
  if (!fromBranch || !toBranch) return []

  const { clauseMap, latestByBranch } = await loadLocalBranchVersions(contractId, [
    fromBranch,
    toBranch,
  ])

  if (clauseMap.size === 0) return []

  const scopedClauseIds = clauseIds?.length ? clauseIds : [...clauseMap.keys()]
  const localConflicts = scopedClauseIds
    .filter((id) => !existingClauseIds.has(id))
    .map((id) => {
      const versionA = latestByBranch.get(`${id}::${fromBranch}`)
      const versionB = latestByBranch.get(`${id}::${toBranch}`)

      if (!versionA || !versionB) return null
      if (versionA.content === versionB.content) return null

      const clause = clauseMap.get(id) || { id, title: 'Untitled Clause' }
      return {
        id: `local-conflict-${mrId}-${id}`,
        mergeRequestId: mrId,
        clauseId: id,
        status: 'open' as const,
        clause,
        versionA,
        versionB,
        isLocalOnly: true,
      }
    })
    .filter(Boolean) as any[]

  return localConflicts.sort(
    (a, b) => (a.clause?.orderIndex ?? Number.MAX_SAFE_INTEGER) - (b.clause?.orderIndex ?? Number.MAX_SAFE_INTEGER)
  )
}

async function mergeLocalConflictsIntoMergeRequest(contractId: string, mr: any) {
  if (!mr) return mr

  const fromBranch = mr.fromBranch || mr.from_branch
  const toBranch = mr.toBranch || mr.to_branch
  const persistedScope = readMergeRequestScope(contractId, mr.id)
  const existingConflicts = Array.isArray(mr.conflicts) ? mr.conflicts : []
  const existingClauseIds = new Set<string>(
    existingConflicts
      .map((conflict: any) => conflict.clauseId || conflict.clause_id)
      .filter(Boolean)
  )

  let scopedClauseIds: string[] | undefined
  const explicitClauseId = mr.clauseId || mr.clause_id

  if (explicitClauseId) {
    scopedClauseIds = [explicitClauseId]
  } else if (persistedScope && persistedScope !== FULL_CONTRACT_MR_SCOPE) {
    scopedClauseIds = [persistedScope]
  } else if (persistedScope === FULL_CONTRACT_MR_SCOPE) {
    scopedClauseIds = undefined
  } else if (existingClauseIds.size > 0) {
    // If the backend response already has conflicts but we don't know the MR scope,
    // avoid inventing extra conflicts from unrelated clauses.
    return mr
  }

  const localConflicts = await buildLocalMergeRequestConflicts(contractId, {
    mrId: mr.id,
    fromBranch,
    toBranch,
    clauseIds: scopedClauseIds,
    existingClauseIds,
  })

  if (localConflicts.length === 0) return mr

  return {
    ...mr,
    conflicts: [...existingConflicts, ...localConflicts],
  }
}

async function getOfflineDeletedClauseIds(contractId: string, activeBranch: string): Promise<Set<string>> {
  const b = activeBranch.trim()
  if (!b) return new Set()

  const ops = await db.offline_queue
    .filter(
      (op: any) =>
        op.operation_type === 'clause_delete' &&
        op.contract_id === contractId &&
        String(op.branch_name || '').trim() === b &&
        ACTIVE_LOCAL_QUEUE_STATUSES.includes(op.status)
    )
    .toArray()

  return new Set(ops.map((op: any) => String(op.payload?.clause_id ?? '')).filter(Boolean))
}

/** Cached contract + clauses when the API is unreachable (same shape as a fresh GET when possible). */
async function getContractFromLocalStores(contractId: string): Promise<any | null> {
  const cached = (await db.contracts_cache.get(contractId)) as Record<string, unknown> | undefined
  if (!cached) return null

  const savedBranch =
    typeof window !== 'undefined'
      ? window.localStorage.getItem(`lexsync_active_branch_${contractId}`)?.trim() || ''
      : ''

  if (Array.isArray(cached.clauses) && (cached.clauses as unknown[]).length > 0) {
    return { ...cached, id: contractId }
  }

  const rows = await db.clauses_cache.where('contractId').equals(contractId).toArray()
  if (rows.length === 0) {
    const ab = [
      ...((Array.isArray(cached.availableBranches) ? cached.availableBranches : []) as string[]),
      ...readPersistedContractBranches(contractId),
    ].filter(Boolean)
    return {
      ...cached,
      id: contractId,
      clauses: [],
      availableBranches: Array.from(new Set(ab)),
    }
  }

  const clauses: any[] = []
  for (const row of [...rows].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))) {
    const allVers = await db.versions_cache.where('clauseId').equals(row.id).toArray()
    const branchVers = savedBranch ? allVers.filter((v) => v.branchName === savedBranch) : allVers

    // Mirror backend behavior: a clause is only visible on a branch if that branch has versions.
    // Avoid showing placeholder clauses on unrelated branches while offline.
    if (savedBranch && branchVers.length === 0) {
      continue
    }

    const sorted = [...branchVers].sort((a, b) => (a.versionNumber ?? 0) - (b.versionNumber ?? 0))
    const latest = sorted[sorted.length - 1]
    clauses.push({
      ...row,
      contractId: row.contractId || contractId,
      versions: [
        latest
          ? {
              id: latest.id,
              content: latest.content,
              branchName: latest.branchName,
              versionNumber: latest.versionNumber,
              intentTag: latest.intentTag,
              intentNote: latest.intentNote,
              author: { fullName: 'Offline cache' },
              createdAt: latest.createdAt,
            }
          : {
              id: `${row.id}_placeholder`,
              content: '<p></p>',
              branchName: savedBranch || 'main',
              versionNumber: 1,
              author: { fullName: 'Offline cache' },
            },
      ],
    })
  }

  const ab = [
    ...((Array.isArray(cached.availableBranches) ? cached.availableBranches : []) as string[]),
    ...readPersistedContractBranches(contractId),
    ...(savedBranch ? [savedBranch] : []),
  ].filter(Boolean)

  return {
    ...cached,
    id: contractId,
    clauses,
    availableBranches: Array.from(new Set(ab)),
  }
}

async function finalizeContractWithOfflineQueue(id: string, contract: any) {
  const currentUserId = useAuthStore.getState().user?.id
  const savedBranch =
    typeof window !== 'undefined' ? window.localStorage.getItem(`lexsync_active_branch_${id}`) : null
  const branchFromParty = contract.parties?.find((p: any) => p.userId === currentUserId || p.user_id === currentUserId)
  const activeBranch =
    (savedBranch && savedBranch.trim()) ||
    branchFromParty?.branchName ||
    branchFromParty?.branch_name ||
    ''

  const deletedIds = await getOfflineDeletedClauseIds(id, activeBranch)
  // Exclude clauses that were added offline to prevent duplicating them or leaking them across branches
  const cleanBaseClauses = (contract.clauses || []).filter((c: any) => c?.id && !c.isOfflineOnly)
  const baseClauses = cleanBaseClauses.filter((c: any) => !deletedIds.has(c.id))
  const offlineClauses = await getPendingOfflineClauses(id, activeBranch, baseClauses)
  const persistedBranches = readPersistedContractBranches(id)
  const availableBranches = Array.from(
    new Set([...(contract.availableBranches || []), ...persistedBranches].filter(Boolean))
  )
  const clauses = [...baseClauses, ...offlineClauses].sort(
    (a: any, b: any) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
  )

  return {
    ...contract,
    availableBranches,
    clauses,
  }
}

async function removeQueuedOpsForOfflineOnlyClause(contractId: string, clauseId: string) {
  const toRemove = await db.offline_queue
    .filter((op: any) => {
      if (op.contract_id !== contractId || !ACTIVE_LOCAL_QUEUE_STATUSES.includes(op.status)) return false
      if (op.operation_type === 'clause_create') return op.payload?.clause_id === clauseId
      if (op.operation_type === 'clause_version_create') return op.payload?.clause_id === clauseId
      return false
    })
    .toArray()

  for (const op of toRemove) {
    await db.offline_queue.delete(op.id)
    useOfflineQueueStore.getState().removeFromQueue(op.id)
  }

  const pending = await db.offline_queue.where('status').equals('pending').count()
  useSyncStore.getState().setPendingCount(pending)
}

async function getPendingOfflineClauses(contractId: string, activeBranch?: string, remoteClauses: any[] = []) {
  const branchNorm = (activeBranch || '').trim()
  if (!branchNorm) return []
  const pendingCreates = await db.offline_queue
    .filter((op: any) =>
      op.operation_type === 'clause_create' &&
      op.contract_id === contractId &&
      String(op.branch_name || '').trim() === branchNorm &&
      ['pending', 'failed', 'syncing'].includes(op.status)
    )
    .toArray()

  return pendingCreates
    .filter((op: any) => {
      const offlineTitle = op.payload.title
      const offlineContent = op.payload.content

      return !remoteClauses.some((clause: any) => {
        const remoteContent = clause.versions?.[0]?.content || ''
        return clause.title === offlineTitle && remoteContent === offlineContent
      })
    })
    .map((op: any, index: number) => ({
      id: op.payload.clause_id || op.id,
      title: op.payload.title,
      status: 'in_progress',
      orderIndex: 10_000 + index,
      agreedByPartyIds: [],
      isOfflineOnly: true,
      createdAt: op.created_at,
      updatedAt: op.created_at,
      versions: [
        {
          id: `${op.payload.clause_id || op.id}_initial`,
          content: op.payload.content,
          intentTag: op.payload.intent_tag,
          intentNote: op.payload.intent_note,
          author: { fullName: 'You (Offline)' },
          isOfflineCommit: true,
          createdAt: op.created_at,
        },
      ],
    }))
}

/** Real impl assigned after `contractService` exists (avoids const TDZ / init-order crashes). */
let refreshContractQueryCache = async (_contractId: string) => {}

export const clauseService = {
  /** Get all clauses for a contract */
  async list(contractId: string) {
    const res = await api.get(`/contracts/${contractId}/clauses`)
    return res.data.data
  },

  /** Create a new clause */
  async create(contractId: string, data: {
    title: string
    content: string
    intent_tag: string
    intent_note?: string
    branch_name: string
  }) {
    const { isOnline } = useSyncStore.getState()

    if (isOnline) {
      const res = await api.post(`/contracts/${contractId}/clauses`, data)
      return res.data.data
    } else {
      const offlineClauseId = generateId()
      const { contractTitle } = await getQueuedOperationMetadata(contractId)

      // Queue offline
      await syncManager.enqueue({
        id: generateId(),
        operation_type: 'clause_create',
        payload: {
          ...data,
          contract_id: contractId,
          contract_title: contractTitle,
          clause_id: offlineClauseId,
          clause_title: data.title,
        },
        contract_id: contractId,
        branch_name: data.branch_name,
        created_at: new Date().toISOString(),
      })
      rememberContractBranch(contractId, data.branch_name)

      await refreshContractQueryCache(contractId)

      return {
        id: offlineClauseId,
        title: data.title,
        status: 'in_progress',
        agreedByPartyIds: [],
        isOfflineOnly: true,
        versions: [
          {
            id: `${offlineClauseId}_initial`,
            content: data.content,
            intentTag: data.intent_tag,
            intentNote: data.intent_note,
            author: { fullName: 'You (Offline)' },
            isOfflineCommit: true,
            createdAt: new Date().toISOString(),
          },
        ],
      }
    }
  },

  /** Save a new version of a clause */
  async saveVersion(contractId: string, clauseId: string, data: {
    content: string
    intent_tag: string
    intent_note?: string
    branch_name: string
    base_version_id?: string
  }) {
    const { isOnline } = useSyncStore.getState()
    const isOffline = !isOnline

    if (isOnline) {
      const res = await api.post(`/contracts/${contractId}/clauses/${clauseId}/versions`, {
        ...data,
        is_offline_commit: false,
      })
      return res.data.data
    } else {
      const { contractTitle, clauseTitle } = await getQueuedOperationMetadata(contractId, clauseId)
      const operationId = generateId()

      await syncManager.enqueue({
        id: operationId,
        operation_type: 'clause_version_create',
        payload: {
          clause_id: clauseId,
          contract_title: contractTitle,
          clause_title: clauseTitle,
          ...data,
          base_version_id: data.base_version_id,
        },
        contract_id: contractId,
        branch_name: data.branch_name,
        created_at: new Date().toISOString(),
      })
      rememberContractBranch(contractId, data.branch_name)
      await refreshContractQueryCache(contractId)
      return { offline: true, is_offline_commit: isOffline, queuedOperationId: operationId }
    }
  },

  /** Get all versions for a clause */
  async getVersions(contractId: string, clauseId: string, branch?: string) {
    let remoteVersions: any[] = []
    try {
      const res = await api.get(`/contracts/${contractId}/clauses/${clauseId}/versions`, {
        params: branch ? { branch } : {},
      })
      remoteVersions = res.data.data
    } catch {
      // Fallback if offline
    }

    const branchNorm = (branch || '').trim()
    const clauseIdStr = String(clauseId)

    const pending = await db.offline_queue
      .filter((op: any) => {
        if (op.contract_id !== contractId) return false
        if (op.operation_type !== 'clause_version_create') return false
        const payload = op.payload as { clause_id?: string }
        if (String(payload?.clause_id ?? '') !== clauseIdStr) return false
        if (branchNorm && (op.branch_name || '').trim() !== branchNorm) return false
        return ['pending', 'failed', 'syncing', 'collision'].includes(op.status)
      })
      .toArray()

    const offlineVersions = pending.map((op: any) => ({
       id: op.id,
       content: op.payload.content,
       intentTag: op.payload.intent_tag,
       author: { fullName: 'You (Offline)' },
       isOfflineCommit: true,
       createdAt: op.created_at,
    })).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return [...offlineVersions, ...remoteVersions]
  },

  /** Restore a version */
  async restoreVersion(contractId: string, clauseId: string, versionId: string) {
    const res = await api.post(
      `/contracts/${contractId}/clauses/${clauseId}/versions/${versionId}/restore`
    )
    return res.data.data
  },

  /** Agree to a clause */
  async agree(contractId: string, clauseId: string) {
    const res = await api.post(`/contracts/${contractId}/clauses/${clauseId}/agree`)
    return res.data.data
  },

  /** Update clause metadata */
  async update(contractId: string, clauseId: string, data: { title?: string; order_index?: number; status?: string }) {
    const res = await api.patch(`/contracts/${contractId}/clauses/${clauseId}`, data)
    return res.data.data
  },

  /** Delete a clause (queues when offline; cancels a not-yet-synced offline create without hitting the API). */
  async delete(contractId: string, clauseId: string, opts?: { branch_name?: string }) {
    const { isOnline } = useSyncStore.getState()
    const branchName =
      opts?.branch_name?.trim() ||
      (typeof window !== 'undefined'
        ? window.localStorage.getItem(`lexsync_active_branch_${contractId}`)?.trim()
        : '') ||
      ''

    const pendingCreate = await db.offline_queue
      .filter(
        (op: any) =>
          op.operation_type === 'clause_create' &&
          op.contract_id === contractId &&
          op.payload?.clause_id === clauseId &&
          ACTIVE_LOCAL_QUEUE_STATUSES.includes(op.status)
      )
      .first()

    if (pendingCreate) {
      await removeQueuedOpsForOfflineOnlyClause(contractId, clauseId)
      await refreshContractQueryCache(contractId)
      return { removedFromBranchOnly: false, cancelledOffline: true }
    }

    if (!isOnline) {
      if (!branchName) {
        throw new Error('Choose a branch before deleting clauses while offline')
      }
      await syncManager.enqueue({
        id: generateId(),
        operation_type: 'clause_delete',
        payload: { clause_id: clauseId },
        contract_id: contractId,
        branch_name: branchName,
        created_at: new Date().toISOString(),
      })
      rememberContractBranch(contractId, branchName)
      await refreshContractQueryCache(contractId)
      return { removedFromBranchOnly: true, offline: true }
    }

    const res = await api.delete(`/contracts/${contractId}/clauses/${clauseId}`)
    return res.data.data
  },
}

export const contractService = {
  async list() {
    const res = await api.get('/contracts')
    await cacheContractsLocally(res.data?.data || [])
    return res.data
  },

  async get(id: string) {
    try {
      const res = await api.get(`/contracts/${id}`)
      const pureServerData = res.data.data
      await cacheContractsLocally([pureServerData])
      await cacheClausesLocally(id, pureServerData.clauses || [])
      return await finalizeContractWithOfflineQueue(id, pureServerData)
    } catch (err) {
      const local = await getContractFromLocalStores(id)
      if (local) {
        return await finalizeContractWithOfflineQueue(id, local)
      }
      throw err
    }
  },

  async create(data: { title: string; description?: string; template_id?: string }) {
    const res = await api.post('/contracts', data)
    return res.data.data
  },

  async update(id: string, data: { title?: string; description?: string; status?: string }) {
    const res = await api.patch(`/contracts/${id}`, data)
    return res.data.data
  },

  async archive(id: string) {
    const res = await api.patch(`/contracts/${id}`, { status: 'archived' })
    return res.data.data
  },

  async unarchive(id: string) {
    const res = await api.patch(`/contracts/${id}`, { status: 'draft' })
    return res.data.data
  },

  async delete(id: string) {
    const res = await api.delete(`/contracts/${id}`)
    return res.data.data
  },

  async inviteParty(id: string, data: { email: string; branch_name: string; role_in_contract: string }) {
    const res = await api.post(`/contracts/${id}/parties`, data)
    return res.data.data
  },

  async sign(id: string) {
    const res = await api.post(`/contracts/${id}/sign`)
    return res.data.data
  },

  async accept(id: string) {
    const res = await api.post(`/contracts/${id}/accept`)
    return res.data.data
  },
  async switchBranch(id: string, branchName: string) {
    const res = await api.post(`/contracts/${id}/branch`, { new_branch: branchName })
    rememberContractBranch(id, branchName)
    return res.data.data
  },

  async importContract(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    const res = await api.post('/contracts/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return res.data.data
  },

  async exportContract(id: string, format: 'pdf' | 'docx') {
    const res = await api.get(`/contracts/${id}/export`, {
      params: { format },
      responseType: 'blob'
    })
    return res.data
  },
}

refreshContractQueryCache = async (contractId: string) => {
  try {
    const { isOnline } = useSyncStore.getState()

    const savedBranch =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(`lexsync_active_branch_${contractId}`)?.trim() || ''
        : ''

    // When offline, NEVER derive the next snapshot from the in-memory query cache,
    // because that cache is branch-filtered and will make offline create/delete look global.
    if (!isOnline) {
      const local = await getContractFromLocalStores(contractId)
      if (!local) return
      const next = await finalizeContractWithOfflineQueue(contractId, local)
      queryClient.setQueryData(['contract', contractId], next)
      queryClient.setQueryData(['contract', contractId, savedBranch], next)
      return
    }

    const next = await contractService.get(contractId)
    queryClient.setQueryData(['contract', contractId], next)
    queryClient.setQueryData(['contract', contractId, savedBranch], next)
  } catch {
    /* keep existing cache */
  }
}

export const diffService = {
  async textDiff(versionAId: string, versionBId: string) {
    const res = await api.post('/diff/text', { version_a_id: versionAId, version_b_id: versionBId })
    return res.data.data
  },

  async semanticDiff(versionAId: string, versionBId: string) {
    const res = await api.post('/diff/semantic', { version_a_id: versionAId, version_b_id: versionBId })
    return res.data.data
  },
}

export const aiService = {
  async conflictSuggestion(conflictId: string) {
    const res = await api.post('/ai/conflict-suggestion', { conflict_id: conflictId })
    return res.data.data
  },

  async extractObligations(contractId: string) {
    const res = await api.post('/ai/extract-obligations', { contract_id: contractId })
    return res.data.data
  },

  async riskFlags(versionId: string) {
    const res = await api.post('/ai/risk-flags', { version_id: versionId })
    return res.data.data
  },
}

export const mergeRequestService = {
  async list(contractId: string) {
    try {
      const res = await api.get(`/contracts/${contractId}/merge-requests`)
      const data = (res.data.data || []).map((mr: any) => {
        const persistedScope = readMergeRequestScope(contractId, mr.id)
        return persistedScope && persistedScope !== FULL_CONTRACT_MR_SCOPE
          ? { ...mr, clause_id: persistedScope }
          : mr
      })
      queryClient.setQueryData(['merge-requests', contractId], data)
      return data
    } catch (error) {
      const cached = queryClient.getQueryData<any[]>(['merge-requests', contractId])
      if (cached) return cached
      throw error
    }
  },

  async get(contractId: string, mrId: string) {
    try {
      const res = await api.get(`/contracts/${contractId}/merge-requests/${mrId}`)
      const persistedScope = readMergeRequestScope(contractId, mrId)
      const mr =
        persistedScope && persistedScope !== FULL_CONTRACT_MR_SCOPE
          ? { ...res.data.data, clause_id: persistedScope }
          : res.data.data

      const mergedMr = await mergeLocalConflictsIntoMergeRequest(contractId, mr)
      queryClient.setQueryData(['merge-request', contractId, mrId], mergedMr)
      updateMergeRequestCaches(contractId, mrId, (existing: any) => ({
        ...existing,
        ...mergedMr,
      }))
      return mergedMr
    } catch (error) {
      const cached = queryClient.getQueryData<any>(['merge-request', contractId, mrId])
      if (cached) {
        return await mergeLocalConflictsIntoMergeRequest(contractId, cached)
      }
      throw error
    }
  },

  async create(contractId: string, data: { title: string; from_branch: string; to_branch: string; clause_id?: string }) {
    const payload = sanitizeMergeRequestPayload(data)
    const { isOnline } = useSyncStore.getState()
    if (isOnline) {
      await syncManager.flushQueue()
    }
    const res = await api.post(`/contracts/${contractId}/merge-requests`, payload)
    const mr = {
      ...res.data.data,
      ...(payload.clause_id ? { clause_id: payload.clause_id } : {}),
    }

    persistMergeRequestScope(contractId, mr.id, payload.clause_id)
    queryClient.removeQueries({ queryKey: ['merge-request', contractId, mr.id], exact: true })

    const existingList = queryClient.getQueryData<any[]>(['merge-requests', contractId]) || []
    queryClient.setQueryData(['merge-requests', contractId], [mr, ...existingList.filter((item: any) => item.id !== mr.id)])

    return mr
  },

  async updateStatus(contractId: string, mrId: string, status: string) {
    const { isOnline } = useSyncStore.getState()
    if (isOnline) {
      await syncManager.flushQueue()
    }
    const res = await api.patch(`/contracts/${contractId}/merge-requests/${mrId}`, { status })
    const updatedMr = res.data.data

    updateMergeRequestCaches(contractId, mrId, (existing: any) => ({
      ...existing,
      ...updatedMr,
      conflicts: existing?.conflicts,
    }))

    queryClient.invalidateQueries({ queryKey: ['merge-requests', contractId] })
    queryClient.invalidateQueries({ queryKey: ['merge-request', contractId, mrId] })

    return updatedMr
  },

  async getConflicts(contractId: string, mrId: string) {
    try {
      const res = await api.get(`/contracts/${contractId}/merge-requests/${mrId}/conflicts`)
      return res.data.data
    } catch (error) {
      const cachedMr = queryClient.getQueryData<any>(['merge-request', contractId, mrId])
      if (cachedMr?.conflicts) return cachedMr.conflicts
      throw error
    }
  },

  async resolveConflict(contractId: string, mrId: string, conflictId: string, data: {
    resolution_type: string
    resolution_content?: string
  }) {
    const res = await api.post(
      `/contracts/${contractId}/merge-requests/${mrId}/conflicts/${conflictId}/resolve`,
      data
    )
    updateMergeRequestCaches(contractId, mrId, (existing: any) => ({
      ...existing,
      conflicts: Array.isArray(existing?.conflicts)
        ? existing.conflicts.map((conflict: any) =>
            conflict.id === conflictId
              ? {
                  ...conflict,
                  status: 'resolved',
                  resolutionType: data.resolution_type,
                  resolutionContent: data.resolution_content ?? conflict.resolutionContent,
                }
              : conflict
          )
        : existing?.conflicts,
    }))
    queryClient.invalidateQueries({ queryKey: ['merge-request', contractId, mrId] })
    return res.data.data
  },
}

export const auditService = {
  async getTrail(contractId: string, params?: { event_type?: string; actor_id?: string; from?: string; to?: string; page?: number }) {
    const res = await api.get(`/contracts/${contractId}/audit`, { params })
    return res.data
  },

  async verify(contractId: string) {
    const res = await api.get(`/contracts/${contractId}/audit/verify`)
    return res.data.data
  },
}

export const obligationService = {
  async listAll() {
    const res = await api.get('/obligations')
    return res.data.data
  },

  async listForContract(contractId: string) {
    const res = await api.get(`/contracts/${contractId}/obligations`)
    return res.data.data
  },

  async create(contractId: string, data: { description: string; clause_id?: string; responsible_party_id?: string; due_date?: string }) {
    const res = await api.post(`/contracts/${contractId}/obligations`, data)
    return res.data.data
  },

  async update(contractId: string, oblId: string, data: { status?: string; due_date?: string; description?: string }) {
    const res = await api.patch(`/contracts/${contractId}/obligations/${oblId}`, data)
    return res.data.data
  },

  async delete(contractId: string, oblId: string) {
    const res = await api.delete(`/contracts/${contractId}/obligations/${oblId}`)
    return res.data.data
  },
}

export const authService = {
  async login(email: string, password: string) {
    const res = await api.post('/auth/login', { email, password })
    return res.data.data
  },

  async register(data: { email: string; password: string; full_name: string; role: string }) {
    const res = await api.post('/auth/register', data)
    return res.data.data
  },

  async logout() {
    const res = await api.post('/auth/logout')
    return res.data.data
  },

  async me() {
    const res = await api.get('/auth/me')
    return res.data.data
  },
}
