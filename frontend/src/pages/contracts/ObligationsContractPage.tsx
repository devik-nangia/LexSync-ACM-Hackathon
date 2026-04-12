import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Calendar, Plus, Loader2, Sparkles } from 'lucide-react'
import { obligationService, aiService } from '../../services/services'
import { useUIStore } from '../../stores/uiStore'
import { format } from 'date-fns'
import { useState } from 'react'

const statusColors: Record<string, string> = {
  upcoming: 'bg-primary/10 text-primary',
  due_soon: 'bg-offline/10 text-offline',
  overdue: 'bg-conflict/10 text-conflict',
  completed: 'bg-resolved/10 text-resolved',
}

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
        <button onClick={handleExtract} disabled={extracting} className="flex items-center gap-2 bg-primary text-white font-sans text-sm font-medium px-4 py-2.5 rounded hover:bg-primary-hover disabled:opacity-60 transition-colors">
          {extracting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Extract with AI
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-border/30 rounded-lg animate-pulse" />)}</div>
      ) : obligations.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg py-16 text-center">
          <Calendar className="w-8 h-8 text-text-muted mx-auto mb-3" />
          <p className="font-sans text-text-primary font-medium mb-1">No obligations yet</p>
          <p className="font-sans text-sm text-text-muted mb-4">Use AI to extract obligations from your contract text.</p>
          <button onClick={handleExtract} disabled={extracting} className="inline-flex items-center gap-2 bg-primary text-white font-sans text-sm font-medium px-4 py-2 rounded hover:bg-primary-hover disabled:opacity-60">
            <Sparkles className="w-4 h-4" /> Extract Obligations
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {obligations.map((obl: any) => (
            <div key={obl.id} className="bg-surface border border-border rounded-lg px-5 py-4 flex items-start gap-4">
              <button onClick={() => obl.status !== 'completed' && handleComplete(obl.id)} className={`w-5 h-5 rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center transition-colors ${obl.status === 'completed' ? 'bg-resolved border-resolved' : 'border-border hover:border-primary'}`}>
                {obl.status === 'completed' && <Check className="w-3 h-3 text-white" />}
              </button>
              <div className="flex-1">
                <p className={`font-sans text-sm font-medium ${obl.status === 'completed' ? 'line-through text-text-muted' : 'text-text-primary'}`}>{obl.description}</p>
                <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                  <span className={`font-sans text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[obl.status] || 'bg-border text-text-secondary'}`}>{obl.status?.replace(/_/g, ' ')}</span>
                  {obl.dueDate && <span className="flex items-center gap-1 font-sans text-xs text-text-muted"><Calendar className="w-3 h-3" />{format(new Date(obl.dueDate), 'MMM d, yyyy')}</span>}
                  {obl.responsibleParty && <span className="font-sans text-xs text-text-muted">· {obl.responsibleParty.fullName}</span>}
                  {obl.clause && <span className="font-sans text-xs text-text-muted">· {obl.clause.title}</span>}
                  {!obl.isManual && <span className="font-sans text-2xs px-1.5 py-0.5 bg-primary/10 text-primary rounded">AI extracted</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
