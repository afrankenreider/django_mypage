import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import PageHeader from '../components/PageHeader'
import RequestTrace from '../components/RequestTrace'
import TokenSheet from '../components/TokenSheet'
import ExplodedFigure from '../components/anatomy/ExplodedFigure'
import PaintOrderFigure from '../components/anatomy/PaintOrderFigure'
import { machineLayers } from '../components/anatomy/machineModel'
import { stackAssemblies } from '../components/anatomy/stackModel'
import { figures } from '../data/figures'
import { buildLayers, commands, endpoints, pipeline, type LayerKey } from '../data/siteBuild'

const partsIn = (assemblies: { parts: unknown[] }[]) =>
  assemblies.reduce((total, assembly) => total + assembly.parts.length, 0)

const calledEndpoints = endpoints.filter((endpoint) => endpoint.usedBy).length

const fonts = [
  { family: 'Funnel Display', className: 'font-display', role: 'Headings', sample: 'Models you can run' },
  { family: 'Funnel Sans', className: 'font-sans', role: 'Body and UI', sample: 'Fit a line to a dataset' },
  { family: 'Geist Mono', className: 'font-mono', role: 'Annotations only', sample: 'Fig. 1 / 2018 to now' },
]

/** A section with its heading in the left four columns and the content beside it. */
function Split({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section className="frame-section" aria-labelledby={id}>
      <div className="apple-section grid gap-x-16 gap-y-8 py-14 sm:py-20 lg:grid-cols-12">
        <h2 id={id} className="display-heading text-2xl lg:col-span-4">
          {title}
        </h2>
        <div className="lg:col-span-8">{children}</div>
      </div>
    </section>
  )
}

