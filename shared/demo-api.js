// Demo mode: answers the same routes as the Express backend, but from localStorage.
// It exists so the app can run on static hosting (GitHub Pages). Nothing here is secure:
// the visitor owns all of the data. The real backend lives in /backend.
import {
  assertOpen, assertPatientCanCancel, assertPayable, bookingDates, doctorSnapshot, fail,
  patientSnapshot, summarize, validate,
} from './rules.js'
import { DEMO_ADMIN, DEMO_PASSWORD, DEMO_PATIENT, seedAppointments, seedDoctors } from './seed.js'

const KEY = 'medibook-demo-v1'
const uid = () => crypto.randomUUID()

async function hash(password, salt) {
  const bytes = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
async function withPassword({ password, ...rest }) {
  const id = uid()
  return { ...rest, id, hash: await hash(password, id) }
}

async function load() {
  const saved = localStorage.getItem(KEY)
  if (saved) return JSON.parse(saved)
  const doctors = await Promise.all(seedDoctors.map((d) => withPassword({ ...d, password: DEMO_PASSWORD })))
  const user = await withPassword({ ...DEMO_PATIENT, password: DEMO_PASSWORD })
  const appointments = seedAppointments().map(({ doctor, ...a }) => ({
    ...a, id: uid(), userId: user.id, docId: doctors[doctor].id, amount: doctors[doctor].fees,
    doctor: doctorSnapshot(doctors[doctor]), patient: patientSnapshot(user),
  }))
  const db = { doctors, users: [user], appointments }
  save(db)
  return db
}
function save(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    fail(507, 'Demo storage is full. Reset the demo data to continue')
  }
}
export const resetDemo = () => localStorage.removeItem(KEY)

const pub = ({ hash: _hash, ...rest }) => rest
const newest = (list) => [...list].reverse()
const token = (role, id) => `${role}:${id}`

async function signIn(list, body, role) {
  const { email, password } = validate.login(body)
  const account = list.find((x) => x.email === email)
  if (!account || (await hash(password, account.id)) !== account.hash) fail(401, 'Email or password is incorrect')
  return { token: token(role, account.id) }
}
const open = (db, id, owner) =>
  db.appointments.find((a) => a.id === id && owner(a)) ?? fail(404, 'Appointment not found')

function cancelByClinic(a) {
  assertOpen(a)
  return Object.assign(a, { cancelled: true, refundDue: a.paid })
}
const uniqueEmail = (list, email) =>
  list.some((x) => x.email === email) && fail(409, 'An account with this email already exists')

