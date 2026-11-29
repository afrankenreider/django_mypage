import type { ReactNode } from 'react'
import CareerTimeline from '../components/CareerTimeline'
import PageHeader from '../components/PageHeader'
import { careerSummary } from '../data/career'
import { awards, education, tools } from '../data/profile'

interface EntryProps {
  period: string
  title: string
  children: ReactNode
}

/** One ruled row of the education ledger. */
function Entry({ period, title, children }: EntryProps) {
  return (
    <li className="grid gap-x-8 gap-y-2 border-b hairline py-6 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <p className="annot sm:pt-1">{period}</p>
      <div>
        <h3 className="text-lg font-medium text-ink">{title}</h3>
        {children}
      </div>
    </li>
  )
}

/** A section with its heading in the left four columns. */
function Section({ title, children, last = false }: { title: string; children: ReactNode; last?: boolean }) {
  return (
    <section className="frame-section">
      <div className={`apple-section grid gap-x-16 gap-y-8 pt-14 sm:pt-20 lg:grid-cols-12 ${last ? 'pb-24' : 'pb-14 sm:pb-20'}`}>
        <h2 className="display-heading text-2xl lg:col-span-4">{title}</h2>
        <div className="lg:col-span-8">{children}</div>
      </div>
    </section>
  )
}

export default function About() {
  return (
    <div className="apple-page">
      <PageHeader title="About me">
        <p>
          Senior Manager, Digital Architecture at Caterpillar.
        </p>
      </PageHeader>

      <section className="frame-section">
        <div className="apple-section py-14 sm:py-20">
          <div className="grid gap-x-16 gap-y-3 lg:grid-cols-12">
            <h2 className="display-heading text-2xl lg:col-span-4">Experience</h2>
            <p className="apple-copy lg:col-span-8">{careerSummary()}.</p>
          </div>
          <div className="mt-10 sm:mt-12">
            <CareerTimeline detailed />
          </div>
        </div>
      </section>

      <Section title="Recognition">
        <div className="space-y-8">
          {awards.map((group) => (
            <div key={group.org}>
              <h3 className="annot">{group.org}</h3>
              <dl className="spec mt-2" style={{ gridTemplateColumns: 'minmax(8.5rem, auto) minmax(0, 1fr)' }}>
                {group.items.map((award) => (
                  <div key={award.name}>
                    <dt>{award.years}</dt>
                    <dd>{award.name}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Tools">
        <dl className="spec">
          {tools.map((tool) => (
            <div key={tool.area}>
              <dt>{tool.area}</dt>
              <dd>{tool.items}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Education" last>
        <ol className="border-t hairline">
          {education.map((item) => (
            <Entry key={item.degree} period={item.period} title={item.degree}>
              <p className="body-copy mt-1">{item.note}</p>
              <p className="mt-1 text-sm text-muted">{item.school}</p>
            </Entry>
          ))}
        </ol>
      </Section>
    </div>
  )
}
