import { Link } from 'react-router-dom'
import { Logo } from '../../../shared/ui.jsx'
import { DEMO, STAFF_URL } from '../api.js'

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-mist">
      <div className="wrap flex flex-wrap items-start justify-between gap-8 py-10">
        <div className="max-w-md">
          <Logo />
          <p className="mt-3 text-sm text-muted">
            {DEMO
              ? 'This is a portfolio demo. The clinic and its doctors are fictional, no money is taken, and everything you enter stays in this browser.'
              : 'Find a doctor, pick a free time and manage your appointments.'}
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium" aria-label="Footer">
          <Link className="hover:text-leaf" to="/doctors">Doctors</Link>
          <Link className="hover:text-leaf" to="/about">About</Link>
          <Link className="hover:text-leaf" to="/contact">Contact</Link>
          <a className="hover:text-leaf" href={STAFF_URL}>Staff sign in</a>
        </nav>
      </div>
    </footer>
  )
}
