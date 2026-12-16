import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Logo, useSession } from '../../../shared/ui.jsx'
import { api } from '../api.js'

const PUBLIC = [['/doctors', 'Doctors'], ['/about', 'About'], ['/contact', 'Contact']]
const PRIVATE = [['/appointments', 'My appointments'], ['/profile', 'Profile']]
const item = ({ isActive }) =>
  `rounded-md py-2 font-medium transition-colors hover:text-leaf ${isActive ? 'text-leaf underline decoration-2 underline-offset-8' : ''}`

export default function Header() {
  const session = useSession(api)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])

  const links = [...PUBLIC, ...(session ? PRIVATE : [])]
  const action = session
    ? <button className="btn-quiet" onClick={() => { navigate('/'); api.setSession(null) }}>Sign out</button>
    : <Link to="/login" className="btn !py-2">Sign in</Link>

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <Link to="/" aria-label="MediBook home"><Logo /></Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {links.map(([to, label]) => <NavLink key={to} to={to} className={item}>{label}</NavLink>)}
          {action}
        </nav>
        <button className="btn-quiet md:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      {open && (
        <nav id="menu" className="wrap flex flex-col items-start gap-1 border-t border-line py-4 md:hidden" aria-label="Main">
          {links.map(([to, label]) => <NavLink key={to} to={to} className={item}>{label}</NavLink>)}
          <div className="pt-2">{action}</div>
        </nav>
      )}
    </header>
  )
}
