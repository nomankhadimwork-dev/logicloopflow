'use client'

import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { CheckCircle, X } from 'lucide-react'

interface Toast {
  id: number
  message: string
  sub?: string
}

interface ToastCtx {
  showToast: (message: string, sub?: string) => void
}

const ToastContext = createContext<ToastCtx>({ showToast: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 10)
    return () => clearTimeout(t)
  }, [])

  return (
    <div
      className={`flex items-center gap-3 bg-white border border-slate-100 rounded-2xl shadow-lg shadow-slate-200/60 px-4 py-3 min-w-[260px] max-w-sm transition-all duration-400 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      }`}
    >
      <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
        <CheckCircle className="w-4 h-4 text-white" strokeWidth={2.5} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 leading-tight">{toast.message}</p>
        {toast.sub && <p className="text-xs text-slate-400 mt-0.5 truncate">{toast.sub}</p>}
      </div>
      <button
        onClick={onDismiss}
        className="text-slate-300 hover:text-slate-500 transition-colors shrink-0 ml-1"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const showToast = useCallback((message: string, sub?: string) => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, sub }])
    setTimeout(() => dismiss(id), 3000)
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onDismiss={() => dismiss(t.id)} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
