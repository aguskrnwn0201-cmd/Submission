export default function Toast({ message, tone = 'error', onClose }) {
  if (!message) return null
  return (
    <div className={`toast toast--${tone}`} role="status" aria-live="polite">
      <span>{message}</span>
      {onClose && <button type="button" aria-label="Tutup pesan" onClick={onClose}>×</button>}
    </div>
  )
}
