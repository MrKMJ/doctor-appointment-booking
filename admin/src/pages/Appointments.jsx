import { Loading, useLoad } from '../../../shared/ui.jsx'
import { api } from '../api.js'
import AppointmentRows from '../AppointmentRows.jsx'

export default function Appointments({ role }) {
  const { data, error, reload } = useLoad(() => api.get(`/${role}/appointments`), [role])
  return (
    <>
      <h1 className="mb-6 text-3xl">Appointments</h1>
      {data ? <div className="panel"><AppointmentRows role={role} list={data} reload={reload} /></div> : <Loading error={error} retry={reload} />}
    </>
  )
}
