import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, formatDate, formatTime, Loading, money, Status, useAction, useLoad } from '../../../shared/ui.jsx'
import { api, DEMO } from '../api.js'

export default function Appointments() {
  const { data, error, reload } = useLoad(() => api.get('/user/appointments'))
  const [act, busy] = useAction()
  const [asking, setAsking] = useState(null) // { a, kind: 'pay' | 'cancel' }
  const dialog = useRef(null)

  const ask = (a, kind) => { setAsking({ a, kind }); dialog.current.showModal() }
  const pay = (a) => act(async () => { location.assign((await api.post(`/user/appointments/${a.id}/pay`)).url) })
  const cancel = (a) => act(async () => {
    try { await api.post(`/user/appointments/${a.id}/cancel`) } finally { await reload() }
  }, 'Appointment cancelled')

  if (!data) return <Loading error={error} retry={reload} />
  return (
    <div className="wrap max-w-4xl py-10">
      <h1 className="text-4xl">My appointments</h1>
      {data.length === 0 && (
        <div className="py-16 text-center">
          <p className="mb-5">You have not booked anything yet.</p>
          <Link to="/doctors" className="btn">Find a doctor</Link>
        </div>
      )}
      <ul className="mt-6 divide-y divide-line">
        {data.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-4 py-5">
            <Avatar person={a.doctor} coat className="size-20 shrink-0 rounded-xl" />
            <div className="min-w-52 flex-1">
              <h2 className="text-lg"><Link to={`/doctors/${a.docId}`} className="hover:text-leaf">{a.doctor.name}</Link></h2>
              <p className="font-medium">{formatDate(a.slotDate)} at {formatTime(a.slotTime)}</p>
              <p className="text-sm text-muted">{[a.doctor.speciality, a.doctor.address?.line1].filter(Boolean).join(', ')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold">{money(a.amount)}</span>
              <Status a={a} />
              {!a.cancelled && !a.completed && !a.paid && (
                <>
                  <button className="btn-quiet" disabled={busy} onClick={() => (DEMO ? ask(a, 'pay') : pay(a))}>Pay online</button>
                  <button className="btn-danger" disabled={busy} onClick={() => ask(a, 'cancel')}>Cancel</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-xl p-6 text-ink backdrop:bg-ink/50" aria-labelledby="ask">
        {asking && (
          <>
            <h2 id="ask" className="text-xl">
              {asking.kind === 'pay' ? `Pay ${money(asking.a.amount)} (demo)` : 'Cancel this appointment?'}
            </h2>
            <p className="mt-2 text-muted">
              {asking.kind === 'pay'
                ? 'No card is needed and no money is taken. With a backend connected, this opens Stripe Checkout.'
                : `${asking.a.doctor.name}, ${formatDate(asking.a.slotDate)} at ${formatTime(asking.a.slotTime)}. The time becomes free for someone else.`}
            </p>
            <form method="dialog" className="mt-6 flex justify-end gap-3">
              <button className="btn-quiet">{asking.kind === 'pay' ? 'Not now' : 'Keep it'}</button>
              <button className="btn" onClick={() => (asking.kind === 'pay' ? pay : cancel)(asking.a)}>
                {asking.kind === 'pay' ? 'Pay' : 'Cancel appointment'}
              </button>
            </form>
          </>
        )}
      </dialog>
    </div>
  )
}
