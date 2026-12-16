import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { bookingDates, slotTimes } from '../../../shared/rules.js'
import { Avatar, formatDate, formatTime, Loading, money, toast, useAction, useLoad, useSession } from '../../../shared/ui.jsx'
import { api } from '../api.js'
import DoctorCard from '../components/DoctorCard.jsx'

function Booking({ doctor }) {
  const session = useSession(api)
  const navigate = useNavigate()
  const [act, busy] = useAction()
  const { data: taken, error, reload } = useLoad(() => api.get(`/doctors/${doctor.id}/booked`), [doctor.id])
  const days = bookingDates().map((date) => ({ date, times: slotTimes(date) })).filter((d) => d.times.length)
  const [date, setDate] = useState(days[0].date)
  const [time, setTime] = useState(null)
  const day = days.find((d) => d.date === date) ?? days[0]

  if (!taken) return <Loading error={error} retry={reload} />
  const free = day.times.filter((t) => !taken.includes(`${day.date} ${t}`))

  const book = () => {
    if (!session) {
      toast('Sign in to finish booking')
      return navigate('/login', { state: { from: `/doctors/${doctor.id}` } })
    }
    act(async () => {
      try {
        await api.post('/user/appointments', { docId: doctor.id, slotDate: day.date, slotTime: time })
        navigate('/appointments')
      } catch (e) {
        setTime(null)
        reload()
        throw e
      }
    }, `Booked for ${formatDate(day.date)} at ${formatTime(time)}`)
  }

  return (
    <>
      <div className="flex gap-2 overflow-x-auto p-1" role="group" aria-label="Day">
        {days.map((d) => (
          <button key={d.date} aria-pressed={d.date === day.date} onClick={() => { setDate(d.date); setTime(null) }}
            className={`min-w-16 rounded-lg border px-3 py-2 text-center transition-colors ${d.date === day.date ? 'border-leaf bg-leaf text-white' : 'border-line hover:border-leaf'}`}>
            <span className="block text-sm">{formatDate(d.date, { weekday: 'short' })}</span>
            <span className="block text-lg font-semibold">{formatDate(d.date, { day: 'numeric' })}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6" role="group" aria-label="Time">
        {free.map((t) => (
          <button key={t} aria-pressed={t === time} onClick={() => setTime(t)}
            className={`whitespace-nowrap rounded-lg border px-2 py-2 text-sm font-medium transition-colors ${t === time ? 'border-leaf bg-leaf text-white' : 'border-line hover:border-leaf'}`}>
            {formatTime(t)}
          </button>
        ))}
      </div>
      {!free.length && <p className="text-muted">Every time on this day is taken. Try another day.</p>}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button className="btn" disabled={!time || busy} onClick={book}>{busy ? 'Booking…' : 'Book appointment'}</button>
        <p className="text-sm text-muted">{time ? `${formatDate(day.date)} at ${formatTime(time)}` : 'Pick a time to continue'}. Times are local to the clinic.</p>
      </div>
    </>
  )
}

export default function Doctor() {
  const { id } = useParams()
  const { data, error, reload } = useLoad(() => api.get('/doctors'))
  const doctor = data?.find((d) => d.id === id)
  useEffect(() => {
    if (!doctor) return
    const before = document.title
    document.title = `${doctor.name} | MediBook`
    return () => { document.title = before }
  }, [doctor])

  if (!data) return <Loading error={error} retry={reload} />
  if (!doctor)
    return (
      <div className="wrap py-24 text-center">
        <h1 className="mb-4 text-3xl">We could not find that doctor</h1>
        <Link to="/doctors" className="link">See all doctors</Link>
      </div>
    )
  const related = data.filter((d) => d.speciality === doctor.speciality && d.id !== id).slice(0, 4)

  return (
    <div className="wrap py-10">
      <div className="grid gap-8 md:grid-cols-[18rem_1fr]">
        <Avatar person={doctor} coat className="aspect-[5/4] w-full rounded-xl md:aspect-square" />
        <div>
          <h1 className="text-4xl">{doctor.name}</h1>
          <p className="mt-2 text-muted">{doctor.speciality}, {doctor.degree}, {doctor.experience} of experience</p>
          <p className="mt-5 max-w-2xl leading-relaxed">{doctor.about}</p>
          <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4">
            <div><dt className="text-sm text-muted">Appointment fee</dt><dd className="text-xl font-semibold">{money(doctor.fees)}</dd></div>
            {doctor.address?.line1 && (
              <div><dt className="text-sm text-muted">Where</dt><dd className="font-medium">{doctor.address.line1}<br />{doctor.address.line2}</dd></div>
            )}
          </dl>
        </div>
      </div>

      <section className="panel mt-10 p-5 sm:p-8">
        <h2 className="mb-5 text-2xl">Choose a time</h2>
        {doctor.available ? <Booking key={doctor.id} doctor={doctor} />
          : <p className="text-muted">{doctor.name} is not taking bookings right now. {related.length > 0 && 'The doctors below cover the same speciality.'}</p>}
      </section>

      {related.length > 0 && (
        <section className="pt-14">
          <h2 className="mb-6 text-2xl">Same speciality</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map((d) => <DoctorCard key={d.id} doctor={d} />)}</div>
        </section>
      )}
    </div>
  )
}
