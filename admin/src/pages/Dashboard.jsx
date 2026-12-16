import { Link } from 'react-router-dom'
import { Loading, money, useLoad } from '../../../shared/ui.jsx'
import { api } from '../api.js'
import AppointmentRows from '../AppointmentRows.jsx'

export default function Dashboard({ role }) {
  const { data, error, reload } = useLoad(() => api.get(`/${role}/dashboard`), [role])
  if (!data) return <Loading error={error} retry={reload} />
  const stats = [
    ['Earnings', money(data.earnings)],
    ['Appointments', data.appointments],
    ['Patients', data.patients],
    ...(role === 'admin' ? [['Doctors', data.doctors]] : []),
  ]
  return (
    <>
      <h1 className="text-3xl">Dashboard</h1>
      <dl className="panel mt-6 flex flex-wrap gap-x-14 gap-y-5 p-6">
        {stats.map(([label, value]) => (
          <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="font-display text-3xl font-bold tabular-nums">{value}</dd></div>
        ))}
      </dl>
      <div className="mb-4 mt-10 flex items-baseline justify-between">
        <h2 className="text-xl">Latest bookings</h2>
        <Link to="/appointments" className="link text-sm">See all</Link>
      </div>
      <div className="panel"><AppointmentRows role={role} list={data.latest} reload={reload} /></div>
    </>
  )
}
