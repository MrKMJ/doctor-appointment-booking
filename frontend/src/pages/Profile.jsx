import { useState } from 'react'
import { clinicNow } from '../../../shared/rules.js'
import { Field, Loading, PhotoPicker, useAction, useLoad } from '../../../shared/ui.jsx'
import { api } from '../api.js'

function Form({ initial }) {
  const [p, setP] = useState(initial)
  const [act, busy] = useAction()
  const set = (key) => (e) => setP({ ...p, [key]: e.target.value })
  const setAddress = (key) => (e) => setP({ ...p, address: { ...p.address, [key]: e.target.value } })
  const save = (e) => {
    e.preventDefault()
    act(async () => setP(await api.put('/user/profile', p)), 'Profile saved')
  }
  return (
    <form onSubmit={save} className="mt-8 space-y-5">
      <PhotoPicker person={{ ...p, name: initial.name }} onChange={(image) => setP({ ...p, image })} />
      <Field label="Full name" autoComplete="name" required maxLength={60} value={p.name} onChange={set('name')} />
      <Field label="Email" type="email" value={p.email} disabled hint="Your email is how you sign in, so it cannot be changed here" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone" type="tel" autoComplete="tel" maxLength={30} value={p.phone || ''} onChange={set('phone')} />
        <Field label="Birthday" type="date" autoComplete="bday" max={clinicNow().date} value={p.dob || ''} onChange={set('dob')} />
        <Field label="Gender" as="select" value={p.gender || ''} onChange={set('gender')}>
          <option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option>
        </Field>
      </div>
      <Field label="Address line 1" autoComplete="address-line1" maxLength={120} value={p.address?.line1 || ''} onChange={setAddress('line1')} />
      <Field label="Address line 2" autoComplete="address-line2" maxLength={120} value={p.address?.line2 || ''} onChange={setAddress('line2')} />
      <button className="btn" disabled={busy}>Save profile</button>
    </form>
  )
}

export default function Profile() {
  const { data, error, reload } = useLoad(() => api.get('/user/profile'))
  return (
    <div className="wrap max-w-2xl py-10">
      <h1 className="text-4xl">Your profile</h1>
      {data ? <Form initial={data} /> : <Loading error={error} retry={reload} />}
    </div>
  )
}
