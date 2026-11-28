import { Link } from 'react-router-dom'
import SocialLinks, { CONTACT_EMAIL } from './SocialLinks'
import Wordmark from './Wordmark'

const footerLinks = [
  { name: 'About', path: '/about' },
  { name: 'Skills', path: '/skills' },
  { name: 'Projects', path: '/projects' },
  { name: 'Weekly media', path: '/weekly-media' },
]

const colophon = [
  ['Type', 'Funnel Display, Funnel Sans, Geist Mono'],
  ['Front end', 'React, TypeScript, Vite'],
  ['Back end', 'Django REST Framework'],
]

const columnTitle = 'annot mb-3 block'
const footerLink = 'inline-flex min-h-11 items-center text-sm text-body transition-colors hover:text-ink sm:min-h-9'

export default function Footer() {
  return (
    <footer className="frame-section">
      <div className="apple-section grid gap-x-10 gap-y-10 py-12 sm:py-16 md:grid-cols-12">
        <div className="md:col-span-5">
          <Wordmark />
          <p className="apple-copy mt-3 max-w-[32ch] text-sm">
            Senior Manager, Digital Architecture at Caterpillar.
          </p>
          <SocialLinks className="-mx-3 mt-5" />
        </div>

        <nav aria-label="Footer" className="md:col-span-2">
          <span className={columnTitle}>Pages</span>
          <ul>
            {footerLinks.map((link) => (
              <li key={link.path}>
                <Link to={link.path} className={footerLink}>
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-5">
          <span className={columnTitle}>Colophon</span>
          <dl className="spec">
            {colophon.map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd className="!text-sm">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="frame-section">
        <div className="apple-section flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-5">
          <p className="annot">&copy; {new Date().getFullYear()} Andrew Frankenreider</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="annot transition-colors hover:text-ink">
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>
    </footer>
  )
}
