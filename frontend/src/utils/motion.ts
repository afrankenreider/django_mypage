import type { CSSProperties } from 'react'

/**
 * Stagger position for the `.enter` animation in index.css. Returns the
 * inline custom property that delays an element's entrance.
 */
export const enterIndex = (index: number): CSSProperties =>
  ({ '--enter-index': index }) as CSSProperties

/**
 * Bring a demo's section tabs into view, for buttons that switch to another
 * tab from further down the page. Smooth only when motion is allowed.
 */
export const scrollToTabs = (): void => {
  const tabs = document.querySelector('.demo-tabs')
  if (!tabs) return
  const smooth = window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  requestAnimationFrame(() => {
    const top = tabs.getBoundingClientRect().top + window.scrollY - 96
    window.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' })
  })
}
