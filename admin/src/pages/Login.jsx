import { useState } from 'react'
import { DEMO_ADMIN, DEMO_PASSWORD, seedDoctors } from '../../../shared/seed.js'
import { Field, Logo, useAction } from '../../../shared/ui.jsx'
import { api, DEMO, SITE_URL } from '../api.js'

export default function Login() {
  const [role, setRole] = useState('admin')
  const [form, setForm] = useState({ email: '', password: '' })
  const [act, busy] = useAction()
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const signIn = (as, body) => act(async () => {
    const { token } = await api.post(`/${as}/login`, body)
    api.setSession({ token, role: as })
  })

  return (
    <main className="grid min-h-dvh place-items-center bg-mist p-5">
      <div className="w-full max-w-md">
        <Logo suffix="Staff" />
        <div className="panel mt-6 p-6 sm:p-8">
          <h1 className="text-2xl">Staff sign in</h1>
          <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-mist p-1" role="group" aria-label="Account type">
            {['admin', 'doctor'].map((r) => (
              <button key={r} aria-pressed={role === r} onClick={() => setRole(r)}
                className={`rounded-md py-2 font-semibold capitalize ${role === r ? 'bg-white text-leaf shadow-sm' : 'text-muted'}`}>{r}</button>
            ))}
          </div>
          <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); signIn(role, form) }}>
            <Field label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
            <Field label="Password" type="password" autoComplete="current-password" required value={form.password} onChange={set('password')} />
            <button className="btn w-full" disabled={busy}>Sign in</button>
          </form>
        </div>
        {DEMO && (
          <div className="mt-5 rounded-xl bg-mint p-5">
            <p className="mb-3 text-sm">This is a demo. Try either side with a sample account.</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn-quiet" disabled={busy} onClick={() => signIn('admin', { ...DEMO_ADMIN, password: DEMO_PASSWORD })}>Sign in as admin</button>
              <button className="btn-quiet" disabled={busy} onClick={() => signIn('doctor', { email: seedDoctors[0].email, password: DEMO_PASSWORD })}>Sign in as {seedDoctors[0].name}</button>
            </div>
          </div>
        )}
        <p className="mt-5 text-sm"><a className="link" href={SITE_URL}>Back to the patient site</a></p>
      </div>
    </main>
  )
}