export default function HowItsBuilt() {
  const [hovered, setHovered] = useState<LayerKey | null>(null)
  const [pinned, setPinned] = useState<LayerKey | null>(null)
  const active = hovered ?? pinned

  return (
    <div className="apple-page">
      <PageHeader title="How this site is built">
        <p>
          React and TypeScript in the browser, Django behind it, and one Heroku dyno underneath. This page goes through each layer, then the design tokens and the drawing kit behind the figures.
        </p>
      </PageHeader>

      <section className="frame-section" aria-labelledby="layers">
        <div className="apple-section">
          <div className="build-sheet frame-bleed">
            <div className="build-canvas">
              <div aria-hidden="true" className="sheet-grid absolute inset-0 -z-10" />
              <ExplodedFigure
                number={figures.stack}
                assemblies={stackAssemblies}
                label="Isometric drawing of this site in three assemblies: the browser on top, the Django application in the middle, and the Heroku dyno at the base."
                active={active}
                onActiveChange={setHovered}
              />
            </div>

            <div className="build-ledger">
              <h2 id="layers" className="display-heading display-section">
                Three layers
              </h2>
              <p className="apple-copy mt-3 max-w-[48ch]">
                Fig. {figures.stack} draws the site as one object. Every part stands for something real, and the counts come from the same lists this page reads. Point at a layer, or pin one, to isolate it.
              </p>
              <ol className="mt-8 border-t hairline">
                {buildLayers.map((layer) => {
                  const isPinned = pinned === layer.id
                  return (
                    <li
                      key={layer.id}
                      className="layer-row"
                      data-on={active === layer.id ? '' : undefined}
                      style={{ '--layer': layer.color } as CSSProperties}
                      onPointerEnter={() => setHovered(layer.id)}
                      onPointerLeave={() => setHovered(null)}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="inline-flex items-center gap-2.5 text-lg font-medium text-ink">
                          <span aria-hidden="true" className="layer-mark" />
                          {layer.title}
                        </h3>
                        <button
                          type="button"
                          className="fig-toggle"
                          aria-pressed={isPinned}
                          onClick={() => setPinned(isPinned ? null : layer.id)}
                        >
                          {isPinned ? 'Show all' : 'Isolate'}
                          <span className="visually-hidden"> {layer.title}</span>
                        </button>
                      </div>
                      <p className="body-copy mt-2">{layer.summary}</p>
                      <p className="apple-copy mt-2 text-sm">{layer.drawn}</p>
                      <dl className="spec mt-4">
                        {layer.spec.map((row) => (
                          <div key={row.key}>
                            <dt>{row.key}</dt>
                            <dd>{row.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className="frame-section" aria-labelledby="request">
        <div className="apple-section py-16 sm:py-24">
          <div className="grid gap-x-16 gap-y-4 lg:grid-cols-12 lg:items-end">
            <h2 id="request" className="display-heading display-section max-w-[18ch] lg:col-span-7">
              What happens when you open a page
            </h2>
            <p className="apple-copy text-lg lg:col-span-5">
              For the site itself, Django serves a single HTML page. After that, the browser does the routing and most of the work.
            </p>
          </div>
          <div className="mt-12 sm:mt-14">
            <RequestTrace />
          </div>
        </div>
      </section>

      <section className="frame-section" aria-labelledby="tokens">
        <div className="apple-section py-16 sm:py-24">
          <div className="grid gap-x-16 gap-y-4 lg:grid-cols-12 lg:items-end">
            <h2 id="tokens" className="display-heading display-section max-w-[18ch] lg:col-span-7">
              One set of tokens, two schemes
            </h2>
            <p className="apple-copy text-lg lg:col-span-5">
              Every color is a CSS custom property with a light and a dark value. Components only use the tokens, so switching schemes changes one meta tag and nothing in the components.
            </p>
          </div>
          <div className="mt-12 sm:mt-14">
            <TokenSheet />
          </div>

          <ul className="font-sheet frame-bleed">
            {fonts.map((font) => (
              <li key={font.family} className="font-cell">
                <span className={`${font.className} block text-5xl text-ink`} aria-hidden="true">
                  Aa
                </span>
                <span className="mt-6 block font-medium text-ink">{font.family}</span>
                <span className="annot block">{font.role}</span>
                <span className={`${font.className} mt-3 block truncate text-body`}>{font.sample}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="frame-section" aria-labelledby="figures">
        <div className="apple-section grid gap-x-14 gap-y-10 py-16 sm:py-24 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <h2 id="figures" className="display-heading display-section">
              Drawing the figures
            </h2>
            <div className="body-copy mt-5 max-w-[52ch] space-y-4 text-lg">
              <p>
                None of the figures are image files. A small kit in iso.ts projects boxes and cylinders from world coordinates onto the screen and shades each face by the direction it points. It then sorts the parts so nearer ones paint over the ones behind them.
              </p>
              <p>
                Fig. {figures.paintOrder} steps through that order for the display module in the home page figure. The method follows the Anatomy agent skill.
              </p>
            </div>
            <dl className="spec mt-8">
              <div>
                <dt>Projection</dt>
                <dd>Isometric, 30 degrees</dd>
              </div>
              <div>
                <dt>Solids</dt>
                <dd>Boxes and upright cylinders</dd>
              </div>
              <div>
                <dt>Fig. 1</dt>
                <dd>{partsIn(machineLayers)} parts</dd>
              </div>
              <div>
                <dt>Fig. {figures.stack}</dt>
                <dd>{partsIn(stackAssemblies)} parts</dd>
              </div>
            </dl>
          </div>
          <div className="lg:col-span-7">
            <PaintOrderFigure />
          </div>
        </div>
      </section>

      <Split title="The API" id="api">
        <p className="body-copy max-w-[60ch] text-lg">
          Every route under /api. {calledEndpoints} of the {endpoints.length} have a page that calls them. The k-means, regression, and projects routes have no caller right now. Those demos compute in the browser.
        </p>
        <ul className="mt-8 border-t hairline">
          {endpoints.map((endpoint) => (
            <li key={endpoint.path} className="endpoint-row">
              <span className="annot text-ink">{endpoint.method}</span>
              <span className="min-w-0">
                <code className="block break-all text-sm text-ink">{endpoint.path}</code>
                <span className="block text-sm text-muted">{endpoint.does}</span>
              </span>
              <span className="annot sm:text-right">{endpoint.usedBy ?? 'No caller'}</span>
            </li>
          ))}
        </ul>
      </Split>

      <Split title="From commit to dyno" id="pipeline">
        <ol className="border-t hairline">
          {pipeline.map((step, index) => (
            <li key={step.stage} className="grid gap-x-8 gap-y-1 border-b hairline py-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
              <p className="annot sm:pt-1">
                {String(index + 1).padStart(2, '0')} / {step.stage}
              </p>
              <div>
                <h3 className="text-lg font-medium text-ink">{step.title}</h3>
                <p className="apple-copy mt-1 max-w-[60ch]">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <dl className="spec mt-10">
          {commands.map((row) => (
            <div key={row.command}>
              <dt>
                <code>{row.command}</code>
              </dt>
              <dd>{row.does}</dd>
            </div>
          ))}
        </dl>
      </Split>

      <Split title="Working with agents" id="agents">
        <div className="body-copy max-w-[60ch] space-y-5 text-lg">
          <p>
            I work on this repository with coding agents. AGENTS.md gives them the commands and the rules, DESIGN.md is the design system they have to follow, and the skills under .claude/skills cover design review, debugging, testing, and the git workflow.
          </p>
          <p>
            This page was built in a Claude Code session against those files, on a branch, and went through the same pull request checks as everything else.
          </p>
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/projects" className="quiet-link">
            View projects
            <ArrowForwardIcon aria-hidden="true" sx={{ fontSize: 16 }} />
          </Link>
          <Link to="/about" className="ghost-link">
            About me
          </Link>
        </div>
      </Split>
    </div>
  )
}
