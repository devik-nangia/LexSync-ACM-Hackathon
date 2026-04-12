import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Calendar, Loader2, Sparkles } from 'lucide-react'
import { obligationService, aiService } from '../../services/services'
import { useUIStore } from '../../stores/uiStore'
import { format } from 'date-fns'
import { useState } from 'react'

export function ObligationsContractPage() {
  const { id } = useParams<{ id: string }>()
  const { addToast } = useUIStore()
  const qc = useQueryClient()
  const [extracting, setExtracting] = useState(false)

  const { data: obligations = [], isLoading } = useQuery({
    queryKey: ['obligations', id],
    queryFn: () => obligationService.listForContract(id!),
  })

  async function handleExtract() {
    setExtracting(true)
    try {
      await aiService.extractObligations(id!)
      addToast({ type: 'success', message: 'Obligations extracted from contract text' })
      qc.invalidateQueries({ queryKey: ['obligations', id] })
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Extraction failed' })
    } finally { setExtracting(false) }
  }

  async function handleComplete(oblId: string) {
    try {
      await obligationService.update(id!, oblId, { status: 'completed' })
      addToast({ type: 'success', message: 'Obligation marked complete' })
      qc.invalidateQueries({ queryKey: ['obligations', id] })
    } catch {
      addToast({ type: 'error', message: 'Failed to update obligation' })
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to={`/contracts/${id}`} className="flex items-center gap-1.5 font-sans text-sm text-text-secondary hover:text-text-primary"><ArrowLeft className="w-4 h-4" /></Link>
          <h1 className="font-serif text-2xl font-semibold text-text-primary">Obligations</h1>
        </div>
        {obligations.length === 0 && !isLoading && (
          <button onClick={handleExtract} disabled={extracting} className="flex items-center gap-2 bg-primary text-white font-sans text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-primary-hover disabled:opacity-60 transition-colors shadow-sm">
            {extracting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Extract with AI
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="border border-border rounded-lg bg-surface divide-y divide-border">
          {[1,2,3].map(i => <div key={i} className="h-16 bg-border/20 animate-pulse" />)}
        </div>
      ) : obligations.length === 0 ? (
        <div className="border border-border border-dashed bg-surface/50 rounded-xl py-20 text-center">
          <div className="w-12 h-12 bg-white border border-border shadow-sm rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-5 h-5 text-text-muted" />
          </div>
          <p className="font-sans text-text-primary font-medium mb-1">No obligations tracked</p>
          <p className="font-sans text-sm text-text-secondary mb-5">Keep track of key dates, payments, and responsibilities.</p>
          <button onClick={handleExtract} disabled={extracting} className="inline-flex items-center gap-2 bg-surface border border-border text-text-primary shadow-sm font-sans text-sm font-medium px-4 py-2 rounded-lg hover:bg-bg disabled:opacity-60 transition-colors">
            {extracting ? <Loader2 className="w-4 h-4 animate-spin text-text-muted" /> : <Sparkles className="w-4 h-4 text-text-muted" />}
            Auto-extract from contract
          </button>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-lg shadow-sm overflow-hidden">
          <ul className="divide-y divide-border">
            {obligations.map((obl: any) => (
              <li key={obl.id} className="flex items-start gap-4 px-5 py-4 hover:bg-bg/50 transition-colors group">
                <button
                  onClick={() => obl.status !== 'completed' && handleComplete(obl.id)}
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
                    {obl.responsibleParty && (
                      <span className="text-text-secondary truncate max-w-[200px]">
                        Assignee: <span className="font-medium text-text-primary">{obl.responsibleParty.fullName}</span>
                      </span>
                    )}
                    {obl.clause && (
                      <span className="text-text-secondary truncate max-w-[250px]">
                        Ref: <span className="font-medium text-text-primary">{obl.clause.title}</span>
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
