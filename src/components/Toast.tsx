import { useUIStore } from '@/stores/uiStore'
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react'

export default function Toast() {
  const { toasts, removeToast } = useUIStore()

  const iconMap = {
    success: CheckCircle,
    error: AlertCircle,
    info: Info,
  }

  const colorMap = {
    success: 'bg-emerald-500',
    error: 'bg-red-500',
    info: 'bg-blue-500',
  }

  return (
    <div className="fixed top-4 right-4 z-[100] space-y-2">
      {toasts.map((toast) => {
        const Icon = iconMap[toast.type]
        return (
          <div
            key={toast.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg text-white min-w-[280px] animate-[slideIn_0.3s_ease-out] ${colorMap[toast.type]}`}
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="flex-1 text-sm">{toast.message}</span>
            <button
              onClick={() => removeToast(toast.id)}
              className="p-0.5 hover:bg-white/20 rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
