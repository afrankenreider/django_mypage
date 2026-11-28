import type { DemoKind } from '../components/DemoGlyph'

export interface Demo {
  title: string
  description: string
  category: string
  link: string
  kind: DemoKind
  capabilities: string[]
  /** Where the computation happens. */
  runtime: string
  stack: string[]
}

/** The interactive demos, shared by the home page and the projects page. */
export const demos: Demo[] = [
  {
    title: 'Linear Regression',
    description:
      'Fit a line to a dataset, then check the residuals and diagnostics to see how good the fit really is.',
    category: 'Statistical modeling',
    link: '/projects/linear-regression',
    kind: 'regression',
    capabilities: ['Interactive fit', 'Residual analysis', 'Model diagnostics'],
    runtime: 'In the browser',
    stack: ['TypeScript', 'React', 'SVG'],
  },
  {
    title: 'K-Means Clustering',
    description:
      'Watch k-means place its centroids, assign points, and repeat until the clusters stop moving.',
    category: 'Unsupervised learning',
    link: '/projects/kmeans',
    kind: 'kmeans',
    capabilities: ['Live clustering', 'Iteration history', 'Quality scoring'],
    runtime: 'In the browser',
    stack: ['TypeScript', 'React', 'SVG'],
  },
  {
    title: 'Neural Networks',
    description:
      'Change the layers and activation functions of a small network and see how a signal moves through it.',
    category: 'Deep learning',
    link: '/projects/neural-networks',
    kind: 'neural',
    capabilities: ['Layer controls', 'Activation flow', 'Training concepts'],
    runtime: 'In the browser',
    stack: ['TypeScript', 'React', 'SVG'],
  },
  {
    title: 'Finance Dashboard',
    description: 'Stock watchlists, technical indicators, and some price forecasting experiments.',
    category: 'Financial analytics',
    link: '/projects/finance-dashboard',
    kind: 'finance',
    capabilities: ['Market overview', 'Forecasting lab', 'Custom watchlist'],
    runtime: 'Django REST API, /api/stocks/',
    stack: ['Django REST Framework', 'yfinance', 'pandas', 'React'],
  },
  {
    title: 'DAG Scheduler',
    description:
      'Run a daily finance pipeline through a scheduler, break tasks on purpose, and watch retries, skips, and failures move downstream.',
    category: 'Data engineering',
    link: '/projects/dag-scheduler',
    kind: 'dag',
    capabilities: ['Failure injection', 'Trigger rules', 'Run timeline'],
    runtime: 'In the browser',
    stack: ['TypeScript', 'React', 'SVG'],
  },
  {
    title: 'Gradient Boosting',
    description:
      'Add regression trees one at a time, each fit to what the last ones missed, and watch training and test error part ways.',
    category: 'Ensemble learning',
    link: '/projects/gradient-boosting',
    kind: 'boosting',
    capabilities: ['Tree-by-tree fit', 'Residual view', 'Early stopping'],
    runtime: 'In the browser',
    stack: ['TypeScript', 'React', 'SVG'],
  },
]

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']

/** A count spelled out for the start of a sentence, so page copy follows this list. */
export const countWord = (count: number) => WORDS[count] ?? String(count)

/** Demos that compute in the page, with no API call. */
export const browserDemoCount = demos.filter((demo) => demo.runtime === 'In the browser').length
