import Dexie, { type Table } from 'dexie'

export interface OfflineOperation {
  id: string
  operation_type: string
  payload: Record<string, unknown>
  contract_id: string
  branch_name: string
  created_at: string
  retry_count: number
  status: 'pending' | 'syncing' | 'synced' | 'failed' | 'collision'
}

export interface ContractCache {
  id: string
  title: string
  description?: string
  status: string
  created_by: string
  updated_at: string
  [key: string]: unknown
}

export interface ClauseCache {
  id: string
  contractId: string
  title: string
  orderIndex: number
  status: string
  [key: string]: unknown
}

export interface VersionCache {
  id: string
  clauseId: string
  branchName: string
  versionNumber: number
  content: string
  contentHash: string
  authorId: string
  intentTag: string
  intentNote?: string
  createdAt: string
  [key: string]: unknown
}

export interface SyncMetadata {
  contractId: string
  lastSyncedAt: string
}

export interface ConflictCache {
  id: string
  mergeRequestId: string
  clauseId: string
  versionAId: string
  versionBId: string
  status: 'open' | 'resolved'
  [key: string]: unknown
}

export interface AuditCache {
  id: string
  contractId: string
  eventType: string
  description: string
  actorId: string
  createdAt: string
  synced: boolean
  [key: string]: unknown
}

class LexSyncDB extends Dexie {
  offline_queue!: Table<OfflineOperation, string>
  contracts_cache!: Table<ContractCache, string>
  clauses_cache!: Table<ClauseCache, string>
  versions_cache!: Table<VersionCache, string>
  sync_metadata!: Table<SyncMetadata, string>
  conflicts_cache!: Table<ConflictCache, string>
  audit_cache!: Table<AuditCache, string>

  constructor() {
    super('lexsync_db')
    this.version(1).stores({
      offline_queue: 'id, status, contract_id, created_at',
      contracts_cache: 'id, status, updated_at',
      clauses_cache: 'id, contractId, status',
      versions_cache: 'id, clauseId, branchName, versionNumber',
      sync_metadata: 'contractId',
      conflicts_cache: 'id, clauseId, status',
      audit_cache: 'id, contractId, synced',
    })
  }
}

export const db = new LexSyncDB()
