import { useUIStore } from '../../stores/uiStore'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'

const icons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}
const colors = {
  success: 'border-resolved text-resolved',
  error: 'border-conflict text-conflict',
  warning: 'border-offline text-offline',
  info: 'border-primary text-primary',
}

export function ToastContainer() {
  const { toasts, removeToast } = useUIStore()
  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full">
      {toasts.map((toast) => {
        const Icon = icons[toast.type]
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 bg-surface border-l-4 ${colors[toast.type]} rounded-lg shadow-md px-4 py-3`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0" />
            <p className="font-sans text-sm text-text-primary flex-1">{toast.message}</p>
            <button onClick={() => removeToast(toast.id)} className="text-text-muted hover:text-text-primary">
              <X className="w-4 h-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
