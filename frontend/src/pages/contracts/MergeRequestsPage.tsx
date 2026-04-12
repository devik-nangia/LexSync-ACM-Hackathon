import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Plus, Loader2, GitMerge } from 'lucide-react'
import { format } from 'date-fns'
import { contractService, mergeRequestService } from '../../services/services'
import { useAuthStore } from '../../stores/authStore'
import { useUIStore } from '../../stores/uiStore'

export function MergeRequestsPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuthStore()
  const { addToast } = useUIStore()
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', from_branch: '', to_branch: '', clause_id: '' })
  const [submitting, setSubmitting] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'rejected' | 'resolved'>('all')

  const { data: contract } = useQuery({
    queryKey: ['contract', id],
    queryFn: () => contractService.get(id!),
  })
  const { data: mrs = [], isLoading } = useQuery({
    queryKey: ['merge-requests', id],
    queryFn: () => mergeRequestService.list(id!),
  })

  const branches =
    contract?.availableBranches ||
    [...new Set((contract?.parties || []).map((p: any) => p.branchName || p.branch_name).filter(Boolean))]
  const myParty = contract?.parties?.find((p: any) => p.userId === user?.id || p.user_id === user?.id)

  async function handleSubmit() {
    if (!form.title || !form.from_branch || !form.to_branch) return
    setSubmitting(true)
    try {
      await mergeRequestService.create(id!, form)
      addToast({ type: 'success', message: 'Merge request submitted' })
      qc.invalidateQueries({ queryKey: ['merge-requests', id] })
      setShowForm(false)
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to submit' })
    } finally {
      setSubmitting(false)
    }
  }

  const statusColors: Record<string, string> = {
    open: 'bg-offline/10 text-offline',
    under_review: 'bg-primary/10 text-primary',
    approved: 'bg-resolved/10 text-resolved',
    rejected: 'bg-conflict/10 text-conflict',
    merged: 'bg-resolved/10 text-resolved',
  }

  const filteredMrs = mrs.filter((mr: any) => {
    if (statusFilter === 'all') return true
    if (statusFilter === 'open') return ['open', 'under_review'].includes(mr.status)
    if (statusFilter === 'rejected') return mr.status === 'rejected'
    if (statusFilter === 'resolved') return ['approved', 'merged'].includes(mr.status)
    return true
  })

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link to={`/contracts/${id}`} className="flex shrink-0 items-center gap-1.5 font-sans text-sm text-text-secondary hover:text-text-primary"><ArrowLeft className="w-4 h-4" /></Link>
          <h1 className="min-w-0 font-serif text-xl font-semibold text-text-primary sm:text-2xl">Merge Requests</h1>
        </div>
        <button type="button" onClick={() => setShowForm(true)} className="inline-flex items-center justify-center gap-2 self-start rounded bg-primary px-4 py-2.5 font-sans text-sm font-medium text-white hover:bg-primary-hover sm:self-auto"><Plus className="w-4 h-4" /> New Request</button>
      </div>

      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {[
          { value: 'all', label: 'All' },
          { value: 'open', label: 'Open' },
          { value: 'rejected', label: 'Rejected' },
          { value: 'resolved', label: 'Resolved' },
        ].map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setStatusFilter(filter.value as typeof statusFilter)}
            className={`px-3 py-1.5 rounded-full border font-sans text-xs font-medium transition-colors ${
              statusFilter === filter.value
                ? 'bg-primary text-white border-primary'
                : 'bg-surface text-text-secondary border-border hover:bg-bg hover:text-text-primary'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="bg-surface border border-border rounded-lg p-5 mb-6 space-y-4">
          <h2 className="font-sans text-sm font-semibold text-text-primary">Submit Merge Request</h2>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Request title..." className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm focus:outline-none focus:border-primary" />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-sans text-xs text-text-secondary mb-1.5">From Branch</label>
              <select value={form.from_branch} onChange={(e) => setForm({ ...form, from_branch: e.target.value })} className="w-full px-3 py-2 rounded border border-border bg-bg font-sans text-sm focus:outline-none focus:border-primary">
                <option value="">Select...</option>
                {branches.map((b: any) => <option key={b} value={b}>{b}</option>)}
              </select>
              {myParty && !form.from_branch && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, from_branch: myParty.branchName || myParty.branch_name || '' })}
                  className="mt-2 font-sans text-xs text-primary hover:underline"
                >
                  Use my branch
                </button>
              )}
            </div>
            <div>
              <label className="block font-sans text-xs text-text-secondary mb-1.5">To Branch</label>
              <select value={form.to_branch} onChange={(e) => setForm({ ...form, to_branch: e.target.value })} className="w-full px-3 py-2 rounded border border-border bg-bg font-sans text-sm focus:outline-none focus:border-primary">
                <option value="">Select...</option>
                {branches.map((b: any) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block font-sans text-xs text-text-secondary mb-1.5">Specific Clause (Optional)</label>
              <select value={form.clause_id} onChange={(e) => setForm({ ...form, clause_id: e.target.value })} className="w-full px-3 py-2 rounded border border-border bg-bg font-sans text-sm focus:outline-none focus:border-primary">
                <option value="">Entire Contract (All Clauses)</option>
                {contract?.clauses?.map((c: any) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={handleSubmit} disabled={submitting} className="flex items-center gap-2 bg-primary text-white font-sans text-sm font-medium px-4 py-2 rounded disabled:opacity-60">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />} Submit
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-border font-sans text-sm text-text-secondary rounded hover:bg-bg">Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-20 bg-border/30 rounded-lg animate-pulse" />)}</div>
      ) : filteredMrs.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg py-16 text-center">
          <GitMerge className="w-8 h-8 text-text-muted mx-auto mb-3" />
          <p className="font-sans text-text-secondary">
            {mrs.length === 0 ? 'No merge requests yet.' : `No ${statusFilter} merge requests found.`}
          </p>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-lg divide-y divide-border">
          {filteredMrs.map((mr: any) => (
            <Link key={mr.id} to={`/contracts/${id}/merge-requests/${mr.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-bg transition-colors">
              <div>
                <p className="font-sans text-sm font-semibold text-text-primary">{mr.title}</p>
                <p className="font-sans text-xs text-text-muted mt-0.5">
                  {mr.from_branch || mr.fromBranch}{' -> '}{mr.to_branch || mr.toBranch}{' · '}{format(new Date(mr.created_at || mr.createdAt), 'MMM d, yyyy')}
                </p>
              </div>
              <span className={`font-sans text-xs font-medium px-2.5 py-1 rounded-full capitalize ${statusColors[mr.status] || 'bg-border text-text-secondary'}`}>
                {mr.status?.replace(/_/g, ' ')}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
