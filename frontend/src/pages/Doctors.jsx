import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SPECIALITIES } from '../../../shared/rules.js'
import { Field, Loading, useLoad } from '../../../shared/ui.jsx'
import { api } from '../api.js'
import DoctorCard from '../components/DoctorCard.jsx'

export default function Doctors() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const { data, error, reload } = useLoad(() => api.get('/doctors'))
  const speciality = params.get('speciality') || ''
  const choose = (s) => setParams(s ? { speciality: s } : {}, { replace: true })

  const shown = data?.filter((d) =>
    (!speciality || d.speciality === speciality) && d.name.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <div className="wrap py-10">
      <h1 className="text-4xl">Doctors</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
        <Field label="Speciality" as="select" value={speciality} onChange={(e) => choose(e.target.value)}>
          <option value="">All specialities</option>
          {SPECIALITIES.map((s) => <option key={s}>{s}</option>)}
        </Field>
        <Field label="Name" type="search" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {!shown ? <Loading error={error} retry={reload} /> : shown.length === 0 ? (
        <div className="py-16 text-center">
          <p className="mb-4">No doctors match your search.</p>
          <button className="btn-quiet" onClick={() => { choose(''); setSearch('') }}>Show all doctors</button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((d) => <DoctorCard key={d.id} doctor={d} />)}
        </div>
      )}
    </div>
  )
}
