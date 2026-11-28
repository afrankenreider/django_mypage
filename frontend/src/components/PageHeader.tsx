import type { ReactNode } from 'react'
import { enterIndex } from '../utils/motion'

interface PageHeaderProps {
  title: string
  /** One or two sentences under the title. */
  children: ReactNode
}

/**
 * Header for the inner pages: a large title on the left, the lede set
 * against its baseline on the right, and a frame rule underneath.
 */
export default function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="apple-section pb-12 pt-14 sm:pb-16 sm:pt-20">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-end">
        <h1 className="display-heading display-page">
          <span className="reveal-line">
            <span style={enterIndex(0)}>{title}</span>
          </span>
        </h1>
        <div className="apple-copy enter text-lg sm:text-xl" style={enterIndex(2)}>
          {children}
        </div>
      </div>
    </header>
  )
}
