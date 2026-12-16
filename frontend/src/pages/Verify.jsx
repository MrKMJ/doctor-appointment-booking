import { Link, useSearchParams } from 'react-router-dom'
import { Loading, money, useLoad } from '../../../shared/ui.jsx'
import { api } from '../api.js'

/** Stripe returns here. The server checks the payment; this page only reports the answer. */
export default function Verify() {
  const [params] = useSearchParams()
  const id = params.get('appointment'), session = params.get('session')
  const { data, error } = useLoad(() => api.post(`/user/appointments/${id}/verify`, { session }), [id, session])
  if (!data && !error) return <Loading />
  return (
    <div className="wrap max-w-lg py-24 text-center">
      <h1 className="text-3xl">{data ? 'Payment received' : 'We could not confirm a payment'}</h1>
      <p className="mb-8 mt-3 text-muted">
        {data ? `${money(data.amount)} paid for your visit to ${data.doctor.name}.`
          : 'Check your appointments page for its current status. You can try again there or pay at the clinic.'}
      </p>
      <Link to="/appointments" className="btn">Go to my appointments</Link>
    </div>
  )
}
