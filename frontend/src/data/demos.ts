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
      'Fit a line to a dataset, then check the residuals and diagnostics.',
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
  {
    title: 'Monte Carlo Risk',
    description:
      'Simulate a correlated portfolio over years, read value at risk and percentile bands, and race a Rust engine compiled to WebAssembly against the same code in TypeScript.',
    category: 'Simulation',
    link: '/projects/monte-carlo',
    kind: 'montecarlo',
    capabilities: ['Portfolio paths', 'VaR and CVaR', 'Rust vs TypeScript'],
    runtime: 'In the browser, Rust compiled to WebAssembly',
    stack: ['Rust', 'WebAssembly', 'TypeScript', 'Web Worker'],
  },
  {
    title: 'BPE Tokenizer',
    description:
      'Train a byte-level BPE tokenizer on half a megabyte of public-domain speeches, this site, or your own text, and see how a sentence splits as the vocabulary grows to thousands of tokens.',
    category: 'Language models',
    link: '/projects/tokenizer',
    kind: 'tokenizer',
    capabilities: ['Merge by merge', 'Token boundaries', 'Compression curve'],
    runtime: 'In the browser, Rust compiled to WebAssembly',
    stack: ['Rust', 'WebAssembly', 'TypeScript', 'Web Worker'],
  },
]

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']

/** A count spelled out for the start of a sentence, so page copy follows this list. */
export const countWord = (count: number) => WORDS[count] ?? String(count)

/** Demos that compute in the page, with no API call. */
export const browserDemoCount = demos.filter((demo) => demo.runtime.startsWith('In the browser')).length
