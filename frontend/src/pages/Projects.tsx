import { Link } from 'react-router-dom'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import DemoGlyph from '../components/DemoGlyph'
import PageHeader from '../components/PageHeader'
import { countWord, demos } from '../data/demos'
import { demoFigure } from '../data/figures'

export default function Projects() {
  return (
    <div className="apple-page">
      <PageHeader title="Projects">
        <p>
          {countWord(demos.length)} demos covering machine learning, analytics, data engineering, simulation, and tokenization. All but the finance dashboard run entirely in your browser; it pulls market data from a Django API.
        </p>
      </PageHeader>

      {demos.map((demo, index) => {
        const flip = index % 2 === 1
        return (
          <section key={demo.link} className="frame-section" aria-labelledby={`demo-${demo.kind}`}>
            <div className="apple-section grid gap-x-14 gap-y-8 py-12 sm:py-16 lg:grid-cols-12 lg:items-center">
              <Link
                to={demo.link}
                tabIndex={-1}
                aria-hidden="true"
                className={`project-visual crop-marks group lg:col-span-7 ${flip ? 'lg:order-2' : ''}`}
              >
                <span aria-hidden="true" className="sheet-grid absolute inset-0 -z-10" />
                <span className="annot absolute left-4 top-3.5">Fig. {demoFigure(index)}</span>
                <span className="annot absolute right-4 top-3.5">{demo.category}</span>
                <DemoGlyph kind={demo.kind} className="max-h-[17rem] max-w-[80%] transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none" />
              </Link>

              <div className={`lg:col-span-5 ${flip ? 'lg:order-1' : ''}`}>
                <h2 id={`demo-${demo.kind}`} className="display-heading text-3xl sm:text-4xl">
                  {demo.title}
                </h2>
                <p className="body-copy mt-4 max-w-[46ch] text-lg">{demo.description}</p>

                <dl className="spec mt-8">
                  <div>
                    <dt>Runs</dt>
                    <dd>{demo.runtime}</dd>
                  </div>
                  <div>
                    <dt>Stack</dt>
                    <dd>{demo.stack.join(', ')}</dd>
                  </div>
                  <div>
                    <dt>Try</dt>
                    <dd>{demo.capabilities.join(', ')}</dd>
                  </div>
                </dl>

                <Link to={demo.link} className="quiet-link mt-8">
                  Open the demo
                  <ArrowForwardIcon aria-hidden="true" sx={{ fontSize: 16 }} />
                </Link>
              </div>
            </div>
          </section>
        )
      })}

    </div>
  )
}
