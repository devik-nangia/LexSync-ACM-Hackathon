import { useState, useEffect, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, GitBranch, GitMerge, Shield, Calendar, Users, Loader2, Check, AlertTriangle, Clock, Download, Trash2 } from 'lucide-react'
import { contractService, clauseService, readPersistedContractBranches, rememberContractBranch } from '../../services/services'
import { db } from '../../offline/db'
import { useAuthStore } from '../../stores/authStore'
import { useUIStore } from '../../stores/uiStore'
import { useSyncStore } from '../../stores/syncStore'
import { useOfflineQueueStore } from '../../stores/offlineQueueStore'
import { ClauseEditor, normalizeClauseHtml } from '../../components/clause/ClauseEditor'
import { IntentTagBar } from '../../components/clause/IntentTagBar'
import { VersionHistoryPanel } from '../../components/clause/VersionHistoryPanel'
import { InvitePartyModal } from '../../components/contract/InvitePartyModal'
import { VersionPreviewModal } from '../../components/clause/VersionPreviewModal'
import { ViewPartiesModal } from '../../components/contract/ViewPartiesModal'
import { ClauseAgreementsModal } from '../../components/clause/ClauseAgreementsModal'
import { X, History } from 'lucide-react'

export function ContractWorkspacePage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuthStore()
  const { addToast } = useUIStore()
  const { isOnline } = useSyncStore()
  const offlineQueue = useOfflineQueueStore((s) => s.queue)
  const qc = useQueryClient()

  const [activeClauseId, setActiveClauseId] = useState<string | null>(null)
  const [activeBranch, setActiveBranch] = useState('')
  const [editorContent, setEditorContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')
  const [intentTag, setIntentTag] = useState<string | null>(null)
  const [intentNote, setIntentNote] = useState('')
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [showAddClause, setShowAddClause] = useState(false)
  const [newClauseTitle, setNewClauseTitle] = useState('')
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [showPartiesModal, setShowPartiesModal] = useState(false)
  const [showClauseAgreements, setShowClauseAgreements] = useState(false)
  const [showVersionHistory, setShowVersionHistory] = useState(false)
  const [previewVersion, setPreviewVersion] = useState<any>(null)
  const [isExporting, setIsExporting] = useState<'pdf' | 'docx' | null>(null)
  const [draggedClauseId, setDraggedClauseId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<{ clauseId: string; position: 'before' | 'after' } | null>(null)
  const [branchNamesFromDexieQueue, setBranchNamesFromDexieQueue] = useState<string[]>([])

  const { data: contract, isLoading, isError, error } = useQuery({
    queryKey: ['contract', id, activeBranch || ''],
    queryFn: () => contractService.get(id!),
    enabled: !!id,
    networkMode: 'always',   // ← run queryFn even when browser is offline
  })

  const { data: branchVersions, isFetched: versionsFetched } = useQuery({
    queryKey: ['versions', activeClauseId, activeBranch],
    queryFn: () => clauseService.getVersions(id!, activeClauseId!, activeBranch),
    enabled: !!activeClauseId && !!activeBranch,
  })

  // Source-of-truth branch names from IndexedDB (Zustand may still be empty before SyncManager hydrates).
  useEffect(() => {
    if (!id) return
    let cancelled = false
      ; (async () => {
        try {
          const ops = await db.offline_queue
            .filter(
              (op: { contract_id?: string; status?: string }) =>
                op.contract_id === id &&
                ['pending', 'failed', 'syncing', 'collision'].includes(String(op.status))
            )
            .toArray()
          const names = [
            ...new Set(
              ops
                .map((o) => (typeof o.branch_name === 'string' ? o.branch_name.trim() : ''))
                .filter(Boolean)
            ),
          ]
          if (!cancelled) setBranchNamesFromDexieQueue(names)
        } catch {
          if (!cancelled) setBranchNamesFromDexieQueue([])
        }
      })()
    return () => {
      cancelled = true
    }
  }, [id, offlineQueue])

  // Set active branch from my party record
  useEffect(() => {
    const saved = localStorage.getItem(`lexsync_active_branch_${id}`)
    if (saved) {
      setActiveBranch(saved)
    } else if (contract && user) {
      const myParty = contract.parties?.find((p: any) => p.userId === user.id || p.user_id === user.id)
      if (myParty?.branchName || myParty?.branch_name) {
        setActiveBranch(myParty.branchName || myParty.branch_name)
      } else if (contract.availableBranches?.length) {
        setActiveBranch(contract.availableBranches[0])
      }
    }
  }, [contract, user, id])

  const myParty = contract?.parties?.find((p: any) => p.userId === user?.id || p.user_id === user?.id)
  const clauses = contract?.clauses || []
  const activeClause = clauses.find((c: any) => c.id === activeClauseId)
  const hasAgreed = activeClause && myParty ? activeClause.agreedByPartyIds?.includes(myParty.id) : false
  // Prefer the merged versions query once loaded; do not fall back to contract.clauses[].versions
  // when the query returned [] — that snapshot is server-only and hides queued offline saves.
  const activeVersion =
    versionsFetched && Array.isArray(branchVersions)
      ? branchVersions[0]
      : activeClause?.versions?.[0]
  const latestVisibleContent = activeVersion?.content ?? '<p></p>'
  const editorInstanceKey = [
    activeClause?.id || 'no-clause',
    activeBranch || 'no-branch',
    activeVersion?.id || 'no-version',
  ].join(':')
  const displayedEditorContent = isDirty ? editorContent : latestVisibleContent

  useEffect(() => {
    if (!activeClauseId && clauses.length > 0) {
      setActiveClauseId(clauses[0].id)
    }
  }, [activeClauseId, clauses])

  useEffect(() => {
    if (!isDirty && activeClause) {
      setOriginalContent(latestVisibleContent)
      setEditorContent(latestVisibleContent)
    }
  }, [latestVisibleContent, activeClauseId, activeBranch, activeClause, isDirty])

  const branchNamesFromOfflineQueue = useMemo(() => {
    if (!id) return [] as string[]
    const active = new Set(['pending', 'failed', 'syncing', 'collision'])
    return [
      ...new Set(
        offlineQueue
          .filter((op) => op.contract_id === id && active.has(op.status) && op.branch_name?.trim())
          .map((op) => op.branch_name.trim())
      ),
    ]
  }, [id, offlineQueue])

  const branches = useMemo(() => {
    if (!id) return []
    return [
      ...new Set(
        [
          ...(contract?.availableBranches || []),
          ...(contract?.parties || []).map((p: any) => p.branchName || p.branch_name).filter(Boolean),
          ...readPersistedContractBranches(id),
          ...branchNamesFromOfflineQueue,
          ...branchNamesFromDexieQueue,
          activeBranch,
        ].filter(Boolean)
      ),
    ]
  }, [id, contract, activeBranch, branchNamesFromOfflineQueue, branchNamesFromDexieQueue])

  function handleClauseSelect(clause: any) {
    if (isDirty) {
      if (!confirm('You have unsaved changes. Discard them?')) return
    }
    setActiveClauseId(clause.id)
    setIntentTag(null)
    setIntentNote('')
    setIsDirty(false)
  }

  async function handleBranchChange(e: React.ChangeEvent<HTMLSelectElement>) {
    if (isDirty) {
      if (!confirm('You have unsaved changes. Discard them?')) return
    }
    const newBranch = e.target.value
    setActiveBranch(newBranch)
    localStorage.setItem(`lexsync_active_branch_${id}`, newBranch)
    rememberContractBranch(id!, newBranch)
    setIntentTag(null)
    setIntentNote('')
    setIsDirty(false)

    // Pre-seed the new branch's cache from the current snapshot so the UI
    // never flashes "Contract not found" while the queryFn runs offline.
    const existingSnapshot =
      qc.getQueryData<any>(['contract', id, newBranch]) ||
      qc.getQueryData<any>(['contract', id, '']) ||
      qc.getQueryData<any>(['contract', id])
    if (existingSnapshot) {
      qc.setQueryData(['contract', id, newBranch], existingSnapshot)
    }

    try {
      await contractService.switchBranch(id!, newBranch)
    } catch (err: any) {
      if (isOnline) addToast({ type: 'error', message: err.response?.data?.error || 'Failed to switch branch on backend' })
    } finally {
      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contract', id, newBranch] })
      qc.refetchQueries({ queryKey: ['contract', id, newBranch] })
    }
  }

  function handleEditorChange(html: string) {
    setEditorContent(html)
    setIsDirty(normalizeClauseHtml(html) !== normalizeClauseHtml(originalContent))
  }

  async function handleSave() {
    if (!activeClauseId || !intentTag) return
    setIsSaving(true)
    try {
      const savedIntentTag = intentTag
      const savedIntentNote = intentNote
      const result = await clauseService.saveVersion(id!, activeClauseId, {
        content: editorContent,
        intent_tag: intentTag,
        intent_note: intentNote,
        branch_name: activeBranch,
      })
      setOriginalContent(editorContent)
      setIntentTag(null)
      setIntentNote('')
      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contract', id, activeBranch || ''] })
      if (result && 'offline' in result && result.offline && result.queuedOperationId) {
        qc.setQueryData(['versions', activeClauseId, activeBranch], (old: unknown) => {
          const list = Array.isArray(old) ? old : []
          const row = {
            id: result.queuedOperationId,
            content: editorContent,
            intentTag: savedIntentTag,
            intentNote: savedIntentNote,
            author: { fullName: 'You (Offline)' },
            isOfflineCommit: true,
            createdAt: new Date().toISOString(),
          }
          return [row, ...list.filter((v: any) => v?.id !== row.id)]
        })
      } else {
        await qc.refetchQueries({ queryKey: ['versions', activeClauseId, activeBranch] })
      }
      setIsDirty(false)
      addToast({ type: 'success', message: isOnline ? 'Saved and synced' : 'Saved locally — will sync when online' })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to save' })
    } finally {
      setIsSaving(false)
    }
  }

  async function handleAddClause() {
    if (!newClauseTitle.trim()) return
    try {
      await clauseService.create(id!, {
        title: newClauseTitle,
        content: '<p></p>',
        intent_tag: 'other',
        branch_name: activeBranch,
      })
      setNewClauseTitle('')
      setShowAddClause(false)
      setIntentTag(null)
      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contract', id, activeBranch || ''] })
      addToast({ type: 'success', message: 'Clause added' })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to add clause' })
    }
  }

  async function handleReorderClause(clauseId: string, targetIndex: number) {
    if (!isOnline) {
      addToast({ type: 'error', message: 'Reordering clauses requires an online connection' })
      return
    }

    const currentIndex = clauses.findIndex((clause: any) => clause.id === clauseId)
    if (currentIndex === -1 || targetIndex < 0 || targetIndex >= clauses.length) return
    if (currentIndex === targetIndex) return

    const reorderedClauses = [...clauses]
    const [movedClause] = reorderedClauses.splice(currentIndex, 1)
    reorderedClauses.splice(targetIndex, 0, movedClause)

    try {
      await Promise.all(
        reorderedClauses.map((clause: any, index: number) =>
          clauseService.update(id!, clause.id, { order_index: index })
        )
      )
      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contract', id, activeBranch || ''] })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to reorder clauses' })
    }
  }

  function handleClauseDragStart(event: React.DragEvent<HTMLDivElement>, clauseId: string) {
    if (!isOnline) {
      event.preventDefault()
      addToast({ type: 'error', message: 'Reordering clauses requires an online connection' })
      return
    }

    setDraggedClauseId(clauseId)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', clauseId)
  }

  function handleClauseDragOver(event: React.DragEvent<HTMLDivElement>, clauseId: string) {
    if (!draggedClauseId || draggedClauseId === clauseId) return

    event.preventDefault()
    const bounds = event.currentTarget.getBoundingClientRect()
    const position = event.clientY < bounds.top + bounds.height / 2 ? 'before' : 'after'
    setDropTarget({ clauseId, position })
  }

  async function handleClauseDrop(clauseId: string, hoverIndex: number) {
    if (!draggedClauseId || draggedClauseId === clauseId || !dropTarget) {
      setDraggedClauseId(null)
      setDropTarget(null)
      return
    }

    const currentIndex = clauses.findIndex((clause: any) => clause.id === draggedClauseId)
    let targetIndex = dropTarget.position === 'after' ? hoverIndex + 1 : hoverIndex

    if (currentIndex < targetIndex) {
      targetIndex -= 1
    }

    setDraggedClauseId(null)
    setDropTarget(null)
    await handleReorderClause(draggedClauseId, targetIndex)
  }

  function clearClauseDragState() {
    setDraggedClauseId(null)
    setDropTarget(null)
  }

  async function handleDeleteClause(clauseId: string) {
    const clauseIndex = clauses.findIndex((clause: any) => clause.id === clauseId)
    const clause = clauses[clauseIndex]
    if (!clause) return

    if (isDirty && activeClauseId === clauseId) {
      const shouldDiscard = confirm('You have unsaved changes in this clause. Delete it anyway?')
      if (!shouldDiscard) return
    }

    const confirmed = confirm(
      `Remove clause "${clause.title}" from this branch only?\n\nOther branches keep the clause unless this was the only branch with it.`
    )
    if (!confirmed) return

    try {
      const result = await clauseService.delete(id!, clauseId, { branch_name: activeBranch })

      if (activeClauseId === clauseId) {
        const fallbackClause = clauses[clauseIndex + 1] || clauses[clauseIndex - 1] || null
        setActiveClauseId(fallbackClause?.id || null)
        setIsDirty(false)
        setIntentTag(null)
        setIntentNote('')
      }

      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contract', id, activeBranch || ''] })
      const msg = (result as any)?.cancelledOffline
        ? 'Draft clause discarded'
        : (result as any)?.offline
          ? 'Removed locally — will sync when you are back online'
          : (result as any)?.removedFromBranchOnly === true
            ? 'Removed from this branch (other branches unchanged)'
            : 'Clause deleted'
      addToast({ type: 'success', message: msg })
    } catch (err: any) {
      const message =
        typeof err?.message === 'string' && err.message
          ? err.message
          : err.response?.data?.error || 'Failed to delete clause'
      addToast({ type: 'error', message })
    }
  }

  async function handleCreateBranch() {
    const name = window.prompt('Enter new branch name:')
    if (!name || !name.trim()) return
    const newBranch = name.trim()
    if (!isOnline) {
      setActiveBranch(newBranch)
      localStorage.setItem(`lexsync_active_branch_${id}`, newBranch)
      rememberContractBranch(id!, newBranch)
      addToast({ type: 'info', message: 'Working offline on new branch' })

      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contract', id, newBranch] })
      qc.refetchQueries({ queryKey: ['contract', id, newBranch] })
      if (activeClauseId) {
        qc.refetchQueries({ queryKey: ['versions', activeClauseId, newBranch] })
      }
      return
    }

    try {
      await contractService.switchBranch(id!, newBranch)
      setActiveBranch(newBranch)
      localStorage.setItem(`lexsync_active_branch_${id}`, newBranch)
      rememberContractBranch(id!, newBranch)
      addToast({ type: 'success', message: 'Switched to new branch' })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to create branch' })
    } finally {
      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contract', id, newBranch] })
      qc.refetchQueries({ queryKey: ['contract', id, newBranch] })
      if (activeClauseId) {
        qc.refetchQueries({ queryKey: ['versions', activeClauseId, newBranch] })
      }
    }
  }

  async function handleAgree() {
    if (!activeClauseId) return
    try {
      await clauseService.agree(id!, activeClauseId)
      addToast({ type: 'success', message: 'You have agreed to this clause' })
      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contract', id, activeBranch || ''] })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to agree' })
    }
  }

  async function handleRestore(versionId: string) {
    if (!activeClauseId) return
    try {
      await clauseService.restoreVersion(id!, activeClauseId, versionId)
      addToast({ type: 'success', message: 'Version restored' })
      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contract', id, activeBranch || ''] })
      qc.invalidateQueries({ queryKey: ['versions', activeClauseId] })
    } catch (err: any) {
      addToast({ type: 'error', message: 'Failed to restore version' })
    }
  }

  async function handleExport(format: 'pdf' | 'docx') {
    setIsExporting(format)
    try {
      const blob = await contractService.exportContract(id!, format)
      const url = window.URL.createObjectURL(new Blob([blob]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${contract?.title || 'contract'}.${format}`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      addToast({ type: 'success', message: `Exported to ${format.toUpperCase()} successfully` })
    } catch (err) {
      addToast({ type: 'error', message: 'Failed to export document' })
    } finally {
      setIsExporting(null)
    }
  }

  const statusIcon = { untouched: null, in_progress: Clock, conflict: AlertTriangle, agreed: Check }
  const statusColor = { untouched: 'text-text-muted', in_progress: 'text-offline', conflict: 'text-conflict', agreed: 'text-resolved' }

  if (isLoading) return (
    <div className="flex items-center justify-center h-full">
      <Loader2 className="w-6 h-6 animate-spin text-text-muted" />
    </div>
  )

  if (isError) return (
    <div className="flex items-center justify-center h-full px-4 py-8 sm:px-8">
      <div className="max-w-xl text-center">
        <p className="font-serif text-xl text-text-primary">Could not load contract</p>
        <p className="mt-2 font-sans text-sm text-text-secondary">Your API request failed, so this can look like clauses disappeared.</p>
        <p className="mt-4 font-mono text-xs text-text-muted break-all">{String((error as any)?.message || error)}</p>
      </div>
    </div>
  )

  if (!contract) return (
    <div className="flex items-center justify-center h-full">
      <p className="font-sans text-text-secondary">Contract not found.</p>
    </div>
  )

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden lg:flex-row">
      {/* Center: Editor */}
      <div className="order-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:order-1">
        {/* Contract toolbar */}
        <div className="flex shrink-0 flex-col gap-3 border-b border-border bg-surface px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/contracts/${id}/merge-requests`} className="flex items-center gap-1.5 font-sans text-xs text-text-secondary hover:text-primary border border-border px-3 py-1.5 rounded transition-colors">
              <GitMerge className="w-3.5 h-3.5" /> Merge Requests
            </Link>
            <Link to={`/contracts/${id}/audit`} className="flex items-center gap-1.5 font-sans text-xs text-text-secondary hover:text-primary border border-border px-3 py-1.5 rounded transition-colors">
              <Shield className="w-3.5 h-3.5" /> Audit Trail
            </Link>
            <Link to={`/contracts/${id}/obligations`} className="flex items-center gap-1.5 font-sans text-xs text-text-secondary hover:text-primary border border-border px-3 py-1.5 rounded transition-colors">
              <Calendar className="w-3.5 h-3.5" /> Obligations
            </Link>
            <button
              onClick={() => activeClauseId && setShowVersionHistory(true)}
              disabled={!activeClauseId}
              className="flex items-center gap-1.5 font-sans text-xs text-text-secondary hover:text-primary border border-border px-3 py-1.5 rounded transition-colors disabled:opacity-50 disabled:hover:text-text-secondary"
              title={activeClauseId ? 'View version history for the selected clause' : 'Select a clause to view version history'}
            >
              <History className="w-3.5 h-3.5" /> Version History
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <div className="flex items-center border border-border rounded overflow-hidden mr-2">
              <button disabled={!!isExporting} onClick={() => handleExport('pdf')} className="flex items-center gap-1.5 font-sans text-xs text-text-secondary hover:text-primary hover:bg-bg px-3 py-1.5 transition-colors border-r border-border disabled:opacity-60">
                {isExporting === 'pdf' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
                PDF
              </button>
              <button disabled={!!isExporting} onClick={() => handleExport('docx')} className="flex items-center gap-1.5 font-sans text-xs text-text-secondary hover:text-primary hover:bg-bg px-3 py-1.5 transition-colors disabled:opacity-60">
                {isExporting === 'docx' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
                DOCX
              </button>
            </div>
            <button onClick={() => setShowPartiesModal(true)} className="flex items-center gap-1.5 font-sans text-xs text-text-secondary hover:text-primary border border-border px-3 py-1.5 rounded transition-colors">
              <Users className="w-3.5 h-3.5" /> View Parties
            </button>
            <button onClick={() => setShowInviteModal(true)} className="flex items-center gap-1.5 font-sans text-xs text-text-secondary hover:text-primary border border-border px-3 py-1.5 rounded transition-colors">
              <Plus className="w-3.5 h-3.5" /> Invite Party
            </button>
          </div>
        </div>

        {activeClause ? (
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <h2 className="min-w-0 font-serif text-lg font-semibold text-text-primary sm:text-xl">{activeClause.title}</h2>
              <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
                <button onClick={() => setShowClauseAgreements(true)} className="flex items-center gap-1.5 font-sans text-xs text-text-secondary border border-border px-3 py-1.5 rounded hover:bg-bg transition-colors">
                  <Users className="w-3.5 h-3.5" /> View Agreements
                </button>
                <button onClick={() => setShowVersionHistory(true)} className="flex items-center gap-1.5 font-sans text-xs text-text-secondary border border-border px-3 py-1.5 rounded hover:bg-bg transition-colors">
                  <History className="w-3.5 h-3.5" /> Clause History
                </button>
                {!hasAgreed && (
                  <button onClick={handleAgree} className="flex items-center gap-1.5 font-sans text-xs border px-3 py-1.5 rounded transition-colors text-resolved border-resolved/30 hover:bg-resolved/5">
                    <Check className="w-3.5 h-3.5" /> Agree
                  </button>
                )}
              </div>
            </div>

            <ClauseEditor key={editorInstanceKey} content={displayedEditorContent} onChange={handleEditorChange} />

            {isDirty && (
              <IntentTagBar
                selected={intentTag}
                note={intentNote}
                onSelectTag={setIntentTag}
                onNoteChange={setIntentNote}
              />
            )}

            {isDirty && (
              <button
                onClick={handleSave}
                disabled={!intentTag || isSaving}
                className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-sans text-sm font-medium px-5 py-2.5 rounded disabled:opacity-50 transition-colors"
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isOnline ? 'Save & Sync' : 'Save Locally'}
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <p className="font-sans text-text-muted mb-1">Select a clause to start editing</p>
              <p className="font-sans text-xs text-text-muted">Version history becomes available as soon as a clause is selected.</p>
            </div>
          </div>
        )}
      </div>

      {/* Clause navigator: stacked above editor on small screens */}
      <div className="order-1 flex max-h-[min(42vh,320px)] w-full flex-none flex-col overflow-hidden border-b border-border bg-surface lg:order-2 lg:h-full lg:max-h-none lg:w-72 lg:flex-shrink-0 lg:border-b-0 lg:border-l">
        <div className="px-4 py-4 border-b border-border">
          <h2 className="font-serif text-base font-semibold text-text-primary truncate">{contract.title}</h2>
          <p className="font-sans text-xs text-text-muted mt-0.5 capitalize">{contract.status?.replace(/_/g, ' ')}</p>

          {/* Branch selector */}
          <div className="mt-3 flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5 text-text-muted shrink-0" />
            <select
              value={activeBranch}
              onChange={handleBranchChange}
              className="flex-1 bg-bg border border-border rounded text-xs font-sans text-text-primary px-2 py-1.5 focus:outline-none focus:border-primary"
            >
              {branches.map((b: any) => <option key={b} value={b}>{b}</option>)}
            </select>
            <button onClick={handleCreateBranch} className="p-1.5 rounded text-text-muted hover:text-primary hover:bg-bg transition-colors" title="Create Branch">
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clause list */}
        <div className="flex-1 overflow-y-auto py-2">
          {clauses.map((clause: any, index: number) => {
            const StatusIcon = statusIcon[clause.status as keyof typeof statusIcon]
            const showDropBefore = dropTarget?.clauseId === clause.id && dropTarget?.position === 'before'
            const showDropAfter = dropTarget?.clauseId === clause.id && dropTarget?.position === 'after'
            return (
              <div
                key={clause.id}
                draggable={isOnline}
                onDragStart={(event) => handleClauseDragStart(event, clause.id)}
                onDragOver={(event) => handleClauseDragOver(event, clause.id)}
                onDrop={async (event) => {
                  event.preventDefault()
                  await handleClauseDrop(clause.id, index)
                }}
                onDragEnd={clearClauseDragState}
                className={`group px-4 py-3 flex items-center gap-3 hover:bg-bg transition-colors border-transparent ${isOnline ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${activeClauseId === clause.id ? 'bg-primary/5 border-r-2 border-primary' : ''
                  } ${draggedClauseId === clause.id ? 'opacity-50' : ''} ${showDropBefore ? 'border-t-2 border-t-primary' : ''
                  } ${showDropAfter ? 'border-b-2 border-b-primary' : ''}`}
              >
                <button
                  onClick={() => handleClauseSelect(clause)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span
                      className={`font-serif text-sm tabular-nums shrink-0 ${activeClauseId === clause.id ? 'text-primary/80' : 'text-text-muted'}`}
                    >
                      {index + 1}.
                    </span>
                    <p className={`font-serif text-base truncate ${activeClauseId === clause.id ? 'text-primary' : 'text-text-primary'}`}>
                      {clause.title}
                    </p>
                  </div>
                </button>
                {StatusIcon && <StatusIcon className={`w-3.5 h-3.5 shrink-0 ${statusColor[clause.status as keyof typeof statusColor]}`} />}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => handleDeleteClause(clause.id)}
                    className="p-1 rounded text-text-muted hover:text-conflict hover:bg-conflict/10"
                    title="Delete clause"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Add clause */}
        <div className="border-t border-border p-3">
          {showAddClause ? (
            <div className="space-y-2">
              <input value={newClauseTitle} onChange={e => setNewClauseTitle(e.target.value)} placeholder="Clause title…" className="w-full px-3 py-2 rounded border border-border bg-bg font-sans text-sm focus:outline-none focus:border-primary" />
              <div className="flex gap-2">
                <button onClick={handleAddClause} className="flex-1 bg-primary text-white font-sans text-xs py-1.5 rounded hover:bg-primary-hover">Add</button>
                <button onClick={() => setShowAddClause(false)} className="flex-1 border border-border font-sans text-xs py-1.5 rounded hover:bg-bg text-text-secondary">Cancel</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAddClause(true)} className="w-full flex items-center gap-2 font-sans text-sm text-text-secondary hover:text-primary transition-colors py-1">
              <Plus className="w-4 h-4" /> Add Clause
            </button>
          )}
        </div>
      </div>

      {showVersionHistory && activeClauseId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface border border-border rounded-lg shadow-xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden relative">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-bg">
              <h3 className="font-sans text-sm font-semibold text-text-primary">Version History</h3>
              <button onClick={() => setShowVersionHistory(false)} className="p-1 rounded text-text-secondary hover:bg-border hover:text-text-primary transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto w-full relative bg-surface">
              <VersionHistoryPanel
                contractId={id!}
                clauseId={activeClauseId}
                activeBranch={activeBranch}
                onRestore={handleRestore}
                onPreview={setPreviewVersion}
              />
            </div>
          </div>
        </div>
      )}

      {showInviteModal && (
        <InvitePartyModal contractId={id!} onClose={() => setShowInviteModal(false)} />
      )}
      {showPartiesModal && contract && (
        <ViewPartiesModal parties={contract.parties || []} onClose={() => setShowPartiesModal(false)} />
      )}
      {showClauseAgreements && contract && activeClause && (
        <ClauseAgreementsModal
          clauseTitle={activeClause.title}
          parties={contract.parties || []}
          agreedByPartyIds={activeClause.agreedByPartyIds || []}
          onClose={() => setShowClauseAgreements(false)}
        />
      )}
      {previewVersion && (
        <VersionPreviewModal version={previewVersion} onClose={() => setPreviewVersion(null)} />
      )}
    </div>
  )
}
