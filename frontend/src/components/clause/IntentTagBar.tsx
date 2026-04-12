const INTENT_TAGS = [
  { value: 'risk_reduction', label: 'Risk Reduction' },
  { value: 'regulatory', label: 'Regulatory' },
  { value: 'client_request', label: 'Client Request' },
  { value: 'ambiguity_fix', label: 'Ambiguity Fix' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'other', label: 'Other' },
]

interface IntentTagBarProps {
  selected: string | null
  note: string
  onSelectTag: (tag: string) => void
  onNoteChange: (note: string) => void
}

export function IntentTagBar({ selected, note, onSelectTag, onNoteChange }: IntentTagBarProps) {
  return (
    <div className="border border-border rounded-lg bg-bg p-4 space-y-3">
      <p className="font-sans text-xs font-semibold text-text-secondary uppercase tracking-wide">Why are you making this change?</p>
      <div className="flex flex-wrap gap-2">
        {INTENT_TAGS.map(tag => (
          <button
            key={tag.value}
            type="button"
            onClick={() => onSelectTag(tag.value)}
            className={`font-sans text-xs px-3 py-1.5 rounded border transition-colors ${
              selected === tag.value
                ? 'bg-primary text-white border-primary'
                : 'bg-surface text-text-secondary border-border hover:border-primary hover:text-text-primary'
            }`}
          >
            {tag.label}
          </button>
        ))}
      </div>
      <textarea
        value={note}
        onChange={e => onNoteChange(e.target.value)}
        placeholder="Optional note (max 200 characters)…"
        maxLength={200}
        rows={2}
        className="w-full px-3 py-2 rounded border border-border bg-surface font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors resize-none"
      />
      {note.length > 170 && (
        <p className="font-sans text-xs text-text-muted text-right">{200 - note.length} characters remaining</p>
      )}
    </div>
  )
}

export { INTENT_TAGS }
