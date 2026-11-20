export default function Modal({ open, title, description, onClose, children }) {
  if (!open) return null
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <h2 id="modal-title">{title}</h2>
        {description && <p>{description}</p>}
        {children}
      </section>
    </div>
  )
}
