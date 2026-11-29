import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SITE_NAME = 'Andrew Frankenreider'

const ROUTE_TITLES: Record<string, string> = {
  '/about': 'About',
  '/projects': 'Projects',
  '/projects/linear-regression': 'Linear regression',
  '/projects/kmeans': 'K-means clustering',
  '/projects/neural-networks': 'Neural networks',
  '/projects/finance-dashboard': 'Finance dashboard',
  '/projects/dag-scheduler': 'DAG scheduler',
  '/projects/gradient-boosting': 'Gradient boosting',
  '/projects/monte-carlo': 'Monte Carlo risk',
  '/projects/tokenizer': 'BPE tokenizer',
  '/weekly-media': 'Weekly media',
  '/how-its-built': 'How this site is built',
}

/**
 * Gives every route a unique document title. Titles come from the path
 * rather than from the page components, so the title is already correct
 * while a lazy-loaded page is still downloading.
 */
export const usePageTitle = (): void => {
  const { pathname } = useLocation()

  useEffect(() => {
    const title = ROUTE_TITLES[pathname.replace(/\/+$/, '')]
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME
  }, [pathname])
}
