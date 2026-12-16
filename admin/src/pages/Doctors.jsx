import { Avatar, Loading, money, useAction, useLoad } from '../../../shared/ui.jsx'
import { api } from '../api.js'

export default function Doctors() {
  const { data, error, reload } = useLoad(() => api.get('/admin/doctors'))
  const [act, busy] = useAction()
  const toggle = (d) => act(async () => {
    await api.put(`/admin/doctors/${d.id}/availability`, { available: !d.available })
    await reload()
  }, `${d.name} is ${d.available ? 'no longer taking' : 'now taking'} bookings`)

  return (
    <>
      <h1 className="mb-6 text-3xl">Doctors</h1>
      {!data ? <Loading error={error} retry={reload} /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((d) => (
            <div key={d.id} className="panel flex gap-4 p-4">
              <Avatar person={d} coat className="size-20 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <h2 className="truncate text-lg">{d.name}</h2>
                <p className="truncate text-sm text-muted">{d.speciality}, {money(d.fees)}</p>
                <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input type="checkbox" className="size-4 accent-leaf" checked={d.available} disabled={busy} onChange={() => toggle(d)} />
                  Taking bookings
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
