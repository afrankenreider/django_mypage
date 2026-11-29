/**
 * Facts for the "How this site is built" page. Each list here also sizes a
 * part of the stack drawing (stackModel.ts), so the drawing and the text
 * cannot disagree. Keep it in step with App.tsx, base_app/urls.py, the
 * Procfile, and .github/workflows/ci.yml.
 */

export type LayerKey = 'browser' | 'django' | 'platform'

export interface BuildLayer {
  id: LayerKey
  title: string
  color: string
  summary: string
  /** What each drawn part in the stack figure stands for. */
  drawn: string
  spec: { key: string; value: string }[]
}

export const buildLayers: BuildLayer[] = [
  {
    id: 'browser',
    title: 'Browser',
    color: 'var(--signal)',
    summary:
      'A React app written in strict TypeScript. Vite compiles it into hashed files that Django serves as static assets.',
    drawn:
      'The screen is the home page in miniature. The rack holds one cartridge per route, and Home stands taller because it is the only page in the main bundle.',
    spec: [
      { key: 'UI', value: 'React 18, React Router 6' },
      { key: 'Build', value: 'Vite 6, TypeScript 5' },
      { key: 'Styles', value: 'Tailwind 3 over CSS custom properties' },
      { key: 'Charts', value: 'Recharts, hand-drawn SVG' },
      { key: 'Compute', value: 'Rust compiled to WebAssembly, in a Web Worker' },
    ],
  },
  {
    id: 'django',
    title: 'Django',
    color: 'var(--data-teal)',
    summary:
      'Django 5 with Django REST Framework. It answers the API, runs the admin for the media list, and hands every other path the same index.html.',
    drawn:
      'One socket per API route, lit where a page calls it. One cylinder per forecast model, one memory stick per Django app, and the URL resolver in the middle.',
    spec: [
      { key: 'API', value: 'Django REST Framework, django-filter' },
      { key: 'Static', value: 'WhiteNoise, compressed and hashed' },
      { key: 'Market data', value: 'yfinance, pandas, NumPy' },
      { key: 'Forecasts', value: 'statsmodels, XGBoost, CatBoost, LightGBM' },
    ],
  },
  {
    id: 'platform',
    title: 'Heroku',
    color: 'var(--data-blue)',
    summary:
      'One web dyno running gunicorn with two workers, backed by Postgres. Locally the same settings fall back to SQLite, or to Postgres in Docker.',
    drawn:
      'The gunicorn master with one sled per worker, the router, the compiled slug, the config vars, and the database as a stack of platters.',
    spec: [
      { key: 'Server', value: 'gunicorn, 2 workers' },
      { key: 'Database', value: 'PostgreSQL through dj-database-url' },
      { key: 'Runtime', value: 'Python 3.13' },
      { key: 'Release', value: 'Migrations run before each deploy goes live' },
    ],
  },
]

/** Client routes in App.tsx. Home is bundled eagerly; the rest are lazy chunks. */
export const routes = [
  { path: '/', eager: true },
  { path: '/about', eager: false },
  { path: '/projects', eager: false },
  { path: '/weekly-media', eager: false },
  { path: '/how-its-built', eager: false },
  { path: '/projects/linear-regression', eager: false },
  { path: '/projects/kmeans', eager: false },
  { path: '/projects/neural-networks', eager: false },
  { path: '/projects/finance-dashboard', eager: false },
  { path: '/projects/dag-scheduler', eager: false },
  { path: '/projects/gradient-boosting', eager: false },
  { path: '/projects/monte-carlo', eager: false },
  { path: '/projects/tokenizer', eager: false },
] as const

export interface Endpoint {
  method: 'GET' | 'POST'
  path: string
  does: string
  /** The page that calls it, or null when no page does. */
  usedBy: string | null
}

