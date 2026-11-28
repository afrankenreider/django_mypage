import { Link } from 'react-router-dom'

interface WordmarkProps {
  className?: string
}

/** The site's name beside its mark: one isometric block, lit on top. */
export default function Wordmark({ className = '' }: WordmarkProps) {
  return (
    <Link to="/" className={`wordmark ${className}`}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 1.5 17.4 5.75 10 10 2.6 5.75Z" style={{ fill: 'var(--signal)' }} />
        <path d="M2.6 5.75 10 10v8.5l-7.4-4.25Z" style={{ fill: 'var(--text-primary)', opacity: 0.55 }} />
        <path d="M17.4 5.75 10 10v8.5l7.4-4.25Z" style={{ fill: 'var(--text-primary)', opacity: 0.28 }} />
      </svg>
      Andrew Frankenreider
    </Link>
  )
}
