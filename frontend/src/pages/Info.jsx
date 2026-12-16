import { Link } from 'react-router-dom'

const STEPS = [
  ['Choose a doctor', 'Filter by speciality, then read how each doctor works and what a visit costs.'],
  ['Pick a half hour', 'You only see times that are still free in the next seven days.'],
  ['Turn up', 'Pay online beforehand or at the front desk. If plans change, cancel from your appointments page.'],
]

export function About() {
  return (
    <div className="wrap max-w-3xl py-10">
      <h1 className="text-4xl">About MediBook</h1>
      <p className="mt-5 text-lg leading-relaxed">
        Patients book and cancel for themselves, doctors see their day at a glance, and the clinic manages everyone
        from one place.
      </p>
      <h2 className="mt-12 text-2xl">How booking works</h2>
      <ol className="mt-5 space-y-6">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="flex gap-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mint font-semibold text-leaf">{i + 1}</span>
            <div><h3 className="text-lg">{title}</h3><p className="text-muted">{body}</p></div>
          </li>
        ))}
      </ol>
      <Link to="/doctors" className="btn mt-10">Find a doctor</Link>
    </div>
  )
}

export function Contact() {
  return (
    <div className="wrap max-w-3xl py-10">
      <h1 className="text-4xl">Contact the clinic</h1>
      <p className="mt-5 text-lg">Call to change a paid appointment, arrange a refund or ask about access.</p>
      <dl className="mt-10 grid gap-8 sm:grid-cols-2">
        <div><dt className="text-sm text-muted">Address</dt><dd className="mt-1 font-medium">MediBook Clinic<br />48 Harbour Street</dd></div>
        <div><dt className="text-sm text-muted">Phone</dt><dd className="mt-1 font-medium">555-0100</dd></div>
        <div><dt className="text-sm text-muted">Email</dt><dd className="mt-1 font-medium">hello@medibook.test</dd></div>
        <div><dt className="text-sm text-muted">Open</dt><dd className="mt-1 font-medium">Every day, 10 am to 9 pm</dd></div>
      </dl>
      <p className="mt-10 rounded-xl bg-sun/20 p-5">In an emergency, call your local emergency number instead of booking here.</p>
    </div>
  )
}