// [method, pattern, role, handler({ db, id, me, body })]
const routes = [
  ['GET', '/doctors', null, ({ db }) => db.doctors.map(({ email: _email, ...d }) => pub(d))],
  ['GET', '/doctors/:id/booked', null, ({ db, id }) => {
    const dates = bookingDates()
    return db.appointments
      .filter((a) => a.docId === id && !a.cancelled && dates.includes(a.slotDate))
      .map((a) => `${a.slotDate} ${a.slotTime}`)
  }],

  ['POST', '/user/login', null, ({ db, body }) => signIn(db.users, body, 'patient')],
  ['POST', '/user/register', null, async ({ db, body }) => {
    const data = validate.register(body)
    uniqueEmail(db.users, data.email)
    const user = await withPassword({ image: '', phone: '', gender: '', dob: '', address: { line1: '', line2: '' }, ...data })
    db.users.push(user)
    return { token: token('patient', user.id) }
  }],
  ['GET', '/user/profile', 'patient', ({ me }) => pub(me)],
  ['PUT', '/user/profile', 'patient', ({ me, body }) => pub(Object.assign(me, validate.profile(body)))],
  ['GET', '/user/appointments', 'patient', ({ db, me }) => newest(db.appointments.filter((a) => a.userId === me.id))],
  ['POST', '/user/appointments', 'patient', ({ db, me, body }) => {
    const { docId, slotDate, slotTime } = validate.slot(body)
    const doctor = db.doctors.find((d) => d.id === docId) ?? fail(404, 'Doctor not found')
    if (!doctor.available) fail(409, 'This doctor is not taking bookings right now')
    if (db.appointments.some((a) => !a.cancelled && a.docId === docId && a.slotDate === slotDate && a.slotTime === slotTime))
      fail(409, 'That time has just been taken. Pick another one')
    const a = {
      id: uid(), userId: me.id, docId, slotDate, slotTime, amount: doctor.fees,
      patient: patientSnapshot(me), doctor: doctorSnapshot(doctor),
      cancelled: false, completed: false, paid: false, refundDue: false,
    }
    db.appointments.push(a)
    return a
  }],
  ['POST', '/user/appointments/:id/cancel', 'patient', ({ db, id, me }) => {
    const a = open(db, id, (x) => x.userId === me.id)
    assertPatientCanCancel(a)
    return Object.assign(a, { cancelled: true })
  }],
  ['POST', '/user/appointments/:id/pay', 'patient', ({ db, id, me }) => {
    assertPayable(open(db, id, (x) => x.userId === me.id))
    return { url: `#/verify?appointment=${id}&session=demo` }
  }],
  ['POST', '/user/appointments/:id/verify', 'patient', ({ db, id, me, body }) => {
    const a = open(db, id, (x) => x.userId === me.id)
    if (a.paid) return a
    if (body?.session !== 'demo') fail(400, 'Payment was not completed')
    return Object.assign(a, { paid: true, refundDue: a.cancelled })
  }],

  ['POST', '/doctor/login', null, ({ db, body }) => signIn(db.doctors, body, 'doctor')],
  ['GET', '/doctor/dashboard', 'doctor', ({ db, me }) => summarize(newest(db.appointments.filter((a) => a.docId === me.id)))],
  ['GET', '/doctor/appointments', 'doctor', ({ db, me }) => newest(db.appointments.filter((a) => a.docId === me.id))],
  ['POST', '/doctor/appointments/:id/complete', 'doctor', ({ db, id, me }) => {
    const a = open(db, id, (x) => x.docId === me.id)
    assertOpen(a)
    return Object.assign(a, { completed: true })
  }],
  ['POST', '/doctor/appointments/:id/cancel', 'doctor', ({ db, id, me }) => cancelByClinic(open(db, id, (x) => x.docId === me.id))],
  ['GET', '/doctor/profile', 'doctor', ({ me }) => pub(me)],
  ['PUT', '/doctor/profile', 'doctor', ({ me, body }) => pub(Object.assign(me, validate.doctorProfile(body)))],

  ['POST', '/admin/login', null, ({ body }) => {
    const { email, password } = validate.login(body)
    if (email !== DEMO_ADMIN.email || password !== DEMO_PASSWORD) fail(401, 'Email or password is incorrect')
    return { token: token('admin', 'admin') }
  }],
  ['GET', '/admin/dashboard', 'admin', ({ db }) => ({ ...summarize(newest(db.appointments)), doctors: db.doctors.length })],
  ['GET', '/admin/appointments', 'admin', ({ db }) => newest(db.appointments)],
  ['POST', '/admin/appointments/:id/cancel', 'admin', ({ db, id }) => cancelByClinic(open(db, id, () => true))],
  ['GET', '/admin/doctors', 'admin', ({ db }) => db.doctors.map(pub)],
  ['POST', '/admin/doctors', 'admin', async ({ db, body }) => {
    const data = validate.doctor(body)
    uniqueEmail(db.doctors, data.email)
    const doctor = await withPassword({ available: true, ...data })
    db.doctors.push(doctor)
    return pub(doctor)
  }],
  ['PUT', '/admin/doctors/:id/availability', 'admin', ({ db, id, body }) => {
    const d = db.doctors.find((x) => x.id === id) ?? fail(404, 'Doctor not found')
    return pub(Object.assign(d, { available: body?.available === true }))
  }],
].map(([method, pattern, role, handler]) => ({
  method, role, handler, regex: new RegExp(`^${pattern.replace(':id', '([^/]+)')}$`),
}))

async function handle(method, path, body, auth) {
  for (const r of routes) {
    const match = r.method === method && path.match(r.regex)
    if (!match) continue
    const db = await load()
    const [role, accountId] = (auth || '').split(':')
    let me = null
    if (r.role) {
      if (!auth) fail(401, 'Please sign in')
      if (role !== r.role) fail(403, 'You do not have access to this')
      if (role === 'patient') me = db.users.find((x) => x.id === accountId)
      if (role === 'doctor') me = db.doctors.find((x) => x.id === accountId)
      if (role !== 'admin' && !me) fail(401, 'Please sign in')
    }
    const result = await r.handler({ db, me, body, id: match[1] })
    if (method !== 'GET') save(db)
    return structuredClone(result)
  }
  return fail(404, 'Not found')
}

// One request at a time, so two quick clicks cannot overwrite each other's changes.
let queue = Promise.resolve()
export const demoRequest = (...args) => {
  const run = queue.then(() => handle(...args))
  queue = run.catch(() => {})
  return run
}
