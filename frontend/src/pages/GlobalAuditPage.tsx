import { useQuery } from '@tanstack/react-query'
import { Shield } from 'lucide-react'
import { auditService } from '../services/services'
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
}

export function GlobalAuditPage() {
  // This is a placeholder — in a real app we'd have a global audit endpoint
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="font-serif text-2xl font-semibold text-text-primary mb-2">Global Audit Trail</h1>
      <p className="font-sans text-text-secondary mb-8">Select a contract to view its audit trail.</p>
      <div className="bg-surface border border-border rounded-lg py-16 text-center">
        <Shield className="w-8 h-8 text-text-muted mx-auto mb-3" />
        <p className="font-sans text-text-secondary">Navigate to a contract and click "Audit Trail" to view its tamper-proof log.</p>
      </div>
    </div>
  )
}
