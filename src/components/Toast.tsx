import { useEffect, useState } from 'react'
import { AlertCircle, X } from 'lucide-react'

export interface ToastMessage {
  id: string
  message: string
  type: 'error' | 'info'
}

// Simple singleton queue — no external library needed
let listeners: ((t: ToastMessage) => void)[] = []

export function showToast(message: string, type: ToastMessage['type'] = 'error') {
  const t: ToastMessage = { id: crypto.randomUUID(), message, type }
  listeners.forEach(l => l(t))
}

export default function Toast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    const handler = (t: ToastMessage) => {
      setToasts(prev => [...prev, t])
      setTimeout(() => setToasts(prev => prev.filter(x => x.id !== t.id)), 5000)
    }
    listeners.push(handler)
    return () => { listeners = listeners.filter(l => l !== handler) }
  }, [])

  if (toasts.length === 0) return null

  return (
    <div style={{ position: 'fixed', bottom: 16, right: 16, zIndex: 100, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map(t => (
        <div
          key={t.id}
          className="flex items-start gap-3"
          style={{
            maxWidth: 360, padding: '10px 12px',
            background: 'var(--s4)',
            border: `1px solid ${t.type === 'error' ? 'rgba(122,24,24,0.4)' : 'var(--b3)'}`,
            borderRadius: 3,
            boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
          }}
        >
          <AlertCircle size={14} strokeWidth={2} style={{ color: t.type === 'error' ? 'var(--err)' : 'var(--inf)', flexShrink: 0, marginTop: 1 }} />
          <span style={{ fontSize: 11.5, color: 'var(--t1)', lineHeight: 1.5, flex: 1, letterSpacing: '-0.01em' }}>
            {t.message}
          </span>
          <button
            onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--t3)', display: 'flex', alignItems: 'center', flexShrink: 0 }}
          >
            <X size={11} strokeWidth={2} />
          </button>
        </div>
      ))}
    </div>
  )
}
