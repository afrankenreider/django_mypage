import type { CSSProperties } from 'react'
import NorthEastIcon from '@mui/icons-material/NorthEast'
import PageHeader from '../components/PageHeader'

interface Skill {
  name: string
  category: string
  /** Reference site for the tool. */
  url: string
}

const skills: Skill[] = [
  { name: 'Python', category: 'Languages', url: 'https://python.org/' },
  { name: 'R', category: 'Languages', url: 'https://www.r-project.org/' },
  { name: 'SQL', category: 'Languages', url: 'https://www.postgresql.org/' },
  { name: 'JavaScript', category: 'Languages', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript' },
  { name: 'TypeScript', category: 'Languages', url: 'https://www.typescriptlang.org/' },
  { name: 'Django', category: 'Web', url: 'https://www.djangoproject.com/' },
  { name: 'FastAPI', category: 'Web', url: 'https://fastapi.tiangolo.com/' },
  { name: 'React', category: 'Web', url: 'https://react.dev/' },
  { name: 'HTML', category: 'Web', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML' },
  { name: 'CSS', category: 'Web', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS' },
  { name: 'Airflow', category: 'Data', url: 'https://airflow.apache.org/' },
  { name: 'dbt', category: 'Data', url: 'https://www.getdbt.com/' },
  { name: 'Snowflake', category: 'Data', url: 'https://www.snowflake.com/' },
  { name: 'PostgreSQL', category: 'Data', url: 'https://www.postgresql.org/' },
  { name: 'Power BI', category: 'Data', url: 'https://www.microsoft.com/en-us/power-platform/products/power-bi' },
  { name: 'Azure', category: 'Infrastructure', url: 'https://azure.microsoft.com/' },
  { name: 'Docker', category: 'Infrastructure', url: 'https://www.docker.com/' },
  { name: 'Kubernetes', category: 'Infrastructure', url: 'https://kubernetes.io/' },
  { name: 'Linux', category: 'Infrastructure', url: 'https://www.kernel.org/' },
  { name: 'Git', category: 'Infrastructure', url: 'https://git-scm.com/' },
  { name: 'Jenkins', category: 'Infrastructure', url: 'https://www.jenkins.io/' },
]

const expertiseAreas = [
  {
    title: 'Platforms',
    description: 'Web apps and APIs in Django and FastAPI, deployed on Azure with Docker and Kubernetes.',
  },
  {
    title: 'Data engineering',
    description: 'Pipelines in Airflow and dbt feeding Snowflake and PostgreSQL.',
  },
  {
    title: 'Analytics and ML',
    description: 'Power BI reporting, statistical models, and the code to put models into production.',
  },
]

const categories = [...new Set(skills.map((skill) => skill.category))]

const CATEGORY_COLOR: Record<string, string> = {
  Languages: 'var(--signal)',
  Web: 'var(--data-teal)',
  Data: 'var(--accent)',
  Infrastructure: 'var(--data-blue)',
}

export default function Skills() {
  return (
    <div className="apple-page">
      <PageHeader title="Skills">
        <p>The languages and tools I've used to ship real work.</p>
      </PageHeader>

      <section className="frame-section" aria-label="Areas of work">
        <div className="apple-section">
          <ul className="frame-bleed grid gap-px border-x hairline bg-[var(--hairline)] md:grid-cols-3">
          {expertiseAreas.map((area) => (
            <li key={area.title} className="bg-[var(--page-bg)] px-[var(--pad)] py-10 sm:py-12">
              <h2 className="display-heading text-2xl">{area.title}</h2>
              <p className="apple-copy mt-3 max-w-[38ch]">{area.description}</p>
            </li>
          ))}
          </ul>
        </div>
      </section>

      <section className="frame-section" aria-label="Tools">
        <div className="apple-section pb-24 pt-14 sm:pt-20">
          {categories.map((category) => {
            const items = skills.filter((skill) => skill.category === category)
            return (
              <div
                key={category}
                className="grid gap-x-16 gap-y-4 border-t hairline py-8 first:border-t-0 first:pt-0 lg:grid-cols-12"
                style={{ '--chip-color': CATEGORY_COLOR[category] } as CSSProperties}
              >
                <h3 className="flex items-center gap-3 self-start lg:col-span-4 lg:pt-4">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 shrink-0"
                    style={{ background: CATEGORY_COLOR[category] }}
                  />
                  <span className="text-lg font-medium text-ink">{category}</span>
                  <span className="annot">{items.length}</span>
                </h3>
                <ul className="grid grid-cols-2 gap-px border hairline bg-[var(--hairline)] sm:grid-cols-3 lg:col-span-8">
                  {items.map((skill) => (
                    <li key={skill.name} className="bg-[var(--page-bg)]">
                      <a
                        href={skill.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="skill-cell"
                      >
                        {skill.name}
                        <NorthEastIcon aria-hidden="true" sx={{ fontSize: 14 }} />
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                  {/* Empty cells close the last row at two and three columns. */}
                  {items.length % 2 === 1 && (
                    <li aria-hidden="true" className="bg-[var(--page-bg)] sm:hidden" />
                  )}
                  {Array.from({ length: (3 - (items.length % 3)) % 3 }, (_, i) => (
                    <li key={`pad-${i}`} aria-hidden="true" className="hidden bg-[var(--page-bg)] sm:block" />
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
