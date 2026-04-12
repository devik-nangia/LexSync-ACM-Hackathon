import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Clock, RotateCcw, Eye } from 'lucide-react'
import { clauseService } from '../../services/services'
import { INTENT_TAGS } from './IntentTagBar'

interface VersionHistoryPanelProps {
  contractId: string
  clauseId: string
  activeBranch: string
  onRestore: (versionId: string) => void
  onPreview: (version: any) => void
}

export function VersionHistoryPanel({ contractId, clauseId, activeBranch, onRestore, onPreview }: VersionHistoryPanelProps) {
  const { data: versions = [], isLoading } = useQuery({
    queryKey: ['versions', clauseId, activeBranch],
    queryFn: () => clauseService.getVersions(contractId, clauseId, activeBranch),
    enabled: !!clauseId,
  })

  const tagLabel = (tag: string) => INTENT_TAGS.find(t => t.value === tag)?.label ?? tag

  if (isLoading) return (
    <div className="space-y-2 p-4">
      {[1,2,3].map(i => <div key={i} className="h-14 bg-border/30 rounded animate-pulse" />)}
    </div>
  )

  if (versions.length === 0) return (
    <div className="p-6 text-center">
      <Clock className="w-6 h-6 text-text-muted mx-auto mb-2" />
      <p className="font-sans text-sm text-text-muted">No versions yet</p>
    </div>
  )

  return (
    <div className="divide-y divide-border overflow-y-auto flex-1">
      {versions.map((v: any) => (
        <div key={v.id} className="group px-4 py-3 hover:bg-bg transition-colors">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-text-muted">v{v.versionNumber || v.version_number}</span>
              <span className="font-sans text-xs px-2 py-0.5 rounded-full bg-border text-text-secondary">{tagLabel(v.intentTag || v.intent_tag)}</span>
            </div>
            <div className="hidden group-hover:flex items-center gap-1">
              <button onClick={() => onPreview(v)} className="p-1 rounded hover:bg-border text-text-muted hover:text-text-primary transition-colors" title="Preview">
                <Eye className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => onRestore(v.id)} className="p-1 rounded hover:bg-border text-text-muted hover:text-text-primary transition-colors" title="Restore">
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className="font-sans text-xs text-text-secondary">{v.author?.fullName || v.author?.full_name || 'Unknown'}</p>
          {(v.intentNote || v.intent_note) && <p className="font-sans text-xs text-text-muted mt-0.5 line-clamp-1">{v.intentNote || v.intent_note}</p>}
          <p className="font-sans text-xs text-text-muted mt-0.5">
            {format(new Date(v.createdAt || v.created_at || Date.now()), 'MMM d, h:mm a')}
          </p>
        </div>
      ))}
    </div>
  )
}
