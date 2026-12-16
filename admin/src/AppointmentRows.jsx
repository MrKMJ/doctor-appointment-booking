import { age, Avatar, formatDate, formatTime, money, Status, toast, useAction } from '../../shared/ui.jsx'
import { api } from './api.js'

export default function AppointmentRows({ role, list, reload }) {
  const [act, busy] = useAction()
  const run = (a, action) => {
    const refund = a.paid ? ' They have already paid, so a refund will be marked as due.' : ''
    if (action === 'cancel' && !confirm(`Cancel ${a.patient.name}'s appointment on ${formatDate(a.slotDate)}?${refund}`)) return
    act(async () => {
      try { await api.post(`/${role}/appointments/${a.id}/${action}`) } finally { await reload() }
      toast(action === 'cancel' ? 'Appointment cancelled' : 'Marked as completed')
    })
  }
  if (!list.length) return <p className="p-8 text-center text-muted">No appointments yet.</p>
  return (
    <ul className="divide-y divide-line">
      {list.map((a) => {
        const years = age(a.patient.dob)
        return (
          <li key={a.id} className="grid items-center gap-x-5 gap-y-3 p-4 lg:grid-cols-[1.2fr_1.1fr_4rem_20rem]">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar person={a.patient} className="size-11 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{a.patient.name}</p>
                <p className="truncate text-sm text-muted">{role === 'admin' ? a.doctor.name : years === null ? 'Age not given' : `${years} years old`}</p>
              </div>
            </div>
            <p className="text-sm"><span className="font-medium">{formatDate(a.slotDate)}</span> at {formatTime(a.slotTime)}<span className="text-muted lg:hidden">, {money(a.amount)}</span></p>
            <p className="hidden font-medium lg:block">{money(a.amount)}</p>
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <Status a={a} />
              {!a.cancelled && !a.completed && (
                <>
                  {role === 'doctor' && <button className="btn-quiet" disabled={busy} onClick={() => run(a, 'complete')}>Complete</button>}
                  <button className="btn-danger" disabled={busy} onClick={() => run(a, 'cancel')}>Cancel</button>
                </>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
