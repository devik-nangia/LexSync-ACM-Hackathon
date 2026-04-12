import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, ArrowLeft, Upload } from 'lucide-react'
import { contractService } from '../../services/services'
import { useUIStore } from '../../stores/uiStore'

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export function NewContractPage() {
  const navigate = useNavigate()
  const { addToast } = useUIStore()
  const [isImporting, setIsImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setIsImporting(true)
    try {
      const contract = await contractService.importContract(file)
      addToast({ type: 'success', message: 'Contract imported and parsed successfully!' })
      navigate(`/contracts/${contract.id}`)
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to import contract' })
    } finally {
      setIsImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function onSubmit(data: FormData) {
    try {
      const contract = await contractService.create(data)
      addToast({ type: 'success', message: 'Contract created!' })
      navigate(`/contracts/${contract.id}`)
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to create contract' })
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 font-sans text-sm text-text-secondary hover:text-text-primary mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <h1 className="font-serif text-2xl font-semibold text-text-primary mb-2">New Contract</h1>
      <p className="font-sans text-text-secondary mb-8">Create a new contract to begin negotiation.</p>

      <div className="rounded-lg border border-border bg-surface p-5 shadow-sm sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label className="block font-sans text-sm font-medium text-text-primary mb-1.5">Contract Title *</label>
            <input
              {...register('title')}
              placeholder="e.g. Software Development Agreement"
              className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
            />
            {errors.title && <p className="mt-1 font-sans text-xs text-conflict">{errors.title.message}</p>}
          </div>

          <div>
            <label className="block font-sans text-sm font-medium text-text-primary mb-1.5">Description <span className="text-text-muted font-normal">(optional)</span></label>
            <textarea
              {...register('description')}
              rows={3}
              placeholder="Brief description of this contract..."
              className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors resize-none"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button type="submit" disabled={isSubmitting} className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-sans text-sm font-medium px-5 py-2.5 rounded transition-colors disabled:opacity-60">
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Contract
            </button>
            <button type="button" onClick={() => navigate(-1)} className="font-sans text-sm font-medium text-text-secondary border border-border px-5 py-2.5 rounded hover:bg-bg transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>

      <div className="flex items-center gap-4 my-8">
        <div className="h-px bg-border flex-1" />
        <span className="font-sans text-xs text-text-muted font-medium uppercase tracking-wider">Or</span>
        <div className="h-px bg-border flex-1" />
      </div>

      <div className="rounded-lg border border-border bg-surface p-5 text-center shadow-sm sm:p-8">
        <Upload className="w-8 h-8 text-primary/80 mx-auto mb-3" />
        <h2 className="font-serif text-lg font-medium text-text-primary mb-2">Import from Document</h2>
        <p className="font-sans text-sm text-text-secondary mb-6 max-w-md mx-auto">Upload a PDF or DOCX file. Our AI will automatically parse and chunk it into editable clauses.</p>

        <input
          type="file"
          accept=".pdf,.docx"
          ref={fileInputRef}
          onChange={handleImport}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isImporting || isSubmitting}
          className="inline-flex items-center gap-2 bg-surface border border-primary text-primary hover:bg-primary/5 font-sans text-sm font-medium px-5 py-2.5 rounded transition-colors disabled:opacity-60"
        >
          {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {isImporting ? 'Parsing document (this may take some time)...' : 'Select PDF/DOCX Document'}
        </button>
      </div>
    </div>
  )
}
