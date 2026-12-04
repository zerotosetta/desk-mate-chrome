import { useId, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export function Dialog({ title, description, children, onClose, drawer = false, className = '' }: { title: string; description: string; children: ReactNode; onClose: () => void; drawer?: boolean; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  useLayoutEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    return () => {
      // Close before React removes the node, then restore the keyboard position.
      dialog.close()
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  return <dialog ref={ref} className={`dialog ${drawer ? 'drawer' : ''} ${className}`} aria-labelledby={titleId} aria-describedby={descriptionId} onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }} onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="dialog-content">
      <header className="dialog-header">
        <div><span className="eyebrow">MAKE IT YOURS</span><h2 id={titleId}>{title}</h2><p id={descriptionId}>{description}</p></div>
        <button className="icon-button" onClick={onClose} aria-label="닫기"><X size={20} /></button>
      </header>
      {children}
    </div>
  </dialog>
}
