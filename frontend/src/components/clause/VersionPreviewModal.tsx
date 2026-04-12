import { X } from 'lucide-react'

interface Props { version: any; onClose: () => void }

export function VersionPreviewModal({ version, onClose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-surface rounded-lg border border-border shadow-md w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="font-serif text-lg font-semibold text-text-primary">Version {version.version_number}</h2>
            <p className="font-sans text-xs text-text-muted mt-0.5">Branch: {version.branch_name || version.branchName} · {version.intent_tag || version.intentTag}</p>
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary"><X className="w-5 h-5" /></button>
        </div>
        <div className="overflow-y-auto p-6">
          <div className="tiptap-content" dangerouslySetInnerHTML={{ __html: version.content }} />
        </div>
      </div>
    </div>
  )
}
