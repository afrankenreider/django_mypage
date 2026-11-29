export type Company = 'C.H. Robinson' | 'Caterpillar'

export interface Role {
  title: string
  company: Company
  /** Start month, as `YYYY-MM`. The next role's start is this role's end. */
  start: string
  summary: string
}

export const COMPANY_COLOR: Record<Company, string> = {
  'C.H. Robinson': 'var(--data-blue)',
  Caterpillar: 'var(--signal)',
}

/** Every role, oldest first. Dates and facts follow the resume. */
export const roles: Role[] = [
  {
    title: 'Data Analyst',
    company: 'C.H. Robinson',
    start: '2018-07',
    summary:
      'Ran operational, financial, and automated reporting and built the dashboards behind it. Took executive-level requests, researched the market and competitors, and trained the analysts who joined after me.',
  },
  {
    title: 'Senior Data Analyst',
    company: 'C.H. Robinson',
    start: '2021-04',
    summary:
      'Owned a data domain in the move to Snowflake. Worked with data engineers on the schemas and tables, built new aggregations in dbt and shared datasets for other analysts, and retired hundreds of ad hoc reports.',
  },
  {
    title: 'Data Scientist',
    company: 'C.H. Robinson',
    start: '2021-10',
    summary:
      'Built APIs and web apps for the pricing and commercial teams, including a real-time pricing API for intermodal quotes. Built a self-service reporting system on Python, Airflow, Kubernetes, and Snowflake, and ran the bots that automated operations work.',
  },
  {
    title: 'Data Scientist II',
    company: 'Caterpillar',
    start: '2023-04',
    summary:
      "Took Earthmoving Mission Control from proof of concept to division-wide use in six months: one place for the division's reports, web apps, and models. Designed the frontend and backend, set up the Snowflake database and the development, QA, and production servers, and built the CI/CD pipelines.",
  },
  {
    title: 'Manager, Analytics',
    company: 'Caterpillar',
    start: '2024-06',
    summary:
      'Led six data scientists on Earthmoving Analytics, running more than 90 Power BI reports, six web apps, and several ML and AI models. Built Hermes to schedule Python jobs, which replaced about 20 manual data processes, and cut Mission Control deployments from about 25 minutes to 6.',
  },
  {
    title: 'Senior Manager, Digital Architecture',
    company: 'Caterpillar',
    start: '2026-08',
    summary:
      'Lead a team of architects and software engineers building an enterprise analytics platform for global finance. The team develops the frontend and backend applications, the infrastructure as code, and our internal AI harness.',
  },
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Months since year 0, so ranges subtract cleanly. */
export const toMonths = (value: string): number => {
  const [year, month] = value.split('-').map(Number)
  return year * 12 + (month - 1)
}

export const monthsNow = (now = new Date()): number => now.getFullYear() * 12 + now.getMonth() + 1

export const formatMonth = (months: number): string =>
  `${MONTHS[months % 12]} ${Math.floor(months / 12)}`

/** The month a role ended, or null while it is current. */
export const roleEnd = (index: number): number | null =>
  index + 1 < roles.length ? toMonths(roles[index + 1].start) : null

export const rolePeriod = (index: number): string => {
  const end = roleEnd(index)
  return `${formatMonth(toMonths(roles[index].start))} to ${end === null ? 'now' : formatMonth(end)}`
}

/** A span of months as "2 yr 3 mo", "8 mo", or "1 yr". */
export const formatSpan = (months: number): string => {
  const years = Math.floor(months / 12)
  const rest = months % 12
  return [years && `${years} yr`, rest && `${rest} mo`].filter(Boolean).join(' ') || '1 mo'
}

/** "8 years, 2 companies, 6 roles", counted from the data. */
export const careerSummary = (now = new Date()): string => {
  const years = Math.floor((monthsNow(now) - toMonths(roles[0].start)) / 12)
  const companies = new Set(roles.map((role) => role.company)).size
  return `${years} years, ${companies} companies, ${roles.length} roles`
}
