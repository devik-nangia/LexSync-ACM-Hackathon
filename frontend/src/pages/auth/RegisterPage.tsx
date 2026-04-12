import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { authService } from '../../services/services'
import { useUIStore } from '../../stores/uiStore'

const schema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['lawyer', 'client', 'company', 'compliance', 'admin']),
})
type FormData = z.infer<typeof schema>

export function RegisterPage() {
  const navigate = useNavigate()
  const { addToast } = useUIStore()
  const [showPw, setShowPw] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'lawyer' },
  })

  async function onSubmit(data: FormData) {
    try {
      await authService.register(data)
      addToast({ type: 'success', message: 'Account created! Please sign in.' })
      navigate('/auth/login')
    } catch (err: any) {
      addToast({ type: 'error', message: err.response?.data?.error || 'Registration failed' })
    }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-semibold text-text-primary">LexSync</h1>
          <p className="font-sans text-text-secondary mt-2">Create your account</p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block font-sans text-sm font-medium text-text-primary mb-1.5">Full Name</label>
              <input {...register('full_name')} placeholder="Jane Smith" className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors" />
              {errors.full_name && <p className="mt-1 font-sans text-xs text-conflict">{errors.full_name.message}</p>}
            </div>

            <div>
              <label className="block font-sans text-sm font-medium text-text-primary mb-1.5">Email</label>
              <input {...register('email')} type="email" placeholder="you@example.com" className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors" />
              {errors.email && <p className="mt-1 font-sans text-xs text-conflict">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block font-sans text-sm font-medium text-text-primary mb-1.5">Role</label>
              <select {...register('role')} className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-primary focus:outline-none focus:border-primary transition-colors">
                <option value="lawyer">Lawyer</option>
                <option value="client">Client</option>
                <option value="company">Company</option>
                <option value="compliance">Compliance</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="block font-sans text-sm font-medium text-text-primary mb-1.5">Password</label>
              <div className="relative">
                <input {...register('password')} type={showPw ? 'text' : 'password'} placeholder="Min. 8 characters" className="w-full px-3.5 py-2.5 pr-10 rounded border border-border bg-bg font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 font-sans text-xs text-conflict">{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={isSubmitting} className="w-full bg-primary hover:bg-primary-hover text-white font-sans text-sm font-medium py-2.5 rounded flex items-center justify-center gap-2 transition-colors disabled:opacity-60">
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create account
            </button>
          </form>
        </div>

        <p className="text-center font-sans text-sm text-text-secondary mt-6">
          Already have an account?{' '}
          <Link to="/auth/login" className="text-primary font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
