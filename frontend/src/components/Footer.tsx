import { Link } from 'react-router-dom'
import SocialLinks from './SocialLinks'
import Wordmark from './Wordmark'

const footerLinks = [
  { name: 'About', path: '/about' },
  { name: 'Skills', path: '/skills' },
  { name: 'Projects', path: '/projects' },
  { name: 'Weekly media', path: '/weekly-media' },
]

export default function Footer() {
  return (
    <footer className="border-t hairline">
      <div className="apple-section py-10 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-8">
          <div>
            <Wordmark />
            <p className="apple-copy mt-2 text-sm">Senior Manager, Digital Architecture at Caterpillar</p>
          </div>

          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {footerLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="inline-flex min-h-11 items-center text-sm text-muted transition-colors hover:text-ink"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t hairline pt-6">
          <p className="text-sm text-muted">
            &copy; {new Date().getFullYear()} Andrew Frankenreider. Built with React, TypeScript, and Django.
          </p>
          <SocialLinks className="-mx-3" />
        </div>
      </div>
    </footer>
  )
}
