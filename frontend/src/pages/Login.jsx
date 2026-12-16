import { useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { DEMO_PASSWORD, DEMO_PATIENT } from '../../../shared/seed.js'
import { Field, useAction, useSession } from '../../../shared/ui.jsx'
import { api, DEMO } from '../api.js'

export default function Login() {
  const session = useSession(api)
  const from = useLocation().state?.from || '/'
  const [params] = useSearchParams()
  const [isNew, setIsNew] = useState(params.has('new'))
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [act, busy] = useAction()
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  if (session) return <Navigate to={from} replace />
  const signIn = (path, body) => act(async () => api.setSession(await api.post(path, body)))

  return (
    <div className="wrap max-w-md py-14">
      <h1 className="text-3xl">{isNew ? 'Create an account' : 'Sign in'}</h1>
      <p className="mt-2 text-muted">You need an account to book an appointment.</p>
      <form className="mt-8 space-y-4" onSubmit={(e) => { e.preventDefault(); signIn(isNew ? '/user/register' : '/user/login', form) }}>
        {isNew && <Field label="Full name" autoComplete="name" required maxLength={60} value={form.name} onChange={set('name')} />}
        <Field label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
        <Field label="Password" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} required
          minLength={isNew ? 8 : undefined} maxLength={72} value={form.password} onChange={set('password')}
          hint={isNew ? `At least 8 characters${DEMO ? '. This is a demo, so do not reuse a real password' : ''}` : undefined} />
        <button className="btn w-full" disabled={busy}>{isNew ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="mt-5 text-sm">
        {isNew ? 'Already have an account? ' : 'New here? '}
        <button className="link" onClick={() => setIsNew(!isNew)}>{isNew ? 'Sign in' : 'Create an account'}</button>
      </p>
      {DEMO && (
        <div className="mt-8 rounded-xl bg-mint p-5">
          <p className="mb-3 text-sm">Just looking around? Use the sample patient, who already has a few appointments.</p>
          <button className="btn-quiet" disabled={busy}
            onClick={() => signIn('/user/login', { email: DEMO_PATIENT.email, password: DEMO_PASSWORD })}>
            Sign in as {DEMO_PATIENT.name}
          </button>
        </div>
      )}
    </div>
  )
}
