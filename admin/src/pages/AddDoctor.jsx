import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SPECIALITIES } from '../../../shared/rules.js'
import { Field, PhotoPicker, useAction } from '../../../shared/ui.jsx'
import { api } from '../api.js'

const EMPTY = {
  name: '', email: '', password: '', speciality: SPECIALITIES[0], degree: '', experience: '1 year',
  fees: '', about: '', address: { line1: '', line2: '' }, image: '',
}
const YEARS = [...Array.from({ length: 10 }, (_, i) => `${i + 1} year${i ? 's' : ''}`), '10+ years']

export default function AddDoctor() {
  const [d, setD] = useState(EMPTY)
  const [act, busy] = useAction()
  const navigate = useNavigate()
  const set = (key) => (e) => setD({ ...d, [key]: e.target.value })
  const setAddress = (key) => (e) => setD({ ...d, address: { ...d.address, [key]: e.target.value } })
  const submit = (e) => {
    e.preventDefault()
    act(async () => { await api.post('/admin/doctors', d); navigate('/doctors') }, `${d.name} was added`)
  }
  return (
    <>
      <h1 className="mb-6 text-3xl">Add a doctor</h1>
      <form onSubmit={submit} className="panel max-w-3xl space-y-5 p-5 sm:p-8">
        <PhotoPicker coat person={d} onChange={(image) => setD({ ...d, image })} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" placeholder="Dr. First Last" required maxLength={60} value={d.name} onChange={set('name')} />
          <Field label="Speciality" as="select" value={d.speciality} onChange={set('speciality')}>{SPECIALITIES.map((s) => <option key={s}>{s}</option>)}</Field>
          <Field label="Email" type="email" autoComplete="off" required value={d.email} onChange={set('email')} />
          <Field label="Temporary password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={d.password} onChange={set('password')} hint="At least 8 characters" />
          <Field label="Degree" required maxLength={60} value={d.degree} onChange={set('degree')} />
          <Field label="Experience" as="select" value={d.experience} onChange={set('experience')}>{YEARS.map((y) => <option key={y}>{y}</option>)}</Field>
          <Field label="Appointment fee (USD)" type="number" min="1" max="10000" step="0.01" required value={d.fees} onChange={set('fees')} />
        </div>
        <Field label="Address line 1" maxLength={120} value={d.address.line1} onChange={setAddress('line1')} />
        <Field label="Address line 2" maxLength={120} value={d.address.line2} onChange={setAddress('line2')} />
        <Field label="About" as="textarea" rows={5} required maxLength={1000} value={d.about} onChange={set('about')} />
        <button className="btn" disabled={busy}>Add doctor</button>
      </form>
    </>
  )
}
