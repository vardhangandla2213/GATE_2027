import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

export function Card({ children, className = '', ...props }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`surface-card ${className}`} {...props}>{children}</div>
}

export function Button({ children, className = '', variant = 'primary', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>
}

export function ProgressBar({ value, color = 'var(--purple)', className = '' }: { value: number; color?: string; className?: string }) {
  return <div className={`progress-track ${className}`}><motion.div className="progress-fill" initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, value))}%` }} transition={{ duration: .7, ease: 'easeOut' }} style={{ background: color }} /></div>
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'purple' | 'blue' | 'green' | 'amber' | 'rose' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon">{icon}</div><strong>{title}</strong><p>{description}</p>{action}</div>
}

export function Modal({ open, onClose, title, children, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; size?: 'md' | 'lg' }) {
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open, onClose])
  if (!open) return null
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><motion.div className={`modal modal-${size}`} initial={{ opacity: 0, y: 16, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><h2>{title}</h2><button className="icon-button" aria-label="Close" onClick={onClose}><X size={18} /></button></div><div className="modal-content">{children}</div></motion.div></div>
}

export function ToastHost() {
  const [toast, setToast] = useState<{ message: string; kind: string; key: number } | null>(null)
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent).detail
      const key = Date.now()
      setToast({ ...detail, key })
      window.setTimeout(() => setToast((current) => current?.key === key ? null : current), 3600)
    }
    window.addEventListener('mission-toast', handler)
    return () => window.removeEventListener('mission-toast', handler)
  }, [])
  if (!toast) return null
  return <motion.div className={`toast toast-${toast.kind}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}><span className="toast-dot" />{toast.message}<button className="toast-close" onClick={() => setToast(null)} aria-label="Dismiss"><X size={14} /></button></motion.div>
}
