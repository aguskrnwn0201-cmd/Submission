import { useEffect, useRef } from 'react'

export default function Modal({ open, title, description, onClose, children }) {
  const modalRef = useRef(null)
  const previousFocusRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    previousFocusRef.current = document.activeElement
    const modal = modalRef.current
    const focusable = modal?.querySelector('button, input, textarea, select, a[href]')
    focusable?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose?.()
      if (event.key !== 'Tab' || !modal) return
      const nodes = [...modal.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href]')]
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()} ref={modalRef}>
        <h2 id="modal-title">{title}</h2>
        {description && <p>{description}</p>}
        {children}
      </section>
    </div>
  )
}
