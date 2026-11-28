import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import CareerTimeline from '../components/CareerTimeline'
import DemoGlyph from '../components/DemoGlyph'
import PlatformFigure from '../components/anatomy/PlatformFigure'
import { platformLayers, type LayerId } from '../components/anatomy/platformModel'
import SocialLinks, { CONTACT_EMAIL } from '../components/SocialLinks'
import { demos } from '../data/demos'
import { enterIndex } from '../utils/motion'

export default function Home() {
  const [layer, setLayer] = useState<LayerId | null>(null)

  return (
    <div className="apple-page">
      <section className="apple-section pb-20 pt-12 sm:pt-16 lg:pb-28 lg:pt-20">
        <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1fr_minmax(0,30rem)]">
          <div>
            <p className="eyebrow enter" style={enterIndex(0)}>
              Senior Manager, Digital Architecture at Caterpillar
            </p>
            <h1 className="display-heading display-hero mt-5">
              <span className="reveal-line">
                <span style={enterIndex(1)}>Andrew</span>
              </span>
              <span className="reveal-line">
                <span style={enterIndex(2)}>Frankenreider</span>
              </span>
            </h1>
            <p className="body-copy enter mt-7 max-w-[52ch] text-lg" style={enterIndex(4)}>
              I manage the team that builds Caterpillar's analytics platform for global finance. That includes the web application, the AI chat built into it, and the Azure infrastructure it runs on.
            </p>
            <div className="enter mt-9 flex flex-wrap items-center gap-3" style={enterIndex(5)}>
              <Link to="/projects" className="quiet-link">
                View projects
              </Link>
              <Link to="/about" className="ghost-link">
                About me
              </Link>
              <SocialLinks className="max-sm:-ml-3 sm:ml-1" />
            </div>
          </div>

          <figure className="enter-visual mx-auto w-full max-w-md lg:max-w-none">
            <PlatformFigure selected={layer} onSelect={setLayer} />
            <figcaption className="visually-hidden">
              The platform my team owns, drawn as a machine with three layers. The layers are listed below.
            </figcaption>
          </figure>
        </div>

        <ul className="-mx-3 mt-10 grid gap-x-4 gap-y-4 sm:grid-cols-3 lg:mt-14">
          {platformLayers.map((item) => (
            <li key={item.id} style={{ '--layer': item.color } as CSSProperties}>
              <button
                type="button"
                className="layer-key"
                aria-pressed={layer === item.id}
                onClick={() => setLayer(layer === item.id ? null : item.id)}
              >
                <span aria-hidden="true" className="layer-key-swatch" />
                {item.title}
              </button>
              <p className="apple-copy mt-2 max-w-[38ch] px-3 text-sm">{item.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="apple-section">
        <div className="border-t hairline py-16 sm:py-24">
          <CareerTimeline />
        </div>
      </section>

      <section className="apple-section">
        <div className="border-t hairline py-16 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <h2 className="display-heading display-section max-w-[22ch]">
                A few models I built to run in the browser
              </h2>
              <p className="apple-copy mt-4 max-w-[52ch]">
                Each one is a small React page that calls a Django API for the math.
              </p>
            </div>
            <Link to="/projects" className="ghost-link">
              All projects
            </Link>
          </div>

          <ul className="demo-grid on-scroll mt-10 sm:mt-12">
            {demos.map((demo) => (
              <li key={demo.link}>
                <Link to={demo.link} className="demo-tile group">
                  <DemoGlyph kind={demo.kind} className="demo-tile-glyph" />
                  <span>
                    <span className="flex items-center justify-between gap-2 font-medium">
                      {demo.title}
                      <ArrowForwardIcon
                        aria-hidden="true"
                        className="shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-ink motion-reduce:transition-none"
                        sx={{ fontSize: 16 }}
                      />
                    </span>
                    <span className="apple-copy mt-1 block text-sm">{demo.category}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="apple-section">
        <div className="border-t hairline py-16 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <h2 className="display-heading display-section">Want to talk shop?</h2>
              <p className="apple-copy mt-3 max-w-[48ch] text-lg">
                Analytics platforms, data engineering, or any of the demos.
              </p>
            </div>
            <a href={`mailto:${CONTACT_EMAIL}`} className="quiet-link">
              Email me
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
