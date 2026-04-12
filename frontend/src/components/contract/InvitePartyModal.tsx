import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { X, Loader2 } from 'lucide-react'
import { contractService } from '../../services/services'
import { useUIStore } from '../../stores/uiStore'
import { useQueryClient } from '@tanstack/react-query'

interface Props { contractId: string; onClose: () => void }

export function InvitePartyModal({ contractId, onClose }: Props) {
  const qc = useQueryClient()
  const { addToast } = useUIStore()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<{
    email: string; branch_name: string; role_in_contract: string
  }>({ defaultValues: { role_in_contract: 'editor' } })

  async function onSubmit(data: any) {
    setIsSubmitting(true)
    try {
      await contractService.inviteParty(contractId, data)
      addToast({ type: 'success', message: `Invitation sent to ${data.email}` })
      qc.invalidateQueries({ queryKey: ['contract', contractId] })
      onClose()
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to invite party' })
    } finally { setIsSubmitting(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-surface rounded-lg border border-border shadow-md w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-serif text-lg font-semibold text-text-primary">Invite Party</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block font-sans text-sm font-medium text-text-primary mb-1.5">Email</label>
            <input {...register('email', { required: true })} type="email" placeholder="party@lawfirm.com" className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="block font-sans text-sm font-medium text-text-primary mb-1.5">Branch Name</label>
            <input {...register('branch_name', { required: true })} placeholder="e.g. client-side" className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm focus:outline-none focus:border-primary" />
            <p className="mt-1 font-sans text-xs text-text-muted">Unique identifier for this party's edits</p>
          </div>
          <div>
            <label className="block font-sans text-sm font-medium text-text-primary mb-1.5">Role</label>
            <select {...register('role_in_contract')} className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm focus:outline-none focus:border-primary">
              <option value="moderator">Moderator</option>
              <option value="editor">Editor</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={isSubmitting} className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-sans text-sm font-medium py-2.5 rounded disabled:opacity-60">
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />} Send Invitation
            </button>
            <button type="button" onClick={onClose} className="px-4 border border-border font-sans text-sm text-text-secondary rounded hover:bg-bg">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
