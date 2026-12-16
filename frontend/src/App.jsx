import { useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Toasts, useSession } from '../../shared/ui.jsx'
import { api } from './api.js'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Doctors from './pages/Doctors.jsx'
import Doctor from './pages/Doctor.jsx'
import Login from './pages/Login.jsx'
import Profile from './pages/Profile.jsx'
import Appointments from './pages/Appointments.jsx'
import Verify from './pages/Verify.jsx'
import { About, Contact } from './pages/Info.jsx'

function Private({ children }) {
  const session = useSession(api)
  const { pathname, search } = useLocation()
  return session ? children : <Navigate to="/login" replace state={{ from: pathname + search }} />
}

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname]) // braces matter: scrollTo can return a promise
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/doctors/:id" element={<Doctor />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<Private><Profile /></Private>} />
          <Route path="/appointments" element={<Private><Appointments /></Private>} />
          <Route path="/verify" element={<Private><Verify /></Private>} />
          <Route path="*" element={
            <div className="wrap py-24 text-center">
              <h1 className="mb-4 text-3xl">That page does not exist</h1>
              <Link to="/" className="link">Go to the home page</Link>
            </div>
          } />
        </Routes>
      </main>
      <Footer />
      <Toasts />
    </div>
  )
}
