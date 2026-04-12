import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2, Sparkles, Check, ChevronDown, ChevronUp, XCircle } from 'lucide-react'
import { diffWords } from 'diff'
import { mergeRequestService, aiService, contractService } from '../../services/services'
import { useUIStore } from '../../stores/uiStore'
import { useConflictStore } from '../../stores/conflictStore'
import { ClauseEditor } from '../../components/clause/ClauseEditor'
import { useAuthStore } from '../../stores/authStore'

export function MergeRequestDetailPage() {
  const { id, mrId } = useParams<{ id: string; mrId: string }>()
  const { user } = useAuthStore()
  const { addToast } = useUIStore()
  const { resolveConflict } = useConflictStore()
  const qc = useQueryClient()
  const [expandedConflict, setExpandedConflict] = useState<string | null>(null)
  const [loadingAI, setLoadingAI] = useState<string | null>(null)
  const [resolutions, setResolutions] = useState<Record<string, { type: string; content: string }>>({})

  const { data: mr, isLoading } = useQuery({
    queryKey: ['merge-request', id, mrId],
    queryFn: () => mergeRequestService.get(id!, mrId!),
  })
  const { data: contract } = useQuery({
    queryKey: ['contract', id],
    queryFn: () => contractService.get(id!),
    enabled: !!id,
  })

  function renderInlineDiff(
    contentA: string | undefined,
    contentB: string | undefined,
  ) {
    if (!contentA || !contentB) return null

    const cleanHTML = (html: string) =>
      html
        .replace(/<p[^>]*>/gi, ' ')
        .replace(/<\/p>/gi, ' ')
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim()

    const normalize = (text: string) =>
      text
        .replace(/Rs\.?\s*/g, 'Rs. ')
        .replace(/\/[-=]/g, '/- ')
        .replace(/\s+/g, ' ')
        .trim()

    const textA = normalize(cleanHTML(contentA)) // source (from branch)
    const textB = normalize(cleanHTML(contentB)) // target (to branch)

    // Similarity check: if texts are very different, word-diff produces noise.
    // Use a simple token overlap ratio to decide.
    const wordsA = new Set(textA.toLowerCase().split(/\s+/))
    const wordsB = new Set(textB.toLowerCase().split(/\s+/))
    const intersection = [...wordsA].filter(w => wordsB.has(w)).length
    const similarity = intersection / Math.max(wordsA.size, wordsB.size)

    // If similarity < 40%, the versions are too different for word-diff to be meaningful.
    // Show as full replacement: B struck out, A added.
    if (similarity < 0.4) {
      return (
        <div className="leading-relaxed space-y-2">
          <div>
            <span className="whitespace-pre-wrap bg-red-100 text-red-800 line-through">
              {textB}
            </span>
          </div>
          <div>
            <span className="whitespace-pre-wrap bg-green-100 text-green-800">
              {textA}
            </span>
          </div>
        </div>
      )
    }

    // Texts are similar enough — do a proper word-level diff.
    // diffWords(old, new): old = B (target), new = A (source)
    // removed = leaving B, added = coming from A
    const paragraphsA = textA.split(/(?<=\.) (?=[A-Z])/)
    const paragraphsB = textB.split(/(?<=\.) (?=[A-Z])/)

    if (paragraphsA.length !== paragraphsB.length) {
      // Flat word diff across full text
      const changes = diffWords(textB, textA)
      return (
        <div className="leading-relaxed">
          {changes.map((part: any, idx: number) => {
            if (part.added) {
              return (
                <span key={idx} className="whitespace-pre-wrap bg-green-100 text-green-800">
                  {part.value}
                </span>
              )
            }
            if (part.removed) {
              return (
                <span key={idx} className="whitespace-pre-wrap bg-red-100 text-red-800 line-through">
                  {part.value}
                </span>
              )
            }
            return <span key={idx} className="whitespace-pre-wrap">{part.value}</span>
          })}
        </div>
      )
    }

    // Same paragraph count: paragraph-aligned word diff
    const elements: any[] = []
    for (let i = 0; i < paragraphsA.length; i++) {
      const changes = diffWords(paragraphsB[i] || '', paragraphsA[i] || '')
      elements.push(
        <div key={i} className="min-h-[1.5em]">
          {changes.map((part: any, idx: number) => {
            if (part.added) return <span key={idx} className="whitespace-pre-wrap bg-green-100 text-green-800">{part.value}</span>
            if (part.removed) return <span key={idx} className="whitespace-pre-wrap bg-red-100 text-red-800 line-through">{part.value}</span>
            return <span key={idx} className="whitespace-pre-wrap">{part.value}</span>
          })}
        </div>
      )
    }
    return <div className="space-y-2">{elements}</div>
  }

  function handleSelectResolution(conflict: any, type: string) {
    let content = ''
    if (type === 'accept_a') content = conflict.versionA?.content
    else if (type === 'accept_b') content = conflict.versionB?.content
    else if (type === 'custom') {
      content = conflict.versionA?.content || '<p></p>'
    }
    setResolutions(r => ({ ...r, [conflict.id]: { type, content } }))
  }

  async function handleGetAISuggestion(conflictId: string) {
    setLoadingAI(conflictId)
    try {
      await aiService.conflictSuggestion(conflictId)
      addToast({ type: 'success', message: 'AI suggestion ready' })
      qc.invalidateQueries({ queryKey: ['merge-request', id, mrId] })
    } catch {
      addToast({ type: 'error', message: 'AI suggestion failed' })
    } finally { setLoadingAI(null) }
  }

  async function handleResolve(conflictId: string) {
    const res = resolutions[conflictId]
    if (!res) return
    try {
      await mergeRequestService.resolveConflict(id!, mrId!, conflictId, {
        resolution_type: res.type as any,
        resolution_content: res.content,
      })
      resolveConflict(conflictId)
      addToast({ type: 'success', message: 'Conflict resolved' })
      qc.invalidateQueries({ queryKey: ['merge-request', id, mrId] })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to resolve' })
    }
  }

  async function handleApproveMR() {
    try {
      await mergeRequestService.updateStatus(id!, mrId!, 'merged')
      addToast({ type: 'success', message: 'Merge request merged' })
      qc.invalidateQueries({ queryKey: ['merge-request', id, mrId] })
      qc.invalidateQueries({ queryKey: ['merge-requests', id] })
      qc.invalidateQueries({ queryKey: ['contract', id] })
      qc.invalidateQueries({ queryKey: ['contracts'] })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to merge' })
    }
  }

  async function handleRejectMR() {
    try {
      await mergeRequestService.updateStatus(id!, mrId!, 'rejected')
      addToast({ type: 'success', message: 'Merge request rejected' })
      qc.invalidateQueries({ queryKey: ['merge-request', id, mrId] })
      qc.invalidateQueries({ queryKey: ['merge-requests', id] })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to reject' })
    }
  }

  if (isLoading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-6 h-6 animate-spin text-text-muted" /></div>
  if (!mr) return <div className="px-4 py-6 sm:px-8"><p className="font-sans text-text-secondary">Merge request not found.</p></div>

  const conflicts = mr.conflicts || []
  const openConflicts = conflicts.filter((c: any) => c.status === 'open')
  const myParty = contract?.parties?.find((p: any) => p.userId === user?.id || p.user_id === user?.id)
  const isModerator = myParty?.roleInContract === 'moderator' || myParty?.role_in_contract === 'moderator'
  const canModerateMr = isModerator && ['open', 'under_review'].includes(mr.status)

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Link to={`/contracts/${id}/merge-requests`} className="mt-1 flex shrink-0 items-center gap-1.5 font-sans text-sm text-text-secondary hover:text-text-primary"><ArrowLeft className="w-4 h-4" /></Link>
          <div className="min-w-0">
            <h1 className="font-serif text-xl font-semibold text-text-primary sm:text-2xl">{mr.title}</h1>
            <p className="mt-0.5 font-sans text-sm text-text-secondary">
              {mr.fromBranch} → {mr.toBranch} · <span className="capitalize">{mr.status?.replace(/_/g, ' ')}</span>
            </p>
          </div>
        </div>
        {canModerateMr && (
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto sm:justify-end">
            <button onClick={handleRejectMR} className="flex items-center gap-2 border border-conflict/30 text-conflict font-sans text-sm font-medium px-4 py-2 rounded hover:bg-conflict/5">
              <XCircle className="w-4 h-4" /> Reject
            </button>
            {openConflicts.length === 0 && mr.status === 'open' && (
              <button onClick={handleApproveMR} className="flex items-center gap-2 bg-resolved text-white font-sans text-sm font-medium px-4 py-2 rounded hover:opacity-90">
                <Check className="w-4 h-4" /> Approve & Merge
              </button>
            )}
          </div>
        )}
      </div>

      {conflicts.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg py-12 text-center">
          <Check className="w-8 h-8 text-resolved mx-auto mb-3" />
          <p className="font-sans text-text-primary font-medium">No conflicts detected</p>
          <p className="font-sans text-sm text-text-muted mt-1">All branch changes are compatible and can be merged directly.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="font-sans text-sm text-text-secondary">{openConflicts.length} of {conflicts.length} conflicts unresolved</p>
          {conflicts.map((conflict: any) => (
            <div key={conflict.id} className={`bg-surface border rounded-lg overflow-hidden ${conflict.status === 'resolved' ? 'border-resolved/30' : 'border-conflict/30'}`}>
              <button
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-bg transition-colors"
                onClick={() => setExpandedConflict(expandedConflict === conflict.id ? null : conflict.id)}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${conflict.status === 'resolved' ? 'bg-resolved' : 'bg-conflict'}`} />
                  <p className="font-sans text-sm font-semibold text-text-primary">{conflict.clause?.title}</p>
                  <span className={`font-sans text-xs px-2 py-0.5 rounded-full ${conflict.status === 'resolved' ? 'bg-resolved/10 text-resolved' : 'bg-conflict/10 text-conflict'}`}>
                    {conflict.status}
                  </span>
                </div>
                {expandedConflict === conflict.id ? <ChevronUp className="w-4 h-4 text-text-muted" /> : <ChevronDown className="w-4 h-4 text-text-muted" />}
              </button>

              {expandedConflict === conflict.id && (
                <div className="px-5 pb-5 border-t border-border space-y-4">
                  {/* Side-by-side */}
                  <div className="grid grid-cols-1 gap-4 pt-4 md:grid-cols-2">
                    {[
                      { label: `Version A (${mr.fromBranch})`, v: conflict.versionA },
                      { label: `Version B (${mr.toBranch})`, v: conflict.versionB },
                    ].map(({ label, v }) => (
                      <div key={label} className="border border-border rounded-lg overflow-hidden">
                        <div className="px-3 py-2 bg-bg border-b border-border">
                          <p className="font-sans text-xs font-semibold text-text-secondary">{label}</p>
                          <p className="font-sans text-xs text-text-muted">{v?.author?.fullName} · {v?.intentTag}</p>
                        </div>
                        <div className="p-3 tiptap-content text-sm" dangerouslySetInnerHTML={{ __html: v?.content || '' }} />
                      </div>
                    ))}
                  </div>

                  {/* Inline Diff */}
                  <div className="border border-border rounded-lg bg-surface p-4">
                    <p className="font-sans text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">Inline Diff</p>
                    <div className="tiptap-content text-sm leading-relaxed">
                      {renderInlineDiff(
                        conflict.versionA?.content,
                        conflict.versionB?.content
                      )}
                    </div>
                  </div>

                  {conflict.status === 'open' && (
                    <>
                      {/* AI Suggestion */}
                      <button onClick={() => handleGetAISuggestion(conflict.id)} disabled={loadingAI === conflict.id} className="flex items-center gap-2 text-primary border border-primary/30 font-sans text-xs font-medium px-3 py-2 rounded hover:bg-primary/5 transition-colors">
                        {loadingAI === conflict.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                        Get AI Suggestion
                      </button>

                      {conflict.aiSuggestion && (
                        <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg">
                          <p className="font-sans text-xs font-semibold text-primary mb-2">AI Suggested Compromise</p>
                          <div className="tiptap-content text-sm" dangerouslySetInnerHTML={{ __html: (() => { try { return JSON.parse(conflict.aiSuggestion).suggested_clause } catch { return conflict.aiSuggestion } })() }} />
                        </div>
                      )}

                      {/* Resolution options */}
                      <div className="space-y-3 mt-4">
                        <p className="font-sans text-xs font-semibold text-text-secondary">Choose Resolution</p>
                        {[
                          { type: 'accept_a', label: `Accept ${mr.fromBranch} version` },
                          { type: 'accept_b', label: `Accept ${mr.toBranch} version` },
                          { type: 'custom', label: 'Custom manual merge' },
                        ].map(opt => (
                          <div key={opt.type}>
                            <label className="flex items-center gap-3 p-3 border border-border rounded-lg cursor-pointer hover:bg-bg has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                              <input
                                type="radio"
                                name={`resolution-${conflict.id}`}
                                value={opt.type}
                                checked={resolutions[conflict.id]?.type === opt.type}
                                onChange={() => handleSelectResolution(conflict, opt.type)}
                                className="accent-primary"
                              />
                              <span className="font-sans text-sm text-text-primary">{opt.label}</span>
                            </label>
                            {resolutions[conflict.id]?.type === 'custom' && opt.type === 'custom' && (
                              <div className="mt-3 ml-2 border-l-2 border-border pl-4">
                                <ClauseEditor
                                  content={resolutions[conflict.id].content}
                                  onChange={html => setResolutions(r => ({ ...r, [conflict.id]: { ...r[conflict.id], content: html } }))}
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={() => handleResolve(conflict.id)}
                        disabled={!resolutions[conflict.id]}
                        className="bg-primary text-white font-sans text-sm font-medium px-4 py-2 rounded disabled:opacity-50 hover:bg-primary-hover transition-colors"
                      >
                        Apply Resolution
                      </button>
                    </>
                  )}
                  {conflict.status === 'resolved' && (
                    <div className="flex items-center gap-2 text-resolved">
                      <Check className="w-4 h-4" />
                      <p className="font-sans text-sm">Resolved using: {conflict.resolution_type || conflict.resolutionType}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
