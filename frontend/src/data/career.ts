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

/** Every role, oldest first. */
export const roles: Role[] = [
  {
    title: 'Data Analyst',
    company: 'C.H. Robinson',
    start: '2018-06',
    summary: 'Reporting and analysis.',
  },
  {
    title: 'Senior Data Analyst',
    company: 'C.H. Robinson',
    start: '2021-04',
    summary:
      'Built dashboards for leadership covering volume, revenue, market trends, and yield, and bots that automated parts of operations and business development.',
  },
  {
    title: 'Data Scientist',
    company: 'C.H. Robinson',
    start: '2021-10',
    summary:
      'Built a real-time pricing API for intermodal quotes on Kubernetes, plus the Django front end that handled quote requests. Ran ETL pipelines in Airflow, Snowflake, and PostgreSQL.',
  },
  {
    title: 'Data Scientist',
    company: 'Caterpillar',
    start: '2023-04',
    summary:
      "Built Earthmoving Mission Control, one place for the division's 100+ Power BI reports, web apps, ML models, and access management. Django, Celery, Redis, Docker, Azure.",
  },
  {
    title: 'Manager, Analytics',
    company: 'Caterpillar',
    start: '2024-05',
    summary:
      'Managed a team building ML models, Power BI reports, web apps, and automation for accounting, finance, and S&OP.',
  },
  {
    title: 'Senior Manager, Digital Architecture',
    company: 'Caterpillar',
    start: '2026-08',
    summary:
      'Lead the team building an enterprise analytics platform for global finance: the application code, the AI chat interface and its harness, and the Azure infrastructure it runs on.',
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
