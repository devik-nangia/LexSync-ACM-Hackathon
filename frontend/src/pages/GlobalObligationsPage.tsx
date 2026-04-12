import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useUIStore } from '../stores/uiStore'
import { obligationService } from '../services/services'
import { Calendar, Check, AlertTriangle } from 'lucide-react'
import { format } from 'date-fns'
import { useState } from 'react'
import { Link } from 'react-router-dom'

const statusColors: Record<string, string> = {
  upcoming: 'bg-primary/10 text-primary',
  due_soon: 'bg-offline/10 text-offline',
  overdue: 'bg-conflict/10 text-conflict',
  completed: 'bg-resolved/10 text-resolved',
}

export function GlobalObligationsPage() {
  const { addToast } = useUIStore()
  const qc = useQueryClient()
  const [filter, setFilter] = useState<string>('all')

  const { data: obligations = [], isLoading } = useQuery({
    queryKey: ['obligations-global'],
    queryFn: () => obligationService.listAll(),
  })

  const filtered = filter === 'all' ? obligations : obligations.filter((o: any) => o.status === filter)

  async function handleComplete(obl: any) {
    try {
      await obligationService.update(obl.contractId || obl.contract_id, obl.id, { status: 'completed' })
      addToast({ type: 'success', message: 'Marked complete' })
      qc.invalidateQueries({ queryKey: ['obligations-global'] })
    } catch { addToast({ type: 'error', message: 'Failed to update' }) }
  }

  const overdue = obligations.filter((o: any) => o.status === 'overdue').length
  const dueSoon = obligations.filter((o: any) => o.status === 'due_soon').length

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="font-serif text-2xl font-semibold text-text-primary mb-2">All Obligations</h1>
      <p className="font-sans text-text-secondary mb-6">Across all your contracts</p>

      {(overdue > 0 || dueSoon > 0) && (
        <div className="mb-6 flex flex-wrap gap-3">
          {overdue > 0 && <div className="flex items-center gap-2 px-4 py-2.5 bg-conflict/5 border border-conflict/20 rounded-lg"><AlertTriangle className="w-4 h-4 text-conflict" /><span className="font-sans text-sm text-conflict font-medium">{overdue} overdue</span></div>}
          {dueSoon > 0 && <div className="flex items-center gap-2 px-4 py-2.5 bg-offline/5 border border-offline/20 rounded-lg"><Calendar className="w-4 h-4 text-offline" /><span className="font-sans text-sm text-offline font-medium">{dueSoon} due soon</span></div>}
        </div>
      )}

      <div className="flex gap-2 mb-5 flex-wrap">
        {['all', 'upcoming', 'due_soon', 'overdue', 'completed'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`font-sans text-xs px-3 py-1.5 rounded-full border transition-colors capitalize ${filter === s ? 'bg-primary text-white border-primary' : 'bg-surface border-border text-text-secondary hover:border-primary'}`}>
            {s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-border/30 rounded-lg animate-pulse" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg py-16 text-center">
          <Calendar className="w-8 h-8 text-text-muted mx-auto mb-3" />
          <p className="font-sans text-text-secondary">No obligations found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((obl: any) => (
            <div key={obl.id} className="bg-surface border border-border rounded-lg px-5 py-4 flex items-start gap-4">
              <button onClick={() => obl.status !== 'completed' && handleComplete(obl)} className={`w-5 h-5 rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center transition-colors ${obl.status === 'completed' ? 'bg-resolved border-resolved' : 'border-border hover:border-primary'}`}>
                {obl.status === 'completed' && <Check className="w-3 h-3 text-white" />}
              </button>
              <div className="flex-1">
                <p className={`font-sans text-sm font-medium ${obl.status === 'completed' ? 'line-through text-text-muted' : 'text-text-primary'}`}>{obl.description}</p>
                <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                  <span className={`font-sans text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[obl.status] || ''}`}>{obl.status?.replace(/_/g, ' ')}</span>
                  {obl.dueDate && <span className="flex items-center gap-1 font-sans text-xs text-text-muted"><Calendar className="w-3 h-3" />{format(new Date(obl.dueDate), 'MMM d, yyyy')}</span>}
                  {obl.contract && <Link to={`/contracts/${obl.contract.id}`} className="font-sans text-xs text-primary hover:underline">· {obl.contract.title}</Link>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
