import { Link } from 'react-router-dom'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import NorthEastIcon from '@mui/icons-material/NorthEast'
import CareerTimeline from '../components/CareerTimeline'
import DemoGlyph from '../components/DemoGlyph'
import MachineFigure from '../components/anatomy/MachineFigure'
import SocialLinks, { CONTACT_EMAIL } from '../components/SocialLinks'
import { careerSummary } from '../data/career'
import { selectedWork } from '../data/profile'
import { browserDemoCount, countWord, demos } from '../data/demos'
import { demoFigure } from '../data/figures'
import { enterIndex } from '../utils/motion'

export default function Home() {
  return (
    <div className="apple-page">
      <section className="apple-section">
        <div className="hero-sheet frame-bleed">
          <div className="hero-copy">
            <p className="annot enter inline-flex items-center gap-2.5" style={enterIndex(0)}>
              <span aria-hidden="true" className="h-1.5 w-1.5 bg-signal" />
              Senior Manager, Digital Architecture / Caterpillar
            </p>
            <h1 className="display-heading display-hero mt-6 sm:mt-8">
              <span className="reveal-line">
                <span style={enterIndex(1)}>Andrew</span>
              </span>
              <span className="reveal-line">
                <span style={enterIndex(2)}>Frankenreider</span>
              </span>
            </h1>
            <p className="body-copy enter mt-8 max-w-[46ch] text-lg sm:mt-10 sm:text-xl" style={enterIndex(4)}>
              In my current position at Caterpillar, I lead a team of architects and software engineers building an enterprise analytics platform for global finance. Our team is responsible for developing frontend and backend applications, infrastructure as code, and our internal AI harness.
            </p>
            <div className="enter mt-8 flex flex-wrap items-center gap-3 sm:mt-10" style={enterIndex(5)}>
              <Link to="/projects" className="quiet-link">
                View projects
                <ArrowForwardIcon aria-hidden="true" sx={{ fontSize: 16 }} />
              </Link>
              <Link to="/about" className="ghost-link">
                About me
              </Link>
              <SocialLinks className="ml-1" />
            </div>
          </div>

          <div className="hero-canvas enter-visual">
            <div aria-hidden="true" className="sheet-grid absolute inset-0 -z-10" />
            <MachineFigure />
          </div>
        </div>
      </section>

      <section className="frame-section">
        <div className="apple-section py-16 sm:py-24">
          <h2 className="display-heading display-section">Selected work</h2>
          <ol className="mt-10 border-t hairline sm:mt-12">
            {selectedWork.map((work) => (
              <li key={work.title} className="work-row">
                <p className="annot">
                  {work.where} / {work.when}
                </p>
                <h3 className="text-lg font-medium text-ink">{work.title}</h3>
                <p className="body-copy max-w-[62ch]">{work.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="frame-section">
        <div className="apple-section pt-16 sm:pt-24">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <h2 className="display-heading display-section max-w-[20ch]">Demos you can run in the browser</h2>
              <p className="apple-copy mt-4 max-w-[56ch] text-lg">
                {countWord(browserDemoCount)} of them run in TypeScript on the page. The finance dashboard pulls market data through a Django API.
              </p>
            </div>
            <Link to="/projects" className="ghost-link">
              All projects
            </Link>
          </div>

          <ul className="bento frame-bleed mt-12 border-t hairline sm:mt-14">
            {demos.map((demo, index) => (
              <li key={demo.link}>
                <Link to={demo.link} className="demo-tile group">
                  <span className="annot">Fig. {demoFigure(index)}</span>
                  <span className="demo-tile-visual dot-grid" aria-hidden="true">
                    <DemoGlyph kind={demo.kind} />
                  </span>
                  <span className="flex items-end justify-between gap-4">
                    <span>
                      <span className="display-heading block text-xl sm:text-2xl">{demo.title}</span>
                      <span className="apple-copy mt-1 block text-sm">{demo.category}</span>
                    </span>
                    <span className="arrow-link shrink-0">
                      <ArrowForwardIcon aria-hidden="true" sx={{ fontSize: 18 }} />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="frame-section">
        <div className="apple-section py-16 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <h2 className="display-heading display-section max-w-[18ch]">{careerSummary()}</h2>
            <Link to="/about" className="ghost-link">
              Full history
            </Link>
          </div>
          <div className="mt-12 sm:mt-14">
            <CareerTimeline />
          </div>
        </div>
      </section>

      <section className="frame-section">
        <div className="apple-section py-16 sm:py-24">
          <h2 className="display-heading display-section">Want to talk shop?</h2>
          <p className="apple-copy mt-3 max-w-[48ch] text-lg">
            Analytics platforms, data engineering, or any of the demos.
          </p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="contact-mail group mt-10 sm:mt-14">
            {CONTACT_EMAIL}
            <NorthEastIcon aria-hidden="true" className="contact-mail-icon" sx={{ fontSize: '0.7em' }} />
          </a>
        </div>
      </section>
    </div>
  )
}
