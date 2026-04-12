import { Link } from 'react-router-dom'

export function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <h1 className="font-serif text-3xl font-semibold text-text-primary mb-2">Reset Password</h1>
        <p className="font-sans text-text-secondary mb-8">Enter your email and we'll send you a reset link.</p>
        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm sm:p-8">
          <input type="email" placeholder="you@example.com" className="w-full px-3.5 py-2.5 rounded border border-border bg-bg font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary mb-4" />
          <button className="w-full bg-primary text-white font-sans text-sm font-medium py-2.5 rounded">Send Reset Link</button>
        </div>
        <Link to="/auth/login" className="mt-6 inline-block font-sans text-sm text-primary hover:underline">Back to login</Link>
      </div>
    </div>
  )
}
