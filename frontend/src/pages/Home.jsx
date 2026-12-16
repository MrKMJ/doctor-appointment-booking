import { Link } from 'react-router-dom'
import { bookingDates, slotTimes, SPECIALITIES } from '../../../shared/rules.js'
import { Avatar, formatDate, formatTime, Loading, useLoad, useSession } from '../../../shared/ui.jsx'
import { api } from '../api.js'
import DoctorCard from '../components/DoctorCard.jsx'

const HELP = {
  'General physician': 'Check-ups and anything you are unsure about',
  Gynecologist: 'Screening, pregnancy and menopause',
  Dermatologist: 'Skin, hair and nails',
  Pediatrician: 'Babies, children and teenagers',
  Neurologist: 'Headaches, nerves and memory',
  Gastroenterologist: 'Stomach, bowel and liver',
}

function firstFree(taken) {
  for (const date of bookingDates())
    for (const time of slotTimes(date)) if (!taken.includes(`${date} ${time}`)) return { date, time }
  return null
}

export default function Home() {
  const session = useSession(api)
  const { data: doctors, error, reload } = useLoad(() => api.get('/doctors'))
  const { data: next } = useLoad(async () => {
    if (!doctors) return null
    const open = doctors.filter((d) => d.available).slice(0, 4)
    const taken = await Promise.all(open.map((d) => api.get(`/doctors/${d.id}/booked`)))
    return open.map((doctor, i) => ({ doctor, slot: firstFree(taken[i]) })).filter((x) => x.slot)
  }, [doctors])

  return (
    <>
      <section className="bg-mint">
        <div className="wrap grid items-center gap-10 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <h1 className="text-4xl leading-[1.05] sm:text-6xl">See a doctor this week</h1>
            <p className="mt-5 max-w-md text-lg text-muted">
              Choose who you want to see, pick a free half hour and you are booked. Pay online or at the clinic.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link to="/doctors" className="btn">Find a doctor</Link>
              {!session && <Link to="/login?new" className="link">Create an account</Link>}
            </div>
          </div>
          <div className="panel p-2">
            <h2 className="px-3 pb-2 pt-3 text-lg">Next free appointments</h2>
            {!next ? <Loading error={error} retry={reload} /> : next.map(({ doctor, slot }) => (
              <Link key={doctor.id} to={`/doctors/${doctor.id}`} className="flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-mist">
                <Avatar person={doctor} coat className="size-12 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{doctor.name}</span>
                  <span className="block truncate text-sm text-muted">{doctor.speciality}</span>
                </span>
                <span className="text-right text-sm">
                  <span className="block font-semibold">{formatTime(slot.time)}</span>
                  <span className="block text-muted">{formatDate(slot.date)}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap pt-16">
        <h2 className="text-3xl">What do you need help with?</h2>
        <ul className="mt-6 grid gap-x-10 sm:grid-cols-2">
          {SPECIALITIES.map((s) => (
            <li key={s} className="border-b border-line">
              <Link to={`/doctors?speciality=${encodeURIComponent(s)}`} className="group flex items-center justify-between gap-4 py-4">
                <span>
                  <span className="block font-semibold group-hover:text-leaf">{HELP[s]}</span>
                  <span className="text-sm text-muted">{s}</span>
                </span>
                <span aria-hidden="true" className="text-xl text-leaf transition-transform group-hover:translate-x-1">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap pt-16">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-3xl">Meet the doctors</h2>
          <Link to="/doctors" className="link">See all doctors</Link>
        </div>
        {!doctors ? <Loading error={error} retry={reload} /> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {doctors.slice(4, 12).map((d) => <DoctorCard key={d.id} doctor={d} />)}
          </div>
        )}
      </section>
    </>
  )
}
