import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useUIStore } from '../stores/uiStore'
import { obligationService } from '../services/services'
import { Calendar, Check, AlertTriangle } from 'lucide-react'
import { format } from 'date-fns'
import { useState } from 'react'
import { Link } from 'react-router-dom'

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
        <div className="border border-border rounded-lg bg-surface divide-y divide-border">
          {[1,2,3].map(i => <div key={i} className="h-16 bg-border/20 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-border border-dashed bg-surface/50 rounded-xl py-20 text-center">
          <div className="w-12 h-12 bg-white border border-border shadow-sm rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-5 h-5 text-text-muted" />
          </div>
          <p className="font-sans text-text-primary font-medium mb-1">No obligations found</p>
          <p className="font-sans text-sm text-text-secondary">
            {filter === 'all' ? 'You have no obligations tracked right now.' : `No obligations tracking for the "${filter.replace(/_/g, ' ')}" status.`}
          </p>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-lg shadow-sm overflow-hidden">
          <ul className="divide-y divide-border">
            {filtered.map((obl: any) => (
              <li key={obl.id} className="flex items-start gap-4 px-5 py-4 hover:bg-bg/50 transition-colors group">
                <button
                  onClick={() => obl.status !== 'completed' && handleComplete(obl)}
                  disabled={obl.status === 'completed'}
                  aria-label={obl.status === 'completed' ? "Completed" : "Mark as complete"}
                  className={`mt-0.5 w-5 h-5 shrink-0 rounded-[4px] border flex items-center justify-center transition-all ${
                    obl.status === 'completed'
                      ? 'bg-primary border-primary text-white'
                      : 'bg-white border-border text-transparent group-hover:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`font-sans text-sm leading-relaxed ${obl.status === 'completed' ? 'text-text-muted' : 'text-text-primary font-medium'}`}>
                    {obl.description}
                  </p>
                  <div className="flex items-center gap-x-4 gap-y-2 mt-2 flex-wrap text-xs">
                    {obl.dueDate && (
                      <span className={`flex items-center gap-1.5 ${obl.status === 'completed' ? 'text-text-muted' : 'text-text-secondary'}`}>
                        <Calendar className="w-3.5 h-3.5 text-text-muted" />
                        {format(new Date(obl.dueDate), 'MMM d, yyyy')}
                      </span>
                    )}
                    {obl.contract && (
                      <span className="text-text-secondary truncate max-w-[300px]">
                        Ref: <Link to={`/contracts/${obl.contract.id}`} className="font-medium text-text-primary hover:underline">{obl.contract.title}</Link>
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
