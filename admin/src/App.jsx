import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { Logo, Toasts, useSession } from '../../shared/ui.jsx'
import { api, SITE_URL } from './api.js'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Appointments from './pages/Appointments.jsx'
import Doctors from './pages/Doctors.jsx'
import AddDoctor from './pages/AddDoctor.jsx'
import Profile from './pages/Profile.jsx'

const NAV = {
  admin: [['/', 'Dashboard'], ['/appointments', 'Appointments'], ['/doctors', 'Doctors'], ['/add-doctor', 'Add doctor']],
  doctor: [['/', 'Dashboard'], ['/appointments', 'Appointments'], ['/profile', 'Profile']],
}

export default function App() {
  const session = useSession(api)
  if (!session) return <><Login /><Toasts /></>
  const { role } = session
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="border-b border-line bg-mist md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center justify-between p-4 md:p-5">
          <Logo suffix={role === 'admin' ? 'Admin' : 'Doctor'} />
          <button className="text-sm font-semibold hover:text-leaf md:hidden" onClick={() => api.setSession(null)}>Sign out</button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col" aria-label="Main">
          {NAV[role].map(([to, label]) => (
            <NavLink key={to} to={to} end className={({ isActive }) =>
              `whitespace-nowrap rounded-lg px-3 py-2 font-medium transition-colors ${isActive ? 'bg-leaf text-white' : 'hover:bg-mint'}`}>{label}</NavLink>
          ))}
        </nav>
        <div className="hidden flex-col items-start gap-3 p-5 text-sm font-semibold md:flex">
          <a className="hover:text-leaf" href={SITE_URL}>Open patient site</a>
          <button className="hover:text-leaf" onClick={() => api.setSession(null)}>Sign out</button>
        </div>
      </aside>
      <main className="min-w-0 p-5 sm:p-8">
        <Routes>
          <Route path="/" element={<Dashboard role={role} />} />
          <Route path="/appointments" element={<Appointments role={role} />} />
          {role === 'admin' && <Route path="/doctors" element={<Doctors />} />}
          {role === 'admin' && <Route path="/add-doctor" element={<AddDoctor />} />}
          {role === 'doctor' && <Route path="/profile" element={<Profile />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Toasts />
    </div>
  )
}
