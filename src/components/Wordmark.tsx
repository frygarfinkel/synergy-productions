interface Props {
  /** Set the size with a text-size class; everything scales from it. */
  className?: string
  /** Use at small sizes so "PRODUCTIONS" stays readable. */
  small?: boolean
}

export default function Wordmark({ className = '', small = false }: Props) {
  return (
    <span className={`wordmark ${small ? 'wordmark-small' : ''} ${className}`} role="img" aria-label="Synergy Productions">
      <span className="wordmark-name" aria-hidden="true">SYNERGY</span>
      <span className="wordmark-rule" aria-hidden="true" />
      <span className="wordmark-sub" aria-hidden="true">PRODUCTIONS</span>
    </span>
  )
}
