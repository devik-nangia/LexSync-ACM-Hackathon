import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Shield, CheckCircle, XCircle, Loader2, Filter } from 'lucide-react'
import { auditService } from '../../services/services'
import { format } from 'date-fns'

const EVENT_TYPE_COLORS: Record<string, string> = {
  clause_edit: 'bg-primary/10 text-primary',
  clause_agree: 'bg-resolved/10 text-resolved',
  conflict_open: 'bg-conflict/10 text-conflict',
  conflict_resolve: 'bg-resolved/10 text-resolved',
  merge_submit: 'bg-offline/10 text-offline',
  merge_approve: 'bg-resolved/10 text-resolved',
  merge_reject: 'bg-conflict/10 text-conflict',
  contract_sign: 'bg-resolved/10 text-resolved',
  party_invite: 'bg-primary/10 text-primary',
  party_join: 'bg-primary/10 text-primary',
  version_restore: 'bg-offline/10 text-offline',
  export: 'bg-border text-text-secondary',
}

export function AuditPage() {
  const { id } = useParams<{ id: string }>()
  const [isVerifying, setIsVerifying] = useState(false)
  const [verifyResult, setVerifyResult] = useState<any>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['audit', id],
    queryFn: () => auditService.getTrail(id!),
  })

  const events = data?.data || []

  async function handleVerify() {
    setIsVerifying(true)
    try {
      const result = await auditService.verify(id!)
      setVerifyResult(result)
    } catch { setVerifyResult({ valid: false, message: 'Verification failed' }) }
    finally { setIsVerifying(false) }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to={`/contracts/${id}`} className="flex items-center gap-1.5 font-sans text-sm text-text-secondary hover:text-text-primary"><ArrowLeft className="w-4 h-4" /></Link>
          <h1 className="font-serif text-2xl font-semibold text-text-primary">Audit Trail</h1>
        </div>
        <button onClick={handleVerify} disabled={isVerifying} className="flex items-center gap-2 border border-border font-sans text-sm font-medium px-4 py-2 rounded hover:bg-bg text-text-primary disabled:opacity-60 transition-colors">
          {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
          Verify Integrity
        </button>
      </div>

      {verifyResult && (
        <div className={`flex items-start gap-3 p-4 rounded-lg border mb-6 ${verifyResult.valid ? 'bg-resolved/5 border-resolved/30 text-resolved' : 'bg-conflict/5 border-conflict/30 text-conflict'}`}>
          {verifyResult.valid ? <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" /> : <XCircle className="w-5 h-5 shrink-0 mt-0.5" />}
          <div>
            <p className="font-sans text-sm font-semibold">{verifyResult.valid ? 'Audit chain verified' : 'Integrity failure detected'}</p>
            <p className="font-sans text-xs mt-0.5">{verifyResult.message}</p>
            {verifyResult.total_events && (
              <p className="font-sans text-xs mt-1">{verifyResult.verified}/{verifyResult.total_events} records verified</p>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{[1,2,3,4].map(i => <div key={i} className="h-16 bg-border/30 rounded-lg animate-pulse" />)}</div>
      ) : events.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg py-16 text-center">
          <Shield className="w-8 h-8 text-text-muted mx-auto mb-3" />
          <p className="font-sans text-text-secondary">No audit events yet.</p>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-lg divide-y divide-border">
          {events.map((event: any, i: number) => (
            <div key={event.id} className="px-5 py-4 flex items-start gap-4">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <span className="font-sans text-xs font-bold text-primary">{event.actor?.fullName?.charAt(0) || 'U'}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`font-sans text-xs font-medium px-2 py-0.5 rounded-full ${EVENT_TYPE_COLORS[event.eventType] || 'bg-border text-text-secondary'}`}>
                    {event.eventType?.replace(/_/g, ' ')}
                  </span>
                  <span className="font-sans text-xs text-text-muted">{event.actor?.fullName}</span>
                  {event.clause && <span className="font-sans text-xs text-text-muted">· {event.clause.title}</span>}
                </div>
                <p className="font-sans text-sm text-text-primary mt-1">{event.description}</p>
                <div className="flex items-center gap-4 mt-1.5">
                  <p className="font-sans text-xs text-text-muted">{format(new Date(event.createdAt), 'MMM d, yyyy HH:mm')}</p>
                  <p className="font-hash text-xs text-text-muted truncate max-w-[200px]" title={event.eventHash}>#{event.eventHash?.slice(0, 12)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
