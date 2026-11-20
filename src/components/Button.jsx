export default function Button({ children, variant = 'primary', isLoading = false, className = '', ...props }) {
  return (
    <button className={`button button--${variant} ${className}`} disabled={isLoading || props.disabled} {...props}>
      {isLoading && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  )
}
