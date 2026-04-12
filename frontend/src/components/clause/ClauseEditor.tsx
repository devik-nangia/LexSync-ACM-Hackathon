import { useEffect, useRef } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Underline from '@tiptap/extension-underline'
import { Bold, Italic, UnderlineIcon, List, ListOrdered, Undo, Redo } from 'lucide-react'

interface ClauseEditorProps {
  content: string
  onChange: (html: string) => void
  readOnly?: boolean
}

export function normalizeClauseHtml(html: string) {
  const source = (html || '').trim()
  if (!source) return '<p></p>'

  if (typeof window === 'undefined') {
    return source.replace(/>\s+</g, '><')
  }

  const parser = new DOMParser()
  const doc = parser.parseFromString(`<div>${source}</div>`, 'text/html')
  const wrapper = doc.body.firstElementChild as HTMLElement | null
  if (!wrapper) return '<p></p>'

  const walker = doc.createTreeWalker(wrapper, NodeFilter.SHOW_TEXT)
  const textNodes: Text[] = []

  while (walker.nextNode()) {
    textNodes.push(walker.currentNode as Text)
  }

  for (const node of textNodes) {
    if (node.parentElement?.tagName !== 'PRE') {
      node.textContent = node.textContent?.replace(/\s+/g, ' ').trim() ?? ''
    }
  }

  const normalized = wrapper.innerHTML.replace(/>\s+</g, '><').trim()
  return normalized || '<p></p>'
}

const extensions = [
  StarterKit,
  Underline,
  Placeholder.configure({ placeholder: 'Begin drafting this clause…' }),
]

export function ClauseEditor({ content, onChange, readOnly = false }: ClauseEditorProps) {
  const isHydratingRef = useRef(true)

  const editor = useEditor({
    extensions,
    content,
    editable: !readOnly,
    onFocus: () => {
      isHydratingRef.current = false
    },
    onUpdate: ({ editor }) => {
      if (isHydratingRef.current || !editor.isFocused) return
      onChange(editor.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) return
    editor.setEditable(!readOnly)
  }, [editor, readOnly])

  useEffect(() => {
    if (!editor) return

    // Avoid clobbering active typing with background refreshes.
    if (!editor.isFocused && normalizeClauseHtml(content) !== normalizeClauseHtml(editor.getHTML())) {
      isHydratingRef.current = true
      editor.commands.setContent(content, { emitUpdate: false })
    }
  }, [editor, content])

  if (!editor) return null

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-surface">
      {!readOnly && (
        <div className="flex items-center gap-1 px-3 py-2 border-b border-border bg-bg flex-wrap">
          {[
            { action: () => editor.chain().focus().toggleBold().run(), icon: Bold, active: editor.isActive('bold'), tip: 'Bold' },
            { action: () => editor.chain().focus().toggleItalic().run(), icon: Italic, active: editor.isActive('italic'), tip: 'Italic' },
            { action: () => editor.chain().focus().toggleUnderline().run(), icon: UnderlineIcon, active: editor.isActive('underline'), tip: 'Underline' },
            { action: () => editor.chain().focus().toggleBulletList().run(), icon: List, active: editor.isActive('bulletList'), tip: 'Bullet list' },
            { action: () => editor.chain().focus().toggleOrderedList().run(), icon: ListOrdered, active: editor.isActive('orderedList'), tip: 'Numbered list' },
          ].map(({ action, icon: Icon, active, tip }) => (
            <button
              key={tip}
              type="button"
              onClick={action}
              title={tip}
              className={`p-1.5 rounded transition-colors ${active ? 'bg-primary text-white' : 'text-text-secondary hover:bg-border hover:text-text-primary'}`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
          <div className="w-px h-4 bg-border mx-1" />
          <button type="button" onClick={() => editor.chain().focus().undo().run()} title="Undo" className="p-1.5 rounded text-text-secondary hover:bg-border hover:text-text-primary transition-colors">
            <Undo className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => editor.chain().focus().redo().run()} title="Redo" className="p-1.5 rounded text-text-secondary hover:bg-border hover:text-text-primary transition-colors">
            <Redo className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <EditorContent editor={editor} className="tiptap-content p-4 min-h-[200px] focus:outline-none" />
    </div>
  )
}
