import { X, CheckCircle2, Clock } from 'lucide-react'

interface Party {
  id: string
  roleInContract: string
  user: {
    id: string
    fullName: string
    email: string
    avatarUrl: string | null
  }
}

interface ClauseAgreementsModalProps {
  clauseTitle: string
  parties: Party[]
  agreedByPartyIds: string[]
  onClose: () => void
}

export function ClauseAgreementsModal({ clauseTitle, parties, agreedByPartyIds, onClose }: ClauseAgreementsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-surface border border-border rounded-lg shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-bg">
          <div>
            <h2 className="font-serif text-lg font-semibold text-text-primary">Clause Agreements</h2>
            <p className="font-sans text-xs text-text-muted mt-0.5">{clauseTitle}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded text-text-secondary hover:bg-border hover:text-text-primary transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-5 max-h-[60vh] overflow-y-auto space-y-4">
          {parties.map(party => {
            const hasAgreed = agreedByPartyIds?.includes(party.id)

            return (
              <div key={party.id} className="flex items-center gap-4 p-3 rounded-lg border border-border bg-bg/50">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-serif font-bold shrink-0 overflow-hidden">
                  {party.user.avatarUrl ? (
                    <img src={party.user.avatarUrl} alt={party.user.fullName} className="w-full h-full object-cover" />
                  ) : (
                    party.user.fullName.charAt(0).toUpperCase()
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="font-sans text-sm font-semibold text-text-primary truncate">{party.user.fullName}</p>
                  <p className="font-sans text-xs text-text-muted truncate">{party.user.email}</p>
                </div>

                <div className="shrink-0">
                  {hasAgreed ? (
                    <div className="flex items-center gap-1.5 font-sans text-xs font-medium text-resolved bg-resolved/10 px-2.5 py-1 rounded-full border border-resolved/20">
                      <CheckCircle2 className="w-4 h-4" />
                      Agreed
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 font-sans text-xs font-medium text-offline bg-offline/10 px-2.5 py-1 rounded-full border border-offline/20">
                      <Clock className="w-4 h-4" />
                      Pending
                    </div>
                  )}
                </div>
              </div>
            )
          })}
          
          {parties.length === 0 && (
            <p className="font-sans text-sm text-text-muted text-center py-4">No active parties on this contract.</p>
          )}
        </div>
      </div>
    </div>
  )
}
