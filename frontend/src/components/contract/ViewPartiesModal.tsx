import { X, ShieldAlert, Star, Eye, PenTool } from 'lucide-react'

interface Party {
  id: string
  branchName: string
  roleInContract: 'moderator' | 'editor'
  user: {
    id: string
    fullName: string
    email: string
    avatarUrl: string | null
  }
}

interface ViewPartiesModalProps {
  parties: Party[]
  onClose: () => void
}

const ROLE_DESCRIPTIONS = {
  moderator: {
    icon: ShieldAlert,
    label: 'Moderator',
    color: 'text-amber-500',
    description: 'Can manage access, resolve conflicts, and officially sign the document.',
  },
  editor: {
    icon: PenTool,
    label: 'Editor',
    color: 'text-primary',
    description: 'Can draft clauses, switch branches, and put up merge requests.',
  },
}

export function ViewPartiesModal({ parties, onClose }: ViewPartiesModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-surface border border-border rounded-lg shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-bg">
          <h2 className="font-serif text-lg font-semibold text-text-primary">Collaborating Parties</h2>
          <button onClick={onClose} className="p-1 rounded text-text-secondary hover:bg-border hover:text-text-primary transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-5 max-h-[60vh] overflow-y-auto space-y-4">
          {parties.map(party => {
            const roleInfo = ROLE_DESCRIPTIONS[party.roleInContract] || ROLE_DESCRIPTIONS.editor
            const Icon = roleInfo.icon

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
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-sans text-[10px] px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary">
                      Branch: {party.branchName}
                    </span>
                  </div>
                </div>

                <div className="relative group shrink-0">
                  <div className={`flex items-center gap-1.5 font-sans text-xs font-medium px-2.5 py-1 rounded-full border border-border/50 bg-surface cursor-help ${roleInfo.color}`}>
                    <Icon className="w-3.5 h-3.5" />
                    {roleInfo.label}
                  </div>
                  
                  {/* Hover tooltip for Role Description */}
                  <div className="absolute right-0 top-full mt-2 w-64 p-3 rounded-lg border border-border bg-surface text-left shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                    <p className="font-sans text-xs font-semibold text-text-primary mb-1">{roleInfo.label} Permissions</p>
                    <p className="font-sans text-xs text-text-secondary leading-relaxed">{roleInfo.description}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
