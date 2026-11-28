import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import CareerTimeline from '../components/CareerTimeline'
import PageHeader from '../components/PageHeader'
import { careerSummary } from '../data/career'

const education = [
  {
    degree: "Master's, Management Information Systems",
    school: 'Northern Illinois University',
    period: '2017 to 2018',
  },
  {
    degree: 'Operations and Information Management, emphasis in Information Systems',
    school: 'Northern Illinois University',
    period: '2013 to 2017',
  },
]

const tools = [
  { area: 'Languages', items: 'Python, SQL, R, JavaScript, TypeScript' },
  { area: 'Web', items: 'Django, FastAPI, React, HTML, CSS' },
  { area: 'Data', items: 'Airflow, dbt, Snowflake, PostgreSQL, Power BI' },
  { area: 'Infrastructure', items: 'Azure, Docker, Kubernetes, Linux, Git, Jenkins' },
]

interface EntryProps {
  period: string
  title: string
  children: ReactNode
}

/** One ruled row of the experience or education ledger. */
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

export default function About() {
  return (
    <div className="apple-page">
      <PageHeader title="About me">
        <p>Senior Manager, Digital Architecture at Caterpillar.</p>
      </PageHeader>

      <section className="frame-section">
        <div className="apple-section grid gap-x-16 gap-y-8 py-14 sm:py-20 lg:grid-cols-12">
          <h2 className="display-heading text-2xl lg:col-span-4">Background</h2>
          <div className="body-copy max-w-[65ch] space-y-5 text-lg lg:col-span-8">
            <p>
              My team at Caterpillar builds the analytics platform used by global finance. We write the application, we built the AI chat inside it, and we manage the Azure infrastructure it is hosted on.
            </p>
            <p>
              I started at C.H. Robinson in 2018 as a data analyst. I spent about three years on dashboards and automation bots, then moved to data science, where I built a pricing API for intermodal quotes and ran ETL pipelines in Airflow. I joined Caterpillar in 2023 as a data scientist and built Earthmoving Mission Control, which put the division's reports, web apps, and models in one place. I started managing the analytics team in 2024 and moved into my current role in 2026.
            </p>
            <p>
              I work mostly in Python, SQL, R, JavaScript, and TypeScript. The rest of this site is my work history and some side projects, including a few machine learning demos you can run in the browser. I also wrote up{' '}
              <Link to="/how-its-built" className="text-link">
                how this site is built
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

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

      <section className="frame-section">
        <div className="apple-section grid gap-x-16 gap-y-8 py-14 sm:py-20 lg:grid-cols-12">
          <h2 className="display-heading text-2xl lg:col-span-4">Tools</h2>
          <dl className="spec lg:col-span-8">
            {tools.map((tool) => (
              <div key={tool.area}>
                <dt>{tool.area}</dt>
                <dd>{tool.items}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="frame-section">
        <div className="apple-section grid gap-x-16 gap-y-8 pb-24 pt-14 sm:pt-20 lg:grid-cols-12">
          <h2 className="display-heading text-2xl lg:col-span-4">Education</h2>
          <ol className="border-t hairline lg:col-span-8">
            {education.map((item) => (
              <Entry key={item.degree} period={item.period} title={item.degree}>
                <p className="mt-1 text-sm text-muted">{item.school}</p>
              </Entry>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}
