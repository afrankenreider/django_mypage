/**
 * Facts for the home and about pages, taken from the resume. Keep numbers
 * here as the resume states them, and keep personal contact details other
 * than the public email off the site.
 */

export interface Work {
  title: string
  where: string
  when: string
  text: string
}

/** Things I built or ran, newest first. */
export const selectedWork: Work[] = [
  {
    title: 'Analytics platform for global finance',
    where: 'Caterpillar',
    when: '2026 to now',
    text: 'My team builds and runs it: the backend and frontend code, the AI chat interface and the harness around it, and the Azure infrastructure underneath.',
  },
  {
    title: 'Hermes',
    where: 'Caterpillar',
    when: '2024',
    text: 'A scheduler inside Mission Control that lets developers run Python on a timetable. It replaced about 20 manual data processes, and it is the reference point as we bring in a company-wide orchestration tool.',
  },
  {
    title: 'Mission Control for Construction Industries',
    where: 'Caterpillar',
    when: '2024',
    text: 'As mission lead for web development and user experience, I built the master data, security, and Active Directory tables that set row-level security and user personas automatically.',
  },
  {
    title: 'Earthmoving Mission Control',
    where: 'Caterpillar',
    when: '2023',
    text: 'Proof of concept to division-wide use in six months. I designed the frontend and backend, the Snowflake database, the servers for each environment, and the CI/CD pipelines. A later rebuild of the deployment pipeline cut releases from about 25 minutes to 6.',
  },
  {
    title: 'Self-service reporting and the Snowflake move',
    where: 'C.H. Robinson',
    when: '2021 to 2023',
    text: 'Owned a data domain in the migration to Snowflake and retired hundreds of ad hoc reports. Then built a self-service reporting system on Python, Airflow, Kubernetes, and Snowflake.',
  },
]

export interface Award {
  name: string
  years: string
}

export const awards: { org: string; items: Award[] }[] = [
  {
    org: 'Caterpillar',
    items: [
      { name: 'CEO Award', years: '2024' },
      { name: 'Global Finance Innovation Fair Award', years: '2024' },
      { name: 'CEO Excellence Award, nominee', years: '2024' },
      { name: 'BR Excellence Award', years: '2023, 2024, 2025' },
    ],
  },
  {
    org: 'C.H. Robinson',
    items: [
      { name: 'Intermodal Business Intelligence Award', years: '2019, 2020, 2022' },
      { name: 'Silver Spike Award', years: '2019 to 2022' },
    ],
  },
  {
    org: 'Northern Illinois University',
    items: [
      { name: 'Core Values Award', years: '2018' },
      { name: 'Academic All-MAC', years: '2013 to 2018' },
    ],
  },
]

export const education = [
  {
    degree: 'M.S., Management Information Systems',
    note: 'Certificate of Graduate Study in Business Analytics Using SAP',
    school: 'Northern Illinois University',
    period: '2018',
  },
  {
    degree: 'B.S., Operations and Information Management',
    note: 'Emphasis in Information Systems',
    school: 'Northern Illinois University',
    period: '2017',
  },
]

export const tools = [
  { area: 'Languages', items: 'Python, SQL, R, JavaScript, TypeScript' },
  { area: 'Data', items: 'Snowflake, dbt, Airflow, SQL Server, PostgreSQL, Hadoop and Hive' },
  { area: 'Apps', items: 'Django, React, Plotly Dash, Power BI' },
  { area: 'Delivery', items: 'Azure, Azure DevOps, Docker, Kubernetes, Jenkins, Git' },
  { area: 'Monitoring', items: 'Datadog, Elastic APM' },
]
