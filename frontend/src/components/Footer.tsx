import { Link } from 'react-router-dom'
import SocialLinks, { CONTACT_EMAIL } from './SocialLinks'
import Wordmark from './Wordmark'

const footerLinks = [
  { name: 'Projects', path: '/projects' },
  { name: 'About', path: '/about' },
  { name: 'Weekly media', path: '/weekly-media' },
  { name: "How it's built", path: '/how-its-built' },
]

const footerLink = 'inline-flex min-h-11 items-center text-sm text-body transition-colors hover:text-ink sm:min-h-9'

export default function Footer() {
  return (
    <footer className="frame-section">
      <div className="apple-section flex flex-wrap items-start justify-between gap-x-10 gap-y-8 py-12 sm:py-14">
        <div>
          <Wordmark />
          <p className="apple-copy mt-3 text-sm">Senior Manager, Digital Architecture at Caterpillar.</p>
        </div>

        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-7">
            {footerLinks.map((link) => (
              <li key={link.path}>
                <Link to={link.path} className={footerLink}>
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="frame-section">
        <div className="apple-section flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
          <p className="annot">&copy; {new Date().getFullYear()} Andrew Frankenreider</p>
          <div className="flex items-center gap-4">
            <a href={`mailto:${CONTACT_EMAIL}`} className="annot transition-colors hover:text-ink">
              {CONTACT_EMAIL}
            </a>
            <SocialLinks className="-mr-3" />
          </div>
        </div>
      </div>
    </footer>
  )
}
