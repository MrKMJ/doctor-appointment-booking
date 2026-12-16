import { useState } from 'react'
import { Avatar, Field, Loading, useAction, useLoad } from '../../../shared/ui.jsx'
import { api } from '../api.js'

function Form({ initial }) {
  const [d, setD] = useState(initial)
  const [act, busy] = useAction()
  const setAddress = (key) => (e) => setD({ ...d, address: { ...d.address, [key]: e.target.value } })
  const save = (e) => {
    e.preventDefault()
    act(async () => setD(await api.put('/doctor/profile', d)), 'Profile saved')
  }
  return (
    <form onSubmit={save} className="panel max-w-3xl space-y-5 p-5 sm:p-8">
      <div className="flex items-center gap-4">
        <Avatar person={d} coat className="size-24 rounded-xl" />
        <div><h2 className="text-xl">{d.name}</h2><p className="text-muted">{d.speciality}, {d.degree}, {d.experience}</p></div>
      </div>
      <Field label="About" as="textarea" rows={5} required maxLength={1000} value={d.about} onChange={(e) => setD({ ...d, about: e.target.value })} />
      <Field label="Appointment fee (USD)" type="number" min="1" max="10000" step="0.01" required className="max-w-52" value={d.fees} onChange={(e) => setD({ ...d, fees: e.target.value })} />
      <Field label="Address line 1" maxLength={120} value={d.address?.line1 || ''} onChange={setAddress('line1')} />
      <Field label="Address line 2" maxLength={120} value={d.address?.line2 || ''} onChange={setAddress('line2')} />
      <label className="flex cursor-pointer items-center gap-2 font-medium">
        <input type="checkbox" className="size-4 accent-leaf" checked={d.available} onChange={(e) => setD({ ...d, available: e.target.checked })} />
        Taking bookings
      </label>
      <button className="btn" disabled={busy}>Save profile</button>
    </form>
  )
}

export default function Profile() {
  const { data, error, reload } = useLoad(() => api.get('/doctor/profile'))
  return (
    <>
      <h1 className="mb-6 text-3xl">Profile</h1>
      {data ? <Form initial={data} /> : <Loading error={error} retry={reload} />}
    </>
  )
}
