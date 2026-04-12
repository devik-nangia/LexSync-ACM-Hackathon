import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Plus, FileText, Users, Clock, Trash2, Archive, ArchiveRestore } from 'lucide-react'
import { contractService } from '../../services/services'
import { format } from 'date-fns'
import { useUIStore } from '../../stores/uiStore'

export function ContractsPage() {
  const qc = useQueryClient()
  const { addToast } = useUIStore()
  const [showArchived, setShowArchived] = useState(false)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['contracts'],
    queryFn: () => contractService.list(),
  })

  const contracts = data?.data || []
  const activeContracts = contracts.filter((c: any) => c.status !== 'archived')
  const archivedContracts = contracts.filter((c: any) => c.status === 'archived')
  const displayContracts = showArchived ? archivedContracts : activeContracts

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.preventDefault()
    e.stopPropagation()
    if (!window.confirm("Are you sure you want to permanently delete this contract?")) return
    try {
      await contractService.delete(id)
      addToast({ type: 'success', message: 'Contract deleted' })
      qc.invalidateQueries({ queryKey: ['contracts'] })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to delete contract' })
    }
  }

  async function handleArchive(e: React.MouseEvent, id: string) {
    e.preventDefault()
    e.stopPropagation()
    try {
      await contractService.archive(id)
      addToast({ type: 'success', message: 'Contract archived' })
      qc.invalidateQueries({ queryKey: ['contracts'] })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to archive contract' })
    }
  }

  async function handleRevive(e: React.MouseEvent, id: string) {
    e.preventDefault()
    e.stopPropagation()
    try {
      await contractService.unarchive(id)
      addToast({ type: 'success', message: 'Contract restored' })
      qc.invalidateQueries({ queryKey: ['contracts'] })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to restore contract' })
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-text-primary">Contracts</h1>
          <p className="font-sans text-sm text-text-secondary mt-1">{displayContracts.length} {showArchived ? 'archived' : 'active'}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <button 
            onClick={() => setShowArchived(!showArchived)}
            className="text-left font-sans text-sm font-medium text-text-secondary transition-colors hover:text-text-primary sm:text-right"
          >
            {showArchived ? 'Hide Archived' : 'Show Archived Contracts'}
          </button>
          <Link to="/contracts/new" className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 font-sans text-sm font-medium text-white transition-colors hover:bg-primary-hover">
            <Plus className="w-4 h-4" /> New Contract
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 bg-border/30 rounded-lg animate-pulse" />)}
        </div>
      ) : isError ? (
        <div className="bg-surface border border-border rounded-lg py-16 text-center">
          <FileText className="w-10 h-10 text-text-muted mx-auto mb-4" />
          <h2 className="font-serif text-lg font-medium text-text-primary mb-2">Could not load contracts</h2>
          <p className="font-sans text-text-secondary mb-2">Your API request failed, so the list may look empty.</p>
          <p className="font-mono text-xs text-text-muted break-all px-6">{String((error as any)?.message || error)}</p>
        </div>
      ) : displayContracts.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg py-20 text-center">
          <FileText className="w-10 h-10 text-text-muted mx-auto mb-4" />
          <h2 className="font-serif text-lg font-medium text-text-primary mb-2">No {showArchived ? 'archived ' : ''}contracts yet</h2>
          <p className="font-sans text-text-secondary mb-6">{showArchived ? 'You have no archived contracts.' : 'Create your first contract to start negotiating.'}</p>
          {!showArchived && (
            <Link to="/contracts/new" className="inline-flex items-center gap-2 bg-primary text-white font-sans text-sm font-medium px-4 py-2.5 rounded hover:bg-primary-hover transition-colors">
              <Plus className="w-4 h-4" /> New Contract
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-lg shadow-sm divide-y divide-border">
          {displayContracts.map((c: any) => (
            <Link key={c.id} to={`/contracts/${c.id}`} className="group flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-bg sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
              <div className="flex min-w-0 flex-1 items-start gap-4">
                <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                  <FileText className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-sans text-sm font-semibold text-text-primary group-hover:text-primary transition-colors">{c.title}</p>
                  {c.description && <p className="font-sans text-xs text-text-secondary mt-0.5 line-clamp-1">{c.description}</p>}
                  <div className="flex items-center gap-4 mt-1.5">
                    <span className="flex items-center gap-1 font-sans text-xs text-text-muted">
                      <Users className="w-3 h-3" /> {c.parties?.length || 1} {c.parties?.length === 1 ? 'party' : 'parties'}
                    </span>
                    <span className="flex items-center gap-1 font-sans text-xs text-text-muted">
                      <Clock className="w-3 h-3" /> {format(new Date(c.updatedAt || c.updated_at || Date.now()), 'MMM d, yyyy')}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3 self-end sm:self-auto">
                <StatusBadge status={c.status} />
                {c.status === 'archived' ? (
                  <>
                    <button
                      onClick={(e) => handleRevive(e, c.id)}
                      className="p-1.5 text-text-muted hover:text-resolved hover:bg-resolved/10 rounded transition-colors z-10"
                      title="Restore Contract"
                    >
                      <ArchiveRestore className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(e, c.id)}
                      className="p-1.5 text-text-muted hover:text-conflict hover:bg-conflict/10 rounded transition-colors z-10"
                      title="Permanently Delete Contract"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={(e) => handleArchive(e, c.id)}
                    className="p-1.5 text-text-muted hover:text-primary hover:bg-primary/10 rounded transition-colors z-10"
                    title="Archive Contract"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    draft: 'bg-border text-text-secondary',
    in_negotiation: 'bg-offline/10 text-offline',
    pending_signature: 'bg-primary/10 text-primary',
    signed: 'bg-resolved/10 text-resolved',
    archived: 'bg-border text-text-muted',
  }
  return (
    <span className={`font-sans text-xs font-medium px-2.5 py-1 rounded-full ${map[status] || 'bg-border text-text-secondary'} capitalize`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}