/** Every route under /api/ in base_app/urls.py, with the method the site uses. */
export const endpoints: Endpoint[] = [
  { method: 'GET', path: '/api/stocks/quote/', does: 'Latest quote for one symbol', usedBy: 'Finance dashboard' },
  { method: 'POST', path: '/api/stocks/quotes/', does: 'Quotes for a watchlist', usedBy: 'Finance dashboard' },
  { method: 'GET', path: '/api/stocks/history/', does: 'Price history for a chart', usedBy: 'Finance dashboard' },
  { method: 'GET', path: '/api/stocks/search/', does: 'Symbol search', usedBy: 'Finance dashboard' },
  { method: 'GET', path: '/api/stocks/models/', does: 'Forecast models and their parameters', usedBy: 'Finance dashboard' },
  { method: 'POST', path: '/api/stocks/predict/', does: 'Fit a model and forecast a price', usedBy: 'Finance dashboard' },
  { method: 'GET', path: '/api/weekly-media/', does: 'Media items, filtered and paged', usedBy: 'Media' },
  { method: 'GET', path: '/api/projects/', does: 'Project records', usedBy: null },
  { method: 'GET', path: '/api/kmeans/sample-data/', does: 'Sample points', usedBy: null },
  { method: 'POST', path: '/api/kmeans/calculate/', does: 'K-means on the server', usedBy: null },
  { method: 'GET', path: '/api/linear-regression/sample-data/', does: 'Sample points', usedBy: null },
  { method: 'POST', path: '/api/linear-regression/calculate/', does: 'Least squares on the server', usedBy: null },
]

/** The model types /api/stocks/predict/ accepts. */
export const forecastModels = ['ARIMA', 'XGBoost', 'CatBoost', 'LightGBM'] as const

/** Gunicorn worker processes on the web dyno (scripts/start.sh). */
export const gunicornWorkers = 2

/** Django apps under src/apps that own models. */
export const djangoApps = ['projects', 'weekly_media'] as const

export interface TraceStep {
  lane: LayerKey
  title: string
  detail: string
}

/** What happens between typing the address and seeing a page. */
export const requestTrace: TraceStep[] = [
  {
    lane: 'browser',
    title: 'You open a page',
    detail: 'Any path works: /, /about, or a demo URL pasted from somewhere else.',
  },
  {
    lane: 'platform',
    title: 'Heroku routes it',
    detail: "Heroku's router hands the request to the web dyno, where gunicorn gives it to one of two workers.",
  },
  {
    lane: 'django',
    title: 'Django matches the path',
    detail: 'Anything outside /api, /admin, and /static gets the same index.html.',
  },
  {
    lane: 'django',
    title: 'WhiteNoise sends the assets',
    detail: 'The script and stylesheet names carry a content hash, so browsers can cache them for a long time.',
  },
  {
    lane: 'browser',
    title: 'React Router picks the page',
    detail: 'Home ships in the main bundle. Every other page is its own chunk, fetched the first time you visit it.',
  },
  {
    lane: 'django',
    title: 'Some pages call the API',
    detail: 'The finance dashboard and the media page fetch JSON from /api. The other demos compute in the browser.',
  },
  {
    lane: 'browser',
    title: 'The page draws',
    detail: 'Charts render through Recharts or plain SVG, with colors read from the same CSS tokens as the text.',
  },
]

export interface PipelineStep {
  stage: string
  title: string
  detail: string
}

/** From a change on my machine to a running dyno. */
export const pipeline: PipelineStep[] = [
  {
    stage: 'Commit',
    title: 'Hooks run locally',
    detail:
      'pre-commit runs ruff and the whitespace and YAML checks. A Claude Code hook refuses commits and pushes on master, so every change goes through a branch.',
  },
  {
    stage: 'Pull request',
    title: 'CI runs four jobs',
    detail:
      'GitHub Actions runs pre-commit, runs pytest against a Postgres 16 service, type-checks and builds the frontend, and tests the Rust crates, then rebuilds them and checks the bytes match the committed WebAssembly modules.',
  },
  {
    stage: 'Build',
    title: 'Heroku compiles the slug',
    detail: 'The Python buildpack installs the Python dependencies, then bin/post_compile runs npm install and the Vite build.',
  },
  {
    stage: 'Release',
    title: 'Migrations run first',
    detail: 'The Procfile release phase runs manage.py migrate before the new code takes traffic.',
  },
  {
    stage: 'Start',
    title: 'gunicorn comes up',
    detail: 'scripts/start.sh collects static files and starts gunicorn with two workers on the port Heroku assigns.',
  },
]

/** Local commands, from the Makefile. */
export const commands = [
  { command: 'make dev', does: 'Django on :8000 and Vite on :3000, with /api proxied' },
  { command: 'make check', does: 'ruff, tsc, and pytest in one command' },
  { command: 'make build', does: 'The production bundle into staticfiles/frontend' },
  { command: 'make wasm', does: 'The Rust crates into frontend/src/wasm, to commit' },
]
