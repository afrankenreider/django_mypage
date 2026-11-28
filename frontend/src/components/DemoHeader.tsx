import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DemoGlyph, { type DemoKind } from './DemoGlyph'
import { demos } from '../data/demos'
import { demoFigure } from '../data/figures'
import { enterIndex } from '../utils/motion'

interface DemoHeaderProps {
  kind: DemoKind
  /** One or two sentences under the title. */
  lede: string
  /** Extra controls for the header, such as a refresh button. */
  actions?: ReactNode
}

/**
 * Shared opening for every demo page, drawn like its plate on the projects
 * page: the title and lede beside the demo's figure, with a spec line for
 * where it runs.
 */
export default function DemoHeader({ kind, lede, actions }: DemoHeaderProps) {
  const index = demos.findIndex((item) => item.kind === kind)
  const demo = demos[index]

  return (
    <header className="frame-bleed mb-8 border-b hairline px-[var(--pad)] pb-10 sm:pb-12">
      <Link to="/projects" className="text-link group text-sm">
        <ArrowBackIcon
          aria-hidden="true"
          className="transition-transform group-hover:-translate-x-1 motion-reduce:transition-none"
          sx={{ fontSize: 18 }}
        />
        All projects
      </Link>

      <div className="mt-8 grid items-end gap-x-14 gap-y-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="display-heading display-page">
            <span className="reveal-line">
              <span style={enterIndex(1)}>{demo?.title}</span>
            </span>
          </h1>
          <p className="apple-copy enter mt-5 max-w-[56ch] text-lg" style={enterIndex(3)}>
            {lede}
          </p>
          {demo && (
            <dl className="spec enter mt-8 max-w-xl" style={enterIndex(4)}>
              <div>
                <dt>Category</dt>
                <dd>{demo.category}</dd>
              </div>
              <div>
                <dt>Runs</dt>
                <dd>{demo.runtime}</dd>
              </div>
            </dl>
          )}
          {actions && (
            <div className="enter mt-7 flex flex-wrap items-center gap-3" style={enterIndex(5)}>
              {actions}
            </div>
          )}
        </div>

        <div className="project-visual crop-marks enter-visual max-sm:hidden lg:col-span-5" aria-hidden="true">
          <span className="sheet-grid absolute inset-0 -z-10" />
          <span className="annot absolute left-4 top-3.5">Fig. {demoFigure(index)}</span>
          <DemoGlyph kind={kind} className="max-h-[16rem]" />
        </div>
      </div>
    </header>
  )
}
